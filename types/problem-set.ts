/**
 * Types for GitHub-synced problem sets (Issue 9 – Problems new).
 * Collections: problemSets, problemSetProblems
 */

import type { Timestamp } from "firebase/firestore";

/** Document in the `problemSets` collection. */
export interface ProblemSet {
  /** Document ID = problem set id, e.g. "problem-sets1" */
  id: string;
  title: string;
  /** e.g. "ilakkmanoharan/patterns-and-algorithms" */
  sourceRepo: string;
  /** e.g. "problems/problem-sets1" */
  sourcePath: string;
  updatedAt: Timestamp;
}

/** Document in the `problemSetProblems` collection. */
export interface ProblemSetProblem {
  /** Document ID, e.g. "problem-sets1__fast-slow-duplicate" */
  id: string;
  /** Parent set id, e.g. "problem-sets1" */
  problemSetId: string;
  /** Folder name in the repo, e.g. "fast-slow-duplicate" */
  taskId: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  /** e.g. ["Array", "Two Pointers"] */
  category: string[];
  /** e.g. ["hash-table"] */
  tags: string[];
  /** Raw content of problem.md */
  problemMarkdown: string;
  /** Parsed tests.json – see TestsJson type in evaluate.ts */
  testsJson: import("./evaluate").TestsJson;
  /** Optional: content of reference.py */
  referenceSolution?: string;
  /** Optional: content of tutorial.md */
  tutorialMarkdown?: string;
  /** Optional: { time_ms?, memory_mb? } */
  resourceLimits?: { time_ms?: number; memory_mb?: number };
  /** e.g. "python" */
  solutionLanguage: string;
  /** e.g. "ilakkmanoharan/patterns-and-algorithms" */
  sourceRepo: string;
  /** e.g. "problems/problem-sets1/fast-slow-duplicate" */
  sourcePath: string;
  updatedAt: Timestamp;
}
