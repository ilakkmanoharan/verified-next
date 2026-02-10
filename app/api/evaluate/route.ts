/**
 * POST /api/evaluate
 *
 * Evaluates user code against a problem's stored test suite.
 * Used for both Run (no persistence) and Submit (persists to Firestore).
 *
 * Design: §5.2 Test runner (private/model-eval/task_feb9/DESIGN-problems-new.md)
 *
 * Phase 12: load problem + validate testsJson.
 * Phase 13: run code per test via Piston (this phase).
 * Phase 14: compare output (exact / float_tolerance / unordered).
 * Phase 15: Submit flow — persist submission when submit === true.
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import type {
  EvaluateRequest,
  EvaluateResponse,
  TestCase,
  TestResult,
  TestsJson,
} from "@/types/evaluate";
import type { ProblemSetProblem } from "@/types/problem-set";

// ─── Piston constants ─────────────────────────────────────────────────────────

const PISTON_URL = "https://emkc.org/api/v2/piston/execute";
const DEFAULT_TIMEOUT_MS = 5000;

const LANGUAGE_MAP: Record<string, { language: string; filename: string }> = {
  python: { language: "python", filename: "main.py" },
  java: { language: "java", filename: "Main.java" },
};

// ─── Code preparation ─────────────────────────────────────────────────────────

/**
 * Ensure user code can handle JSON-stdio input/output.
 * If the code defines `def solve(` but lacks a `__main__` block, inject one.
 * This matches the contract used by reference.py: read JSON from stdin → call
 * solve() → write JSON to stdout.
 */
function prepareCode(code: string, language: string): string {
  if (language !== "python") return code;
  if (
    code.includes("def solve(") &&
    !code.includes("if __name__")
  ) {
    return (
      code +
      `\n\n# Injected runner (JSON-stdio contract)\nif __name__ == "__main__":\n` +
      `    import json, sys\n` +
      `    _input = json.load(sys.stdin)\n` +
      `    _result = solve(_input)\n` +
      `    json.dump(_result, sys.stdout)\n`
    );
  }
  return code;
}

// ─── Piston execution ─────────────────────────────────────────────────────────

interface PistonRunResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  signal: string | null;
  timedOut: boolean;
  executionTimeMs: number;
}

async function runWithPiston(
  code: string,
  language: string,
  stdin: string,
  timeoutMs: number
): Promise<PistonRunResult> {
  const mapped = LANGUAGE_MAP[language];
  if (!mapped) throw new Error(`Unsupported language: "${language}"`);

  const payload = {
    language: mapped.language,
    version: "*",
    files: [{ name: mapped.filename, content: code }],
    stdin,
    run_timeout: timeoutMs,
    compile_timeout: 10_000,
  };

  const start = Date.now();
  const res = await fetch(PISTON_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const executionTimeMs = Date.now() - start;

  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(`Piston error ${res.status}: ${err.message ?? res.statusText}`);
  }

  const data = (await res.json()) as {
    run?: {
      stdout?: string;
      stderr?: string;
      code?: number;
      signal?: string;
      message?: string;
    };
  };

  const run = data.run ?? {};
  const stdout = run.stdout ?? "";
  const stderr = run.stderr ?? "";
  const exitCode = run.code ?? -1;
  const signal = run.signal ?? null;
  // Piston signals a timeout with SIGKILL or a message containing "timeout"
  const timedOut =
    signal === "SIGKILL" ||
    (run.message?.toLowerCase().includes("timeout") ?? false);

  return { stdout, stderr, exitCode, signal, timedOut, executionTimeMs };
}

// ─── Per-test runner (Phase 13 — capture only, no comparison yet) ─────────────

async function runTest(
  code: string,
  language: string,
  test: TestCase,
  timeoutMs: number
): Promise<TestResult> {
  const stdin = JSON.stringify(test.input);

  let pistonResult: PistonRunResult;
  try {
    pistonResult = await runWithPiston(code, language, stdin, timeoutMs);
  } catch (e) {
    return {
      name: test.name,
      status: "runtime_error",
      expected: test.expected_output,
      actual: null,
      errorMessage: e instanceof Error ? e.message : "Piston request failed",
    };
  }

  const { stdout, stderr, exitCode, timedOut, executionTimeMs } = pistonResult;

  // Timeout
  if (timedOut) {
    return {
      name: test.name,
      status: "timeout",
      expected: test.expected_output,
      actual: null,
      executionTimeMs,
      errorMessage: `Execution timed out after ${timeoutMs}ms`,
    };
  }

  // Runtime error: non-zero exit or non-empty stderr with empty stdout
  if (exitCode !== 0 || (stderr && !stdout.trim())) {
    return {
      name: test.name,
      status: "runtime_error",
      expected: test.expected_output,
      actual: null,
      executionTimeMs,
      errorMessage: stderr.trim() || `Process exited with code ${exitCode}`,
    };
  }

  // Try to parse stdout as JSON → actual
  let actual: unknown;
  try {
    actual = JSON.parse(stdout.trim());
  } catch {
    return {
      name: test.name,
      status: "runtime_error",
      expected: test.expected_output,
      actual: stdout.trim() || null,
      executionTimeMs,
      errorMessage: `Output is not valid JSON: ${stdout.trim().slice(0, 200)}`,
    };
  }

  // Execution succeeded — status is "fail" until Phase 14 adds comparison
  return {
    name: test.name,
    status: "fail",
    expected: test.expected_output,
    actual,
    executionTimeMs,
  };
}

