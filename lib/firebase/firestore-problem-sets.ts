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
