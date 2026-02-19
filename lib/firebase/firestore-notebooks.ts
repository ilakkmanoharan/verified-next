/**
 * Firestore helpers for notebooks and notebookPages.
 * Spec: private/specs/writing.md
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
  Notebook,
  NotebookInput,
  NotebookPage,
  NotebookPageInput,
  NotebookPageUpdate,
} from "@/types/notebook";

const NOTEBOOKS_COLLECTION = "notebooks";
const PAGES_COLLECTION = "notebookPages";

// ─── notebooks ─────────────────────────────────────────────────────────────

export function getNotebookRef(id: string): DocumentReference {
  return doc(db, NOTEBOOKS_COLLECTION, id);
}

export async function getNotebook(id: string): Promise<Notebook | null> {
  const snap = await getDoc(getNotebookRef(id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Notebook;
}

export async function getNotebooksByUser(userId: string): Promise<Notebook[]> {
  const ref = collection(db, NOTEBOOKS_COLLECTION);
  const q = query(
    ref,
    where("userId", "==", userId),
    orderBy("updatedAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Notebook));
}

export async function createNotebook(data: NotebookInput): Promise<string> {
  const ref = collection(db, NOTEBOOKS_COLLECTION);
  const docRef = await addDoc(ref, {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateNotebookTitle(
  id: string,
  title: string
): Promise<void> {
  await updateDoc(getNotebookRef(id), {
    title,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteNotebook(id: string): Promise<void> {
  await deleteDoc(getNotebookRef(id));
}

// ─── notebookPages ──────────────────────────────────────────────────────────

export function getNotebookPageRef(id: string): DocumentReference {
  return doc(db, PAGES_COLLECTION, id);
}

export async function getNotebookPage(
  id: string
): Promise<NotebookPage | null> {
  const snap = await getDoc(getNotebookPageRef(id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as NotebookPage;
}

export async function getPagesByNotebook(
  notebookId: string
): Promise<NotebookPage[]> {
  const ref = collection(db, PAGES_COLLECTION);
  const q = query(
    ref,
    where("notebookId", "==", notebookId),
    orderBy("pageNumber", "asc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as NotebookPage));
}

export async function createNotebookPage(
  data: NotebookPageInput
): Promise<string> {
  const ref = collection(db, PAGES_COLLECTION);
  const docRef = await addDoc(ref, {
    ...data,
    isPublic: data.isPublic ?? false,
    content: data.content ?? "",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateNotebookPage(
  id: string,
  data: NotebookPageUpdate
): Promise<void> {
  const update: Record<string, unknown> = { ...data, updatedAt: serverTimestamp() };
  await updateDoc(getNotebookPageRef(id), update);
}

export async function deleteNotebookPage(id: string): Promise<void> {
  await deleteDoc(getNotebookPageRef(id));
}
