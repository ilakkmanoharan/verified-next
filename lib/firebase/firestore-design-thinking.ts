/**
 * Firestore helpers for the designThinkingTasks collection.
 * Issue #12 – Design Thinking – Phase 3.
 */

import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  serverTimestamp,
  collection,
  query,
  where,
  orderBy,
  type DocumentReference,
} from "firebase/firestore";
import { db } from "./app";
import type {
  DesignThinkingTask,
  DesignThinkingTaskInput,
  DesignThinkingTaskUpdate,
} from "@/types/design-thinking";

const COLLECTION = "designThinkingTasks";

// ---------------------------------------------------------------------------
// Refs
// ---------------------------------------------------------------------------

export function getDesignThinkingTaskRef(id: string): DocumentReference {
  return doc(db, COLLECTION, id);
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

/**
 * Fetch a single design thinking task by its document ID.
 * Returns null if the document does not exist.
 */
export async function getDesignThinkingTask(
  id: string
): Promise<DesignThinkingTask | null> {
  const snap = await getDoc(getDesignThinkingTaskRef(id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as DesignThinkingTask;
}

/**
 * Fetch all design thinking tasks belonging to a specific user,
 * ordered by most-recently-updated first.
 */
export async function getDesignThinkingTasksByUser(
  userId: string
): Promise<DesignThinkingTask[]> {
  const ref = collection(db, COLLECTION);
  const q = query(
    ref,
    where("userId", "==", userId),
    orderBy("updatedAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map(
    (d) => ({ id: d.id, ...d.data() } as DesignThinkingTask)
  );
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

/**
 * Create a new design thinking task.
 * Sets `createdAt` and `updatedAt` to the server timestamp.
 * Returns the new document ID.
 */
export async function createDesignThinkingTask(
  data: DesignThinkingTaskInput
): Promise<string> {
  const ref = collection(db, COLLECTION);
  const docRef = await addDoc(ref, {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

/**
 * Update mutable fields on an existing design thinking task.
 * Always stamps `updatedAt` with the server timestamp.
 */
export async function updateDesignThinkingTask(
  id: string,
  data: DesignThinkingTaskUpdate
): Promise<void> {
  const ref = getDesignThinkingTaskRef(id);
  await updateDoc(ref, {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Upsert (create or overwrite) a design thinking task at a specific document ID.
 * Sets `updatedAt`; only sets `createdAt` when creating for the first time (via merge).
 */
export async function setDesignThinkingTask(
  id: string,
  data: DesignThinkingTaskInput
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
