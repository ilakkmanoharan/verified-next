import { NextRequest, NextResponse } from "next/server";
import { getProblemSetProblemDoc } from "@/lib/firebase/firestore";
import type { ProblemSetProblem, TestCase, TestResult } from "@/types/problemSet";

const PISTON_URL = "https://emkc.org/api/v2/piston/execute";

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
 * Run user code against a single test case.
 * Captures stdout, parses as JSON → actual. Does NOT compare to expected yet.
 */
async function runTestCase(
  code: string,
  lang: { language: string; filename: string },
  test: TestCase,
  runTimeout: number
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

  // Return result with actual captured — comparison happens in Phase 14
  return {
    name: test.name,
    status: "fail", // placeholder until Phase 14 comparison
    expected: test.expected_output,
    actual,
    executionTimeMs,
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

    const { tests } = testsJson;
    const runTimeout = problem.resourceLimits?.time_ms ?? DEFAULT_RUN_TIMEOUT;

    // Run user code against each test case
    const testResults: TestResult[] = [];
    for (const test of tests) {
      const result = await runTestCase(code, mapped, test, runTimeout);
      testResults.push(result);
    }

    // Phase 14 will replace placeholder status with actual comparison
    // Phase 15 will add submit persistence
    const testsPassed = testResults.filter((r) => r.status === "pass").length;

    return NextResponse.json({
      allPassed: testsPassed === tests.length,
      testsPassed,
      testsTotal: tests.length,
      testResults,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Evaluate failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
