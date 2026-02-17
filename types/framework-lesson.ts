/**
 * Framework Lessons: user-created lessons keyed by Cognitive Gym framework.
 * Each phase = tab; each tab = list of blocks (Medium-style).
 * Spec: private/specs/cognitive-gym/framework-lessons-spec.md
 */

import type { Timestamp } from "firebase/firestore";

// ---------------------------------------------------------------------------
// Block types (discriminated union)
// ---------------------------------------------------------------------------

export interface LessonBlockBase {
  id: string;
}

/** One flowing markdown area (paragraphs, headings, formulas via \[ ... \], etc.). */
export interface MarkdownBlock extends LessonBlockBase {
  type: "markdown";
  content: string;
}

export interface ParagraphBlock extends LessonBlockBase {
  type: "paragraph";
  text: string;
}

export interface HeadingBlock extends LessonBlockBase {
  type: "heading";
  level: 1 | 2;
  text: string;
}

export interface FormulaBlock extends LessonBlockBase {
  type: "formula";
  latex: string;
}

export interface ImageBlock extends LessonBlockBase {
  type: "image";
  url: string;
  alt?: string;
}

export interface GraphSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface GraphBlock extends LessonBlockBase {
  type: "graph";
  segments: GraphSegment[];
  width: number;
  height: number;
}

export interface CalloutBlock extends LessonBlockBase {
  type: "callout";
  variant: "text" | "formula";
  content: string;
}

export interface DividerBlock extends LessonBlockBase {
  type: "divider";
}

export type LessonBlock =
  | MarkdownBlock
  | ParagraphBlock
  | HeadingBlock
  | FormulaBlock
  | ImageBlock
  | GraphBlock
  | CalloutBlock
  | DividerBlock;

/** Phase key: "problem-definition" (first tab) or "0", "1", ... for framework phases. */
export const PROBLEM_DEFINITION_PHASE_KEY = "problem-definition";

/** Phase index "0", "1", ... and optionally "problem-definition". */
export type PhaseContentMap = Record<string, LessonBlock[]>;

// ---------------------------------------------------------------------------
// Lesson document (Firestore)
// ---------------------------------------------------------------------------

export interface FrameworkLesson {
  id?: string;
  userId: string;
  frameworkId: string;
  title: string;
  type: "framework_lesson";
  /** For list order (higher = higher in list). Defaults to updatedAt ms when missing. */
  order?: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  phases: PhaseContentMap;
}

export type FrameworkLessonInput = Omit<
  FrameworkLesson,
  "id" | "createdAt" | "updatedAt"
>;

export type FrameworkLessonUpdate = Partial<
  Pick<FrameworkLesson, "title" | "phases" | "order">
>;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function createBlockId(): string {
  return `b_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

export function createEmptyBlock<T extends LessonBlock>(
  type: T["type"],
  defaults: Omit<T, "id" | "type">
): T {
  return { id: createBlockId(), type, ...defaults } as T;
}

export const DEFAULT_GRAPH_SIZE = { width: 600, height: 400 };

/** Block types that are shown in the simplified editor (one flowing area + picture + graph). */
export type SimplifiedBlock = MarkdownBlock | ImageBlock | GraphBlock;

/** Convert legacy blocks (paragraph, heading, formula, etc.) to markdown; keep image and graph. */
export function normalizeToSimplifiedBlocks(blocks: LessonBlock[]): SimplifiedBlock[] {
  const out: SimplifiedBlock[] = [];
  let markdownParts: string[] = [];

  function flushMarkdown() {
    if (markdownParts.length > 0) {
      out.push({
        id: createBlockId(),
        type: "markdown",
        content: markdownParts.join("\n\n"),
      });
      markdownParts = [];
    }
  }

  for (const b of blocks) {
    switch (b.type) {
      case "markdown":
        markdownParts.push(b.content);
        break;
      case "paragraph":
        markdownParts.push(b.text);
        break;
      case "heading":
        markdownParts.push(`${"#".repeat(b.level)} ${b.text}`);
        break;
      case "formula":
        markdownParts.push(`\\[ ${b.latex} \\]`);
        break;
      case "callout":
        markdownParts.push(b.variant === "formula" ? `\\[ ${b.content} \\]` : b.content);
        break;
      case "divider":
        markdownParts.push("\n---\n");
        break;
      case "image":
        flushMarkdown();
        out.push(b);
        break;
      case "graph":
        flushMarkdown();
        out.push(b);
        break;
      default:
        break;
    }
  }
  flushMarkdown();
  if (out.length === 0) {
    out.push({ id: createBlockId(), type: "markdown", content: "" });
  }
  return out;
}
