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
import type { DesignThinkingTask } from "@/types/design-thinking";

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

// ----- Design Thinking Tasks -----

export function getDesignThinkingTaskRef(id: string): DocumentReference {
  return doc(db, "designThinkingTasks", id);
}

export async function getDesignThinkingTask(id: string): Promise<(DesignThinkingTask & { id: string }) | null> {
  const snap = await getDoc(getDesignThinkingTaskRef(id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as DesignThinkingTask & { id: string };
}

export async function createDesignThinkingTask(data: {
  userId: string;
  title: string;
}): Promise<string> {
  const ref = collection(db, "designThinkingTasks");
  const docRef = await addDoc(ref, {
    userId: data.userId,
    title: data.title,
    type: "design_thinking",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    phases: {
      empathize: { elements: [] },
      define: { elements: [] },
      ideate: { elements: [] },
      prototype: { elements: [] },
      test: { elements: [] },
    },
  });
  return docRef.id;
}

export async function updateDesignThinkingTask(
  id: string,
  data: Partial<Pick<DesignThinkingTask, "title" | "phases">>
): Promise<void> {
  const ref = getDesignThinkingTaskRef(id);
  await setDoc(
    ref,
    {
      ...data,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function getDesignThinkingTasksForUser(
  userId: string
): Promise<(DesignThinkingTask & { id: string })[]> {
  const ref = collection(db, "designThinkingTasks");
  const q = query(
    ref,
    where("userId", "==", userId),
    orderBy("updatedAt", "desc"),
    limit(50)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as DesignThinkingTask & { id: string }));
}
