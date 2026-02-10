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
import type { UserRecord, UserRecordInput } from "@/types/user";
import type { Profile, ProfileInput } from "@/types/profile";
import type { Test, Question, TestAttempt } from "@/types/test";
import type { CodingProblem, Submission } from "@/types/problem";
import type {
  ProblemSet,
  ProblemSetProblem,
  ProblemSetSubmission,
  SolvedProblemSummary,
} from "@/types/problemSet";

export function getUserRef(uid: string): DocumentReference {
  return doc(db, "users", uid);
}

export function getProfileRef(uid: string): DocumentReference {
  return doc(db, "profiles", uid);
}

export async function getUserDoc(uid: string): Promise<UserRecord | null> {
  const ref = getUserRef(uid);
  const snap = await getDoc(ref);
  return snap.exists() ? (snap.data() as UserRecord) : null;
}

export async function getProfileDoc(uid: string): Promise<Profile | null> {
  const ref = getProfileRef(uid);
  const snap = await getDoc(ref);
  return snap.exists() ? (snap.data() as Profile) : null;
}

export async function createUserRecord(
  uid: string,
  input: UserRecordInput
): Promise<void> {
  const ref = getUserRef(uid);
  const now = serverTimestamp() as Timestamp;
  await setDoc(ref, {
    email: input.email,
    displayName: input.displayName ?? null,
    photoURL: input.photoURL ?? null,
    role: input.role ?? "candidate",
    createdAt: now,
    updatedAt: now,
  });
}

export async function updateUserRecord(
  uid: string,
  data: Partial<Pick<UserRecord, "displayName" | "photoURL">>
): Promise<void> {
  const ref = getUserRef(uid);
  await setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

export async function createProfileRecord(uid: string): Promise<void> {
  const ref = getProfileRef(uid);
  const now = serverTimestamp() as Timestamp;
  await setDoc(ref, {
    headline: null,
    bio: null,
    visibility: "public",
    experience: [],
    education: [],
    projects: [],
    certifications: [],
    skills: [],
    links: {},
    createdAt: now,
    updatedAt: now,
  });
}

export async function setProfile(uid: string, data: ProfileInput): Promise<void> {
  const ref = getProfileRef(uid);
  const links = data.links
    ? {
        ...(data.links.github != null && { github: data.links.github }),
        ...(data.links.linkedin != null && { linkedin: data.links.linkedin }),
        ...(data.links.portfolio != null && { portfolio: data.links.portfolio }),
      }
    : {};
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (data.headline !== undefined) payload.headline = data.headline;
  if (data.bio !== undefined) payload.bio = data.bio;
  if (data.visibility !== undefined) payload.visibility = data.visibility;
  if (data.experience !== undefined) payload.experience = data.experience;
  if (data.education !== undefined) payload.education = data.education;
  if (data.projects !== undefined) payload.projects = data.projects;
  if (data.certifications !== undefined) payload.certifications = data.certifications;
  if (data.skills !== undefined) payload.skills = data.skills;
  if (Object.keys(links).length > 0) payload.links = links;
  await setDoc(ref, payload, { merge: true });
}

// ----- Tests & Questions -----

export function getTestRef(testId: string): DocumentReference {
  return doc(db, "tests", testId);
}

export function getQuestionRef(questionId: string): DocumentReference {
  return doc(db, "questions", questionId);
}

export async function getTestDoc(testId: string): Promise<Test | null> {
  const snap = await getDoc(getTestRef(testId));
  return snap.exists() ? (snap.data() as Test) : null;
}

export async function getQuestionDoc(questionId: string): Promise<Question | null> {
  const snap = await getDoc(getQuestionRef(questionId));
  return snap.exists() ? (snap.data() as Question) : null;
}

const LEVEL_ORDER: string[] = ["basic", "medium", "hard", "very_hard", "expert"];

export async function getTestsByFocus(focusArea: string): Promise<(Test & { id: string })[]> {
  const ref = collection(db, "tests");
  const q = query(ref, where("focusArea", "==", focusArea));
  const snap = await getDocs(q);
  const tests = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Test & { id: string }));
  tests.sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level));
  return tests;
}

export async function getAllTests(): Promise<(Test & { id: string })[]> {
  const ref = collection(db, "tests");
  const snap = await getDocs(ref);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Test & { id: string }));
}

// ----- Coding problems (LeetCode-style) -----

export function getProblemRef(problemId: string): DocumentReference {
  return doc(db, "problems", problemId);
}

export async function getProblemDoc(problemId: string): Promise<CodingProblem | null> {
  const snap = await getDoc(getProblemRef(problemId));
  return snap.exists() ? (snap.data() as CodingProblem) : null;
}

export async function getProblemBySlug(slug: string): Promise<(CodingProblem & { id: string }) | null> {
  const ref = collection(db, "problems");
  const q = query(ref, where("slug", "==", slug));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() } as CodingProblem & { id: string };
}

export async function getAllProblems(): Promise<(CodingProblem & { id: string })[]> {
  const ref = collection(db, "problems");
  const snap = await getDocs(ref);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as CodingProblem & { id: string }));
}

// ----- Submissions (code runs per user per problem) -----