/**
 * Run all tests sequentially and return raw results (no comparison yet).
 */
async function runAllTests(
  code: string,
  language: string,
  testsJson: TestsJson,
  resourceLimits?: ProblemSetProblem["resourceLimits"]
): Promise<TestResult[]> {
  const preparedCode = prepareCode(code, language);
  const timeoutMs = resourceLimits?.time_ms ?? DEFAULT_TIMEOUT_MS;
  const results: TestResult[] = [];

  for (const test of testsJson.tests) {
    const result = await runTest(preparedCode, language, test, timeoutMs);
    results.push(result);
  }
  return results;
}

// ─── Request validation ───────────────────────────────────────────────────────

function validateBody(
  body: unknown
): { ok: true; data: EvaluateRequest } | { ok: false; error: string } {
  if (typeof body !== "object" || body === null) {
    return { ok: false, error: "Request body must be a JSON object." };
  }
  const b = body as Record<string, unknown>;

  if (!b.code || typeof b.code !== "string") {
    return { ok: false, error: 'Missing required field "code" (string).' };
  }
  if (!b.language || typeof b.language !== "string") {
    return { ok: false, error: 'Missing required field "language" (string).' };
  }
  if (!b.problemId || typeof b.problemId !== "string") {
    return { ok: false, error: 'Missing required field "problemId" (string).' };
  }

  return {
    ok: true,
    data: {
      code: b.code as string,
      language: (b.language as string).toLowerCase(),
      problemId: b.problemId as string,
      submit: typeof b.submit === "boolean" ? b.submit : false,
      userId: typeof b.userId === "string" ? b.userId : undefined,
    },
  };
}

// ─── Firestore problem loader ─────────────────────────────────────────────────

async function loadProblem(problemId: string): Promise<ProblemSetProblem | null> {
  const db = getAdminDb();
  if (!db) return null;
  const snap = await db.collection("problemSetProblems").doc(problemId).get();
  if (!snap.exists) return null;
  return snap.data() as ProblemSetProblem;
}

// ─── POST handler ─────────────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  // 1. Parse + validate request body
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const validation = validateBody(rawBody);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }
  const { code, language, problemId, submit, userId } = validation.data;

  if (submit && !userId) {
    return NextResponse.json(
      { error: 'Field "userId" is required when submit is true.' },
      { status: 400 }
    );
  }

  if (!LANGUAGE_MAP[language]) {
    return NextResponse.json(
      { error: `Unsupported language "${language}". Supported: ${Object.keys(LANGUAGE_MAP).join(", ")}.` },
      { status: 400 }
    );
  }

  // 2. Check Admin DB
  if (!getAdminDb()) {
    return NextResponse.json(
      { error: "Server configuration error: Firebase credentials not available." },
      { status: 503 }
    );
  }

  // 3. Load problem
  let problem: ProblemSetProblem | null;
  try {
    problem = await loadProblem(problemId);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Firestore error";
    return NextResponse.json({ error: `Failed to load problem: ${msg}` }, { status: 500 });
  }

  if (!problem) {
    return NextResponse.json(
      { error: `Problem not found: "${problemId}"` },
      { status: 400 }
    );
  }

  // 4. Validate testsJson
  const { testsJson, resourceLimits } = problem;
  if (
    !testsJson ||
    !Array.isArray(testsJson.tests) ||
    testsJson.tests.length === 0 ||
    !testsJson.comparison
  ) {
    return NextResponse.json(
      { error: `Problem "${problemId}" has an invalid or empty testsJson.` },
      { status: 400 }
    );
  }

  // 5. Run code against all tests (Phase 13 — capture only, status not yet compared)
  let testResults: TestResult[];
  try {
    testResults = await runAllTests(code, language, testsJson, resourceLimits);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Execution error";
    return NextResponse.json({ error: `Evaluation failed: ${msg}` }, { status: 500 });
  }

  // ── Phase 14 will replace this aggregate with real comparison ──
  const testsTotal = testResults.length;
  const testsPassed = 0; // comparison not yet implemented
  const allPassed = false;

  const response: EvaluateResponse = {
    allPassed,
    testsPassed,
    testsTotal,
    testResults,
  };

  return NextResponse.json(response, { status: 200 });
}
