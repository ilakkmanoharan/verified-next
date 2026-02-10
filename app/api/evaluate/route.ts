import { NextRequest, NextResponse } from "next/server";
import { getProblemSetProblemDoc, createProblemSetSubmission } from "@/lib/firebase/firestore";
import type { ProblemSetProblem, TestCase, TestResult, ComparisonMode } from "@/types/problemSet";

const PISTON_URL = "https://emkc.org/api/v2/piston/execute";

// ── Comparison helpers ──────────────────────────────────────

/** Deep equality for JSON-serializable values. */
function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a === null || b === null) return a === b;
  if (typeof a !== typeof b) return false;

  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false;
    return a.every((val, i) => deepEqual(val, b[i]));
  }

  if (typeof a === "object" && typeof b === "object") {
    const aObj = a as Record<string, unknown>;
    const bObj = b as Record<string, unknown>;
    const aKeys = Object.keys(aObj);
    const bKeys = Object.keys(bObj);
    if (aKeys.length !== bKeys.length) return false;
    return aKeys.every((key) => key in bObj && deepEqual(aObj[key], bObj[key]));
  }

  return false;
}

/** Compare two numbers within a tolerance. */
function numbersClose(a: number, b: number, tol: number): boolean {
  return Math.abs(a - b) <= tol;
}

/** Deep comparison with float tolerance for all numeric values. */
function deepEqualFloat(a: unknown, b: unknown, tol: number): boolean {
  if (typeof a === "number" && typeof b === "number") {
    return numbersClose(a, b, tol);
  }
  if (a === b) return true;
  if (a === null || b === null) return a === b;
  if (typeof a !== typeof b) return false;

  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false;
    return a.every((val, i) => deepEqualFloat(val, b[i], tol));
  }

  if (typeof a === "object" && typeof b === "object") {
    const aObj = a as Record<string, unknown>;
    const bObj = b as Record<string, unknown>;
    const aKeys = Object.keys(aObj);
    const bKeys = Object.keys(bObj);
    if (aKeys.length !== bKeys.length) return false;
    return aKeys.every((key) => key in bObj && deepEqualFloat(aObj[key], bObj[key], tol));
  }

  return false;
}

/**
 * Normalize a value for unordered comparison:
 * - Arrays: sort elements by their JSON string representation
 * - Nested arrays (e.g. array of arrays): sort each inner array first, then sort outer
 */
function normalizeForUnordered(val: unknown): unknown {
  if (Array.isArray(val)) {
    const normalized = val.map(normalizeForUnordered);
    return normalized.sort((a, b) =>
      JSON.stringify(a) < JSON.stringify(b) ? -1 : JSON.stringify(a) > JSON.stringify(b) ? 1 : 0
    );
  }
  return val;
}

/** Compare actual vs expected using the specified comparison mode. */
function compareOutput(
  actual: unknown,
  expected: unknown,
  comparison: ComparisonMode,
  floatTolerance?: number
): boolean {
  switch (comparison) {
    case "exact":
      return deepEqual(actual, expected);
    case "float_tolerance":
      return deepEqualFloat(actual, expected, floatTolerance ?? 1e-9);
    case "unordered":
      return deepEqual(normalizeForUnordered(actual), normalizeForUnordered(expected));
    default:
      return deepEqual(actual, expected);
  }
}

const LANGUAGE_MAP: Record<string, { language: string; filename: string }> = {
  python: { language: "python", filename: "main.py" },
  java: { language: "java", filename: "Main.java" },
};

const DEFAULT_RUN_TIMEOUT = 5000;
const DEFAULT_COMPILE_TIMEOUT = 10000;

interface EvaluateBody {
  code: string;
  language: string;
  problemId: string;
  submit?: boolean;
  userId?: string;
}

interface PistonResponse {
  run?: {
    stdout?: string;
    stderr?: string;
    code?: number;
    signal?: string;
    message?: string;
  };
  compile?: { stderr?: string; stdout?: string };
}

/**
 * Execute user code with the given stdin via Piston.
 * Returns { stdout, stderr, exitCode, signal, message, executionTimeMs }.
 */
async function executeViaPiston(
  code: string,
  lang: { language: string; filename: string },
  stdin: string,
  runTimeout: number
): Promise<{
  stdout: string;
  stderr: string;
  exitCode: number;
  signal: string | null;
  message: string | null;
  executionTimeMs: number;
}> {
  const start = Date.now();

  const res = await fetch(PISTON_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      language: lang.language,
      version: "*",
      files: [{ name: lang.filename, content: code }],
      stdin,
      run_timeout: runTimeout,
      compile_timeout: DEFAULT_COMPILE_TIMEOUT,
    }),
  });

  const executionTimeMs = Date.now() - start;

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`Piston ${res.status}: ${errBody}`);
  }

  const data = (await res.json()) as PistonResponse;
  const run = data.run ?? {};

  return {
    stdout: run.stdout ?? "",
    stderr: run.stderr ?? "",
    exitCode: run.code ?? -1,
    signal: run.signal ?? null,
    message: run.message ?? null,
    executionTimeMs,
  };
}