export async function createSubmission(
  userId: string,
  problemId: string,
  code: string,
  language: string,
  status: Submission["status"],
  runOutput?: string,
  runError?: string
): Promise<string> {
  const ref = collection(db, "submissions");
  const docRef = await addDoc(ref, {
    userId,
    problemId,
    code,
    language,
    status,
    runOutput: runOutput ?? null,
    runError: runError ?? null,
    submittedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function getSubmissionsForProblem(
  userId: string,
  problemId: string
): Promise<(Submission & { id: string })[]> {
  const ref = collection(db, "submissions");
  const q = query(
    ref,
    where("userId", "==", userId),
    where("problemId", "==", problemId),
    orderBy("submittedAt", "desc"),
    limit(20)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Submission & { id: string }));
}

// ----- Test Attempts (completed tests with scores) -----

export async function createTestAttempt(
  userId: string,
  data: {
    testId: string;
    testTitle: string;
    score: number;
    total: number;
    passed?: boolean;
  }
): Promise<string> {
  const ref = collection(db, "testAttempts");
  const docRef = await addDoc(ref, {
    userId,
    testId: data.testId,
    testTitle: data.testTitle,
    score: data.score,
    total: data.total,
    passed: data.passed ?? null,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function getTestAttemptsForUser(
  userId: string
): Promise<(TestAttempt & { id: string })[]> {
  const ref = collection(db, "testAttempts");
  const q = query(
    ref,
    where("userId", "==", userId),
    orderBy("createdAt", "desc"),
    limit(50)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as TestAttempt & { id: string }));
}

// ----- Problem Sets (GitHub-synced) -----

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

export async function setProblemSet(
  id: string,
  data: Omit<ProblemSet, "id" | "updatedAt">
): Promise<void> {
  const ref = getProblemSetRef(id);
  await setDoc(ref, { ...data, id, updatedAt: serverTimestamp() }, { merge: true });
}

// ----- Problem Set Problems -----

export function getProblemSetProblemRef(id: string): DocumentReference {
  return doc(db, "problemSetProblems", id);
}

export async function getProblemSetProblemDoc(
  id: string
): Promise<ProblemSetProblem | null> {
  const snap = await getDoc(getProblemSetProblemRef(id));
  return snap.exists() ? (snap.data() as ProblemSetProblem) : null;
}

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

export async function getAllProblemSetProblems(): Promise<
  (ProblemSetProblem & { id: string })[]
> {
  const ref = collection(db, "problemSetProblems");
  const snap = await getDocs(ref);
  return snap.docs.map(
    (d) => ({ id: d.id, ...d.data() } as ProblemSetProblem & { id: string })
  );
}

export async function setProblemSetProblem(
  id: string,
  data: Omit<ProblemSetProblem, "id" | "updatedAt">
): Promise<void> {
  const ref = getProblemSetProblemRef(id);
  await setDoc(ref, { ...data, id, updatedAt: serverTimestamp() }, { merge: true });
}

// ----- Problem Set Submissions -----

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

export async function getProblemSetSubmissionsForUser(
  userId: string
): Promise<(ProblemSetSubmission & { id: string })[]> {
  const ref = collection(db, "problemSetSubmissions");
  const q = query(
    ref,
    where("userId", "==", userId),
    orderBy("submittedAt", "desc"),
    limit(100)
  );
  const snap = await getDocs(q);
  return snap.docs.map(
    (d) => ({ id: d.id, ...d.data() } as ProblemSetSubmission & { id: string })
  );
}

export async function getProblemSetSubmissionsForProblem(
  userId: string,
  problemId: string
): Promise<(ProblemSetSubmission & { id: string })[]> {
  const ref = collection(db, "problemSetSubmissions");
  const q = query(
    ref,
    where("userId", "==", userId),
    where("problemId", "==", problemId),
    orderBy("submittedAt", "desc"),
    limit(20)
  );
  const snap = await getDocs(q);
  return snap.docs.map(
    (d) => ({ id: d.id, ...d.data() } as ProblemSetSubmission & { id: string })
  );
}

// ----- Solved Problems (profile) -----

export async function getAcceptedProblemSetSubmissions(
  userId: string
): Promise<ProblemSetSubmission[]> {
  const ref = collection(db, "problemSetSubmissions");
  const q = query(
    ref,
    where("userId", "==", userId),
    where("status", "==", "accepted"),
    orderBy("submittedAt", "desc"),
    limit(200)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as ProblemSetSubmission);
}

export async function getSolvedProblemsForUser(
  userId: string
): Promise<SolvedProblemSummary[]> {
  const submissions = await getAcceptedProblemSetSubmissions(userId);

  // Dedupe by problemId — keep the first (most recent) submission per problem
  const seen = new Set<string>();
  const uniqueProblemIds: string[] = [];
  for (const sub of submissions) {
    if (!seen.has(sub.problemId)) {
      seen.add(sub.problemId);
      uniqueProblemIds.push(sub.problemId);
    }
  }

  if (uniqueProblemIds.length === 0) return [];

  // Batch-fetch problem details
  const problems = await Promise.all(
    uniqueProblemIds.map((pid) => getProblemSetProblemDoc(pid))
  );

  const summaries: SolvedProblemSummary[] = [];
  for (let i = 0; i < uniqueProblemIds.length; i++) {
    const prob = problems[i];
    if (!prob) continue; // problem may have been deleted
    summaries.push({
      problemId: uniqueProblemIds[i],
      problemSetId: prob.problemSetId,
      taskId: prob.taskId,
      title: prob.title,
      difficulty: prob.difficulty,
      category: prob.category,
      link: `/problems-new/${prob.problemSetId}/${prob.taskId}`,
    });
  }

  return summaries;
}
