/**
 * Types for Writing → Notebooks.
 * Spec: private/specs/writing.md
 */

import type { Timestamp } from "firebase/firestore";

export interface Notebook {
  id: string;
  userId: string;
  title: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface NotebookInput {
  userId: string;
  title: string;
}

export type PaperType = "ruled" | "graph" | "math";

export interface NotebookPage {
  id: string;
  notebookId: string;
  userId: string;
  pageNumber: number;
  paperType: PaperType;
  isPublic: boolean;
  content: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface NotebookPageInput {
  notebookId: string;
  userId: string;
  pageNumber: number;
  paperType: PaperType;
  isPublic?: boolean;
  content?: string;
}

export interface NotebookPageUpdate {
  paperType?: PaperType;
  isPublic?: boolean;
  content?: string;
}
