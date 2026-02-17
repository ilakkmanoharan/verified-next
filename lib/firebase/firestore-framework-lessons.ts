/**
 * Firestore helpers for frameworkLessons collection.
 * Spec: private/specs/cognitive-gym/framework-lessons-spec.md
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  type DocumentReference,
} from "firebase/firestore";
import { db } from "./app";
import type {
  FrameworkLesson,
  FrameworkLessonInput,
  FrameworkLessonUpdate,
} from "@/types/framework-lesson";

const COLLECTION = "frameworkLessons";

export function getFrameworkLessonRef(id: string): DocumentReference {
  return doc(db, COLLECTION, id);
}

export async function getFrameworkLesson(
  id: string
): Promise<FrameworkLesson | null> {
  const snap = await getDoc(getFrameworkLessonRef(id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as FrameworkLesson;
}

export async function getFrameworkLessonsByUser(
  userId: string
): Promise<FrameworkLesson[]> {
  const ref = collection(db, COLLECTION);
  const q = query(
    ref,
    where("userId", "==", userId),
    orderBy("updatedAt", "desc")
  );
  const snap = await getDocs(q);
  const lessons = snap.docs.map(
    (d) => ({ id: d.id, ...d.data() } as FrameworkLesson)
  );
  lessons.sort((a, b) => {
    const orderA = a.order ?? (a.updatedAt?.toMillis?.() ?? 0);
    const orderB = b.order ?? (b.updatedAt?.toMillis?.() ?? 0);
    return orderB - orderA;
  });
  return lessons;
}

export async function deleteFrameworkLesson(id: string): Promise<void> {
  await deleteDoc(getFrameworkLessonRef(id));
}

export async function createFrameworkLesson(
  data: FrameworkLessonInput
): Promise<string> {
  const ref = collection(db, COLLECTION);
  const order = Date.now();
  const docRef = await addDoc(ref, {
    ...data,
    order,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateFrameworkLesson(
  id: string,
  data: FrameworkLessonUpdate
): Promise<void> {
  await updateDoc(getFrameworkLessonRef(id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}
