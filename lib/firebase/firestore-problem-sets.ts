/**
 * Firestore helpers for problemSets and problemSetProblems collections.
 * Issue 9 – Problems (new) – Phases 3 & 4.
 */

import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  serverTimestamp,
  collection,
  query,
  where,
  orderBy,
  limit,
  type DocumentReference,
  type Timestamp,
} from "firebase/firestore";
import { db } from "./app";
import type { ProblemSet, ProblemSetProblem } from "@/types/problem-set";
import type { TestResult } from "@/types/evaluate";

// ─── problemSets ────────────────────────────────────────────────────────────

export function getProblemSetRef(id: string): DocumentReference {
  return doc(db, "problemSets", id);
}

export async function getProblemSetDoc(id: string): Promise<ProblemSet | null> {
  const snap = await getDoc(getProblemSetRef(id));
  return snap.exists() ? (snap.data() as ProblemSet) : null;
}

export async function getAllProblemSets(): Promise<(ProblemSet & { id: string })[]> {
  const ref = collection(db, "problemSets");
  const snap = await getDocs(ref);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as ProblemSet & { id: string }));
}

/** Upsert a problemSet document (merge). Used by the load script. */
export async function setProblemSet(
  id: string,
  data: Omit<ProblemSet, "id" | "updatedAt">
): Promise<void> {
  const ref = getProblemSetRef(id);
  await setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

// ─── problemSetProblems ──────────────────────────────────────────────────────

export function getProblemSetProblemRef(id: string): DocumentReference {
  return doc(db, "problemSetProblems", id);
}

export async function getProblemSetProblemDoc(
  id: string
): Promise<ProblemSetProblem | null> {
  const snap = await getDoc(getProblemSetProblemRef(id));
  return snap.exists() ? (snap.data() as ProblemSetProblem) : null;
}

/** Fetch all problems belonging to a given problem set. */
export async function getProblemSetProblemsBySetId(
  problemSetId: string
): Promise<(ProblemSetProblem & { id: string })[]> {
  const ref = collection(db, "problemSetProblems");
  const q = query(ref, where("problemSetId", "==", problemSetId));
  const snap = await getDocs(q);
  return snap.docs.map(
    (d) => ({ id: d.id, ...d.data() } as ProblemSetProblem & { id: string })
  );
}

/** Fetch all problems across all problem sets. */
export async function getAllProblemSetProblems(): Promise<
  (ProblemSetProblem & { id: string })[]
> {
  const ref = collection(db, "problemSetProblems");
  const snap = await getDocs(ref);
  return snap.docs.map(
    (d) => ({ id: d.id, ...d.data() } as ProblemSetProblem & { id: string })
  );
}

/** Upsert a problemSetProblem document (merge). Used by the load script. */
export async function setProblemSetProblem(
  id: string,
  data: Omit<ProblemSetProblem, "id" | "updatedAt">
): Promise<void> {
  const ref = getProblemSetProblemRef(id);
  await setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

// ─── problemSetSubmissions ───────────────────────────────────────────────────

export interface ProblemSetSubmission {
  userId: string;
  problemId: string;
  problemSetId: string;
  taskId: string;
  code: string;
  language: string;
  status: "accepted" | "wrong_answer" | "runtime_error" | "time_limit" | "pending";
  testResults?: TestResult[];
  testsPassed?: number;
  testsTotal?: number;
  /** When set, submission was generated/solved by this model (profile shows under model name). */
  solvedByModel?: "chatgpt" | "grok" | null;
  submittedAt: Timestamp;
}

/** Create a new problemSetSubmission. Returns the new document id. */
export async function createProblemSetSubmission(
  data: Omit<ProblemSetSubmission, "submittedAt">
): Promise<string> {
  const ref = collection(db, "problemSetSubmissions");
  const docRef = await addDoc(ref, {
    ...data,
    submittedAt: serverTimestamp(),
  });
  return docRef.id;
}

// ─── problems-solved data layer ──────────────────────────────────────────────

/** A deduplicated, enriched record representing one problem the user has solved. */
export interface SolvedProblem {
  problemId: string;
  problemSetId: string;
  taskId: string;
  title: string;
  difficulty: ProblemSetProblem["difficulty"];
  category: string[];
  /** Route to the problem detail page */
  href: string;
  /** When set, accepted submission was generated/solved by this model */
  solvedByModel?: "chatgpt" | "grok" | null;
}

/**
 * Returns the unique set of problems a user has solved (accepted submission),
 * enriched with title, difficulty, and category from problemSetProblems.
 *
 * Steps:
 *   1. Fetch accepted submissions (ordered by submittedAt desc, limit 200).
 *   2. Dedupe by problemId — keeps the most recent accepted submission per problem.
 *   3. Fetch the corresponding problemSetProblem docs in parallel.
 *   4. Join and return, sorted by title. Problems deleted from Firestore are skipped.
 */
export async function getSolvedProblems(userId: string): Promise<SolvedProblem[]> {
  const submissions = await getAcceptedSubmissionsForUser(userId);

  // Dedupe: submissions are newest-first; first occurrence per problemId wins.
  const seen = new Set<string>();
  const unique = submissions.filter((s) => {
    if (seen.has(s.problemId)) return false;
    seen.add(s.problemId);
    return true;
  });

  if (unique.length === 0) return [];

  // Fetch all problem docs in parallel.
  const problemDocs = await Promise.all(
    unique.map((s) => getProblemSetProblemDoc(s.problemId))
  );

  // Join and build result list.
  const result: SolvedProblem[] = [];
  for (let i = 0; i < unique.length; i++) {
    const sub = unique[i];
    const problem = problemDocs[i];
    if (!problem) continue; // problem was deleted from Firestore; skip
    result.push({
      problemId: sub.problemId,
      problemSetId: sub.problemSetId,
      taskId: sub.taskId,
      title: problem.title,
      difficulty: problem.difficulty,
      category: problem.category,
      href: `/problems-new/${sub.problemSetId}/${sub.taskId}`,
      ...(sub.solvedByModel != null && { solvedByModel: sub.solvedByModel }),
    });
  }

  result.sort((a, b) => a.title.localeCompare(b.title));
  return result;
}

/** Get a user's accepted submissions for the "Problems solved" profile section. */
export async function getAcceptedSubmissionsForUser(
  userId: string
): Promise<(ProblemSetSubmission & { id: string })[]> {
  const ref = collection(db, "problemSetSubmissions");
  const q = query(
    ref,
    where("userId", "==", userId),
    where("status", "==", "accepted"),
    orderBy("submittedAt", "desc"),
    limit(200)
  );
  const snap = await getDocs(q);
  return snap.docs.map(
    (d) => ({ id: d.id, ...d.data() } as ProblemSetSubmission & { id: string })
  );
}
