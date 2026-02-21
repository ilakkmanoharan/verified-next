/**
 * POST /api/evaluate
 *
 * Evaluates user code against a problem's stored test suite.
 * Used for both Run (no persistence) and Submit (persists to Firestore).
 *
 * Design: §5.2 Test runner (private/model-eval/task_feb9/DESIGN-problems-new.md)
 *
 * Phase 12: load problem + validate testsJson.
 * Phase 13: run code per test via Piston.
 * Phase 14: compare output (exact / float_tolerance / unordered).
 * Phase 15: Submit flow — persist submission when submit === true (this phase).
 */

import * as admin from "firebase-admin";
import { spawnSync } from "child_process";
import * as fs from "fs";
import * as path from "path";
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

/** Public Piston is whitelist-only as of 2/15/2026. Set PISTON_EXECUTE_URL to a self-hosted instance to run tests. */
const PISTON_URL =
  process.env.PISTON_EXECUTE_URL ?? "https://emkc.org/api/v2/piston/execute";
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

// ─── Local Python runner (same approach as scripts/run-problem-tests.ts) ───────
/** When ALLOW_LOCAL_CODE_RUNNER=true and language is python, use local python3 instead of Piston. For development only. */
function runWithLocalPython(
  code: string,
  stdin: string,
  timeoutMs: number
): PistonRunResult {
  const tmpDir = process.env.TMPDIR || "/tmp";
  const tmpFile = path.join(
    tmpDir,
    `eval-${Date.now()}-${Math.random().toString(36).slice(2)}.py`
  );
  fs.writeFileSync(tmpFile, code, "utf8");
  const start = Date.now();
  try {
    const result = spawnSync("python3", [tmpFile], {
      input: stdin,
      encoding: "utf8",
      timeout: timeoutMs,
      maxBuffer: 10 * 1024 * 1024,
    });
    const executionTimeMs = Date.now() - start;
    const timedOut =
      result.signal === "SIGTERM" ||
      result.signal === "SIGKILL" ||
      (result.status === null && result.signal != null);
    return {
      stdout: result.stdout ?? "",
      stderr: result.stderr ?? "",
      exitCode: result.status ?? -1,
      signal: result.signal,
      timedOut,
      executionTimeMs,
    };
  } finally {
    try {
      fs.unlinkSync(tmpFile);
    } catch {
      /* ignore */
    }
  }
}

// ─── Comparison logic (Phase 14) ─────────────────────────────────────────────

/** Recursive deep equality for JSON-serialisable values. */
function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a === null || b === null) return a === b;
  if (typeof a !== typeof b) return false;

  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((item, i) => deepEqual(item, b[i]));
  }
  if (Array.isArray(a) || Array.isArray(b)) return false;

  if (typeof a === "object" && typeof b === "object") {
    const keysA = Object.keys(a as object).sort();
    const keysB = Object.keys(b as object).sort();
    if (!deepEqual(keysA, keysB)) return false;
    return keysA.every((k) =>
      deepEqual(
        (a as Record<string, unknown>)[k],
        (b as Record<string, unknown>)[k]
      )
    );
  }
  return false;
}

/**
 * Numeric-tolerance comparison for floats, arrays of floats, or nested
 * structures mixing numbers and other JSON values.
 * Falls back to deepEqual for non-numeric values.
 */
function floatEqual(a: unknown, b: unknown, tolerance: number): boolean {
  if (typeof a === "number" && typeof b === "number") {
    return Math.abs(a - b) <= tolerance;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((item, i) => floatEqual(item, b[i], tolerance));
  }
  if (
    typeof a === "object" && a !== null &&
    typeof b === "object" && b !== null &&
    !Array.isArray(a) && !Array.isArray(b)
  ) {
    const keysA = Object.keys(a).sort();
    const keysB = Object.keys(b).sort();
    if (!deepEqual(keysA, keysB)) return false;
    return keysA.every((k) =>
      floatEqual(
        (a as Record<string, unknown>)[k],
        (b as Record<string, unknown>)[k],
        tolerance
      )
    );
  }
  return deepEqual(a, b);
}

/**
 * Recursively sort all arrays within a value by their canonical JSON
 * representation. Used to normalise order before an exact comparison.
 */
function canonicalSort(value: unknown): unknown {
  if (Array.isArray(value)) {
    const sorted = value.map(canonicalSort);
    return sorted.sort((x, y) =>
      JSON.stringify(x).localeCompare(JSON.stringify(y))
    );
  }
  if (typeof value === "object" && value !== null) {
    const result: Record<string, unknown> = {};
    for (const k of Object.keys(value as object)) {
      result[k] = canonicalSort((value as Record<string, unknown>)[k]);
    }
    return result;
  }
  return value;
}

/**
 * Compare actual vs expected using the comparison mode from testsJson.
 * Returns { pass: true } or { pass: false, errorMessage }.
 */
