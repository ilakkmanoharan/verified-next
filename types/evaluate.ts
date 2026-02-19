/**
 * Types for the test suite (tests.json) and evaluation results (Issue 9 – Problems new).
 * Design: §2 (tests.json schema), §5.2 (test runner shape).
 */

/** A single test case from tests.json */
export interface TestCase {
  name: string;
  /** JSON-serializable input passed to the solution via stdin */
  input: unknown;
  /** Expected JSON output from the solution */
  expected_output: unknown;
  description?: string;
}

/** Parsed contents of a problem's tests.json file */
export interface TestsJson {
  /** Input/output mode; only "json-stdio" supported */
  io_mode: "json-stdio";
  /** How to compare actual vs expected output */
  comparison: "exact" | "float_tolerance" | "unordered";
  /** Tolerance for numeric comparisons; used when comparison === "float_tolerance" */
  float_tolerance?: number;
  tests: TestCase[];
}

/** Per-test result returned by the evaluate API */
export interface TestResult {
  name: string;
  status: "pass" | "fail" | "timeout" | "runtime_error";
  expected?: unknown;
  actual?: unknown;
  executionTimeMs?: number;
  errorMessage?: string;
}

/** Response shape from POST /api/evaluate */
export interface EvaluateResponse {
  allPassed: boolean;
  testsPassed: number;
  testsTotal: number;
  testResults: TestResult[];
  /** Only present when request included submit: true */
  submissionId?: string;
  /** Only present when request included submit: true */
  accepted?: boolean;
}

/** POST body for /api/evaluate */
export interface EvaluateRequest {
  code: string;
  language: string;
  /** Document id in problemSetProblems */
  problemId: string;
  /** If true, persists a submission to Firestore */
  submit?: boolean;
  /** Required when submit is true */
  userId?: string;
  /** When submit is true: save submission under this model's name (e.g. from AI Solve). */
  solvedByModel?: "chatgpt" | "grok" | null;
}
