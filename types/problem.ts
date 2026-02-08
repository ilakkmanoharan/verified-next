/**
 * LeetCode-style coding problem schema for Firestore.
 * Collection: problems
 */

export type ProblemDifficulty = "easy" | "medium" | "hard";

export interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface ProblemStarterCode {
  python: string;
  java: string;
}

export interface CodingProblem {
  problemId: string;
  title: string;
  slug: string;
  difficulty: ProblemDifficulty;
  description: string;
  examples: ProblemExample[];
  constraints: string[];
  starterCode: ProblemStarterCode;
  tags: string[];
  /** Optional: method name on Solution class for runner injection (e.g. "twoSum") */
  solutionMethod?: string;
  /** Optional: first example as JSON-serializable args for Run (e.g. { nums: [2,7,11,15], target: 9 }) */
  firstExampleArgs?: Record<string, unknown>;
  /** Optional: editorial markdown or text */
  editorial?: string;
  /** Optional: official solution code snippets by language */
  solutionCode?: Partial<Record<string, string>>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

/** Submission record in Firestore: submissions/{submissionId} */
export interface Submission {
  userId: string;
  problemId: string;
  code: string;
  language: string;
  status: "accepted" | "wrong_answer" | "runtime_error" | "time_limit" | "pending";
  runOutput?: string;
  runError?: string;
  submittedAt: unknown; // Firestore Timestamp
}

/** Sample test case (visible to user); for "Run" button */
export interface SampleTestCase {
  input: string;
  expectedOutput: string;
}