function compareOutput(
  actual: unknown,
  expected: unknown,
  comparison: TestsJson["comparison"],
  floatTolerance: number | undefined
): { pass: boolean; errorMessage?: string } {
  let pass = false;

  if (comparison === "exact") {
    pass = deepEqual(actual, expected);
  } else if (comparison === "float_tolerance") {
    const tol = floatTolerance ?? 1e-9;
    pass = floatEqual(actual, expected, tol);
  } else {
    // "unordered" — normalise array order then exact-compare
    pass = deepEqual(canonicalSort(actual), canonicalSort(expected));
  }

  if (pass) return { pass: true };
  return {
    pass: false,
    errorMessage: `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  };
}

// ─── Per-test runner ──────────────────────────────────────────────────────────

async function runTest(
  code: string,
  language: string,
  test: TestCase,
  timeoutMs: number,
  comparison: TestsJson["comparison"],
  floatTolerance: number | undefined
): Promise<TestResult> {
  const stdin = JSON.stringify(test.input);

  let pistonResult: PistonRunResult;
  const useLocalRunner =
    process.env.ALLOW_LOCAL_CODE_RUNNER === "true" && language === "python";

  if (useLocalRunner) {
    pistonResult = runWithLocalPython(code, stdin, timeoutMs);
  } else {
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

  // Execution succeeded — compare actual to expected
  const { pass, errorMessage } = compareOutput(
    actual,
    test.expected_output,
    comparison,
    floatTolerance
  );

  return {
    name: test.name,
    status: pass ? "pass" : "fail",
    expected: test.expected_output,
    actual,
    executionTimeMs,
    ...(errorMessage !== undefined && { errorMessage }),
  };
}

/**
 * Run all tests sequentially, execute + compare each, return results.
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
    const result = await runTest(
      preparedCode,
      language,
      test,
      timeoutMs,
      testsJson.comparison,
      testsJson.float_tolerance
    );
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

  const solvedByModel =
    b.solvedByModel === "chatgpt" || b.solvedByModel === "grok"
      ? b.solvedByModel
      : b.solvedByModel === null
        ? null
        : undefined;

  return {
    ok: true,
    data: {
      code: b.code as string,
      language: (b.language as string).toLowerCase(),
      problemId: b.problemId as string,
      submit: typeof b.submit === "boolean" ? b.submit : false,
      userId: typeof b.userId === "string" ? b.userId : undefined,
      solvedByModel,
    },
  };
}

// ─── Firestore problem loader ─────────────────────────────────────────────────

async function loadProblem(problemId: string): Promise<ProblemSetProblem | null> {
  const db = getAdminDb();
  if (!db) return null;
  const snap = await db.collection("problemSetProblems").doc(problemId).get();
  if (!snap.exists) return null;
  const data = snap.data() as ProblemSetProblem & { testsJson?: unknown };
  // Firestore cannot store nested arrays; some problems store testsJson as JSON string
  if (typeof data.testsJson === "string") {
    data.testsJson = JSON.parse(data.testsJson) as ProblemSetProblem["testsJson"];
  }
  return data as ProblemSetProblem;
}

// ─── Submission persistence (Phase 15) ───────────────────────────────────────

interface SubmitInput {
  userId: string;
  problemId: string;
  problem: ProblemSetProblem;
  code: string;
  language: string;
  allPassed: boolean;
  testResults: TestResult[];
  testsPassed: number;
  testsTotal: number;
  solvedByModel?: "chatgpt" | "grok" | null;
}

/**
 * Write a problemSetSubmission document to Firestore.
 * Returns the new document id.
 */
async function persistSubmission(
  db: admin.firestore.Firestore,
  input: SubmitInput
): Promise<string> {
  const {
    userId, problemId, problem, code, language,
    allPassed, testResults, testsPassed, testsTotal, solvedByModel,
  } = input;

  const status: "accepted" | "wrong_answer" = allPassed ? "accepted" : "wrong_answer";

  const docData: Record<string, unknown> = {
    userId,
    problemId,
    problemSetId: problem.problemSetId,
    taskId: problem.taskId,
    code,
    language,
    status,
    testResults,
    testsPassed,
    testsTotal,
    submittedAt: admin.firestore.FieldValue.serverTimestamp(),
  };
  if (solvedByModel !== undefined && solvedByModel !== null) {
    docData.solvedByModel = solvedByModel;
  }

  const docRef = await db.collection("problemSetSubmissions").add(docData);

  return docRef.id;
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
  const { code, language, problemId, submit, userId, solvedByModel } = validation.data;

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
    const isCredentialError =
      /credentials|project\s*id|could not load the default credentials/i.test(msg);
    if (isCredentialError) {
      return NextResponse.json(
        {
          error:
            "Run/Submit requires server-side Firebase credentials. Set GOOGLE_APPLICATION_CREDENTIALS to your service account JSON path, or FIREBASE_SERVICE_ACCOUNT to the JSON string. See .env.local.example.",
        },
        { status: 503 }
      );
    }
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

  // 5. Run code against all tests; compare output
  let testResults: TestResult[];
  try {
    testResults = await runAllTests(code, language, testsJson, resourceLimits);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Execution error";
    return NextResponse.json({ error: `Evaluation failed: ${msg}` }, { status: 500 });
  }

  const testsTotal = testResults.length;
  const testsPassed = testResults.filter((r) => r.status === "pass").length;
  const allPassed = testsPassed === testsTotal;

  // 6. Persist submission when submit === true
  let submissionId: string | undefined;
  if (submit && userId) {
    const db = getAdminDb()!;
    try {
      submissionId = await persistSubmission(db, {
        userId,
        problemId,
        problem,
        code,
        language,
        allPassed,
        testResults,
        testsPassed,
        testsTotal,
        solvedByModel,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Firestore error";
      return NextResponse.json(
        { error: `Evaluation succeeded but submission could not be saved: ${msg}` },
        { status: 500 }
      );
    }
  }

  const response: EvaluateResponse = {
    allPassed,
    testsPassed,
    testsTotal,
    testResults,
    ...(submit !== undefined && { accepted: allPassed }),
    ...(submissionId !== undefined && { submissionId }),
  };

  return NextResponse.json(response, { status: 200 });
}