/**
 * Run user code against a single test case, then compare actual to expected.
 */
async function runTestCase(
  code: string,
  lang: { language: string; filename: string },
  test: TestCase,
  runTimeout: number,
  comparison: ComparisonMode,
  floatTolerance?: number
): Promise<TestResult> {
  const stdin = JSON.stringify(test.input);

  let execResult;
  try {
    execResult = await executeViaPiston(code, lang, stdin, runTimeout);
  } catch (e) {
    return {
      name: test.name,
      status: "runtime_error",
      expected: test.expected_output,
      errorMessage: e instanceof Error ? e.message : "Execution failed",
    };
  }

  const { stdout, stderr, exitCode, signal, message, executionTimeMs } = execResult;

  // Timeout: Piston sets signal or message when time limit exceeded
  if (signal || (message && message.includes("timed out"))) {
    return {
      name: test.name,
      status: "timeout",
      expected: test.expected_output,
      executionTimeMs,
      errorMessage: message || `Signal: ${signal}`,
    };
  }

  // Runtime error: non-zero exit code or stderr with no stdout
  if (exitCode !== 0) {
    return {
      name: test.name,
      status: "runtime_error",
      expected: test.expected_output,
      executionTimeMs,
      errorMessage: stderr.trim() || `Exit code: ${exitCode}`,
    };
  }

  // Parse stdout as JSON → actual
  const trimmed = stdout.trim();
  let actual: unknown;
  try {
    actual = JSON.parse(trimmed);
  } catch {
    return {
      name: test.name,
      status: "runtime_error",
      expected: test.expected_output,
      actual: trimmed,
      executionTimeMs,
      errorMessage: "stdout is not valid JSON",
    };
  }

  // Compare actual to expected
  const passed = compareOutput(actual, test.expected_output, comparison, floatTolerance);

  return {
    name: test.name,
    status: passed ? "pass" : "fail",
    expected: test.expected_output,
    actual,
    executionTimeMs,
    errorMessage: passed ? undefined : "Output does not match expected",
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as EvaluateBody;
    const { code, language, problemId } = body;

    if (!code || !language || !problemId) {
      return NextResponse.json(
        { error: "Missing required fields: code, language, problemId" },
        { status: 400 }
      );
    }

    const mapped = LANGUAGE_MAP[language.toLowerCase()];
    if (!mapped) {
      return NextResponse.json(
        { error: "Unsupported language. Use python or java." },
        { status: 400 }
      );
    }

    // Load problem from Firestore
    const problem = (await getProblemSetProblemDoc(problemId)) as ProblemSetProblem | null;
    if (!problem) {
      return NextResponse.json(
        { error: `Problem not found: ${problemId}` },
        { status: 400 }
      );
    }

    const { testsJson } = problem;
    if (
      !testsJson ||
      !Array.isArray(testsJson.tests) ||
      testsJson.tests.length === 0
    ) {
      return NextResponse.json(
        { error: "Problem has no valid test suite" },
        { status: 400 }
      );
    }

    const { tests, comparison, float_tolerance } = testsJson;
    const runTimeout = problem.resourceLimits?.time_ms ?? DEFAULT_RUN_TIMEOUT;

    // Run user code against each test case and compare output
    const testResults: TestResult[] = [];
    for (const test of tests) {
      const result = await runTestCase(
        code, mapped, test, runTimeout, comparison, float_tolerance
      );
      testResults.push(result);
    }

    const testsPassed = testResults.filter((r) => r.status === "pass").length;
    const allPassed = testsPassed === tests.length;

    // Submit flow: persist to Firestore if submit=true and userId provided
    let submissionId: string | undefined;
    if (body.submit && body.userId) {
      const status = allPassed ? "accepted" as const : "wrong_answer" as const;
      submissionId = await createProblemSetSubmission({
        userId: body.userId,
        problemId,
        problemSetId: problem.problemSetId,
        taskId: problem.taskId,
        code,
        language,
        status,
        testsPassed,
        testsTotal: tests.length,
        testResults,
      });
    }

    return NextResponse.json({
      allPassed,
      testsPassed,
      testsTotal: tests.length,
      testResults,
      ...(body.submit ? { accepted: allPassed, submissionId } : {}),
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Evaluate failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
