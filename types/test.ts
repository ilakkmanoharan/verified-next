/**
 * Test and question schema for Firestore.
 * Questions are stored in `questions` collection; tests in `tests` collection.
 */

export type QuestionSeverity = "basic" | "medium" | "hard" | "very_hard" | "expert";

export type FocusArea = "java" | "python";

export interface QuestionOption {
  text: string;
  correct: boolean;
}

export interface Question {
  questionId: string;
  question: string;
  /** Firebase Storage URL when the question has an image; null otherwise */
  imageUrl: string | null;
  severity: QuestionSeverity;
  focusArea: FocusArea;
  options: QuestionOption[];
  /** Shown after submission in review mode */
  explanation?: string | null;
}

export interface Test {
  id?: string;
  focusArea: FocusArea;
  level: QuestionSeverity;
  title: string;
  /** Exactly 5 question document IDs (questions collection) */
  questionIds: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

/**
 * Test attempt / completion record.
 * Stored in `testAttempts` collection; one document per test submission.
 */
export interface TestAttempt {
  id?: string;
  userId: string;
  testId: string;
  testTitle: string;
  score: number;
  total: number;
  passed?: boolean;
  createdAt?: unknown;
}
