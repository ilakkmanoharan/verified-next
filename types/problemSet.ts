/**
 * Problem Sets & Problems loaded from GitHub.
 * Collections: problemSets, problemSetProblems (Design §3.1)
 */

// ── ProblemSet ──────────────────────────────────────────────

/** Firestore document in `problemSets` collection. */
export interface ProblemSet {
  /** Document ID = problem set id (e.g. "problem-sets1") */
  id: string;
  /** Display name */
  title: string;
  /** e.g. "ilakkmanoharan/patterns-and-algorithms" */
  sourceRepo: string;
  /** e.g. "problems/problem-sets1" */
  sourcePath: string;
  /** Last sync time */
  updatedAt: unknown; // Firestore Timestamp
}

// ── ProblemSetProblem ───────────────────────────────────────

export type ProblemSetDifficulty = "easy" | "medium" | "hard";

export interface ResourceLimits {
  time_ms?: number;
  memory_mb?: number;
}

/** Firestore document in `problemSetProblems` collection. */
export interface ProblemSetProblem {
  /** Document ID (e.g. "problem-sets1__two-sum") */
  id: string;
  /** Parent set (e.g. "problem-sets1") */
  problemSetId: string;
  /** Folder name in repo (e.g. "two-sum") */
  taskId: string;
  /** From metadata.json */
  title: string;
  /** easy | medium | hard */
  difficulty: ProblemSetDifficulty;
  /** e.g. ["Array", "Two Pointers"] */
  category: string[];
  /** e.g. ["hash-table"] */
  tags: string[];
  /** Raw content of problem.md */
  problemMarkdown: string;
  /** Parsed tests.json (see TestsJson type) */
  testsJson: TestsJson;
  /** Content of reference.py (optional) */
  referenceSolution?: string;
  /** Content of tutorial.md (optional) */
  tutorialMarkdown?: string;
  /** Execution limits */
  resourceLimits?: ResourceLimits;
  /** e.g. "python" | "cpp" */
  solutionLanguage: string;
  /** Repo URL or owner/name */
  sourceRepo: string;
  /** Path to task folder in repo */
  sourcePath: string;
  /** Last sync time */
  updatedAt: unknown; // Firestore Timestamp
}

// ── TestsJson (tests.json schema) ──────────────────────────

export type ComparisonMode = "exact" | "float_tolerance" | "unordered";

export interface TestCase {
  name: string;
  input: unknown;
  expected_output: unknown;
  description?: string;
}

/** Parsed tests.json stored in problemSetProblems.testsJson */
export interface TestsJson {
  io_mode: string; // e.g. "json-stdio"
  comparison: ComparisonMode;
  float_tolerance?: number;
  tests: TestCase[];
}

// ── Test result shapes (evaluation) ─────────────────────────

export type TestStatus = "pass" | "fail" | "timeout" | "runtime_error";

export interface TestResult {
  name: string;
  status: TestStatus;
  expected?: unknown;
  actual?: unknown;
  executionTimeMs?: number;
  errorMessage?: string;
}

export interface EvaluateResponse {
  allPassed: boolean;
  testsPassed: number;
  testsTotal: number;
  testResults: TestResult[];
}

// ── ProblemSetSubmission ────────────────────────────────────

export interface ProblemSetSubmission {
  userId: string;
  problemId: string;
  problemSetId: string;
  taskId: string;
  code: string;
  language: string;
  status: "accepted" | "wrong_answer" | "runtime_error" | "time_limit" | "pending";
  testsPassed?: number;
  testsTotal?: number;
  testResults?: TestResult[];
  submittedAt: unknown; // Firestore Timestamp
}

// ── Solved Problem Summary (profile display) ────────────────

export interface SolvedProblemSummary {
  problemId: string;
  problemSetId: string;
  taskId: string;
  title: string;
  difficulty: ProblemSetDifficulty;
  category: string[];
  link: string;
}
