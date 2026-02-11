import type { Timestamp } from "firebase/firestore";

// ---------------------------------------------------------------------------
// Phase identifiers
// ---------------------------------------------------------------------------

export type PhaseId =
  | "empathize"
  | "define"
  | "ideate"
  | "prototype"
  | "test";

export const PHASE_IDS: PhaseId[] = [
  "empathize",
  "define",
  "ideate",
  "prototype",
  "test",
];

// ---------------------------------------------------------------------------
// Canvas element variants
// ---------------------------------------------------------------------------

export type ShapeKind = "rectangle" | "line" | "square" | "circle";

export type ElementType = "shape" | "text" | "image";

/** Base fields shared by every canvas element. */
interface BaseCanvasElement {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Optional rotation in degrees. */
  rotation?: number;
}

/** A geometric shape (rectangle, line, square, circle). */
export interface ShapeElement extends BaseCanvasElement {
  type: "shape";
  shapeKind: ShapeKind;
  /** Fill color (CSS color string). */
  fill?: string;
  /** Stroke/border color. */
  stroke?: string;
  strokeWidth?: number;
}

/** A text box with font and style controls. */
export interface TextElement extends BaseCanvasElement {
  type: "text";
  text: string;
  fontFamily?: string;
  fontSize?: number;
  color?: string;
  fontWeight?: "normal" | "bold";
  fontStyle?: "normal" | "italic";
  textDecoration?: "none" | "underline";
  textAlign?: "left" | "center" | "right";
}

/** An image placed on the canvas, stored via Cloud Storage URL. */
export interface ImageElement extends BaseCanvasElement {
  type: "image";
  /** Cloud Storage download URL. */
  imageUrl: string;
  /** Original filename for display in the Uploads sidebar. */
  fileName?: string;
}

/**
 * Discriminated union of all canvas element types.
 * Use `element.type` to narrow to the specific variant.
 */
export type CanvasElement = ShapeElement | TextElement | ImageElement;

// ---------------------------------------------------------------------------
// Phase state
// ---------------------------------------------------------------------------

export interface PhaseState {
  elements: CanvasElement[];
}

/** Map of all five phase canvases. */
export type PhaseMap = Record<PhaseId, PhaseState>;

// ---------------------------------------------------------------------------
// Design Thinking task document (Firestore)
// ---------------------------------------------------------------------------

export interface DesignThinkingTask {
  /** Firestore document ID (populated after read). */
  id?: string;
  /** Firebase Auth UID of the author. */
  userId: string;
  /** User-defined task title, e.g. "Untitled design". */
  title: string;
  /** Constant discriminant for unified "all my work" queries. */
  type: "design_thinking";
  createdAt: Timestamp;
  updatedAt: Timestamp;
  /** Per-phase canvas state. */
  phases: PhaseMap;
}

/** Input shape for creating a new task (no id, timestamps set server-side). */
export type DesignThinkingTaskInput = Omit<
  DesignThinkingTask,
  "id" | "createdAt" | "updatedAt"
>;

/** Partial update shape — any subset of mutable fields. */
export type DesignThinkingTaskUpdate = Partial<
  Pick<DesignThinkingTask, "title" | "phases">
>;

// ---------------------------------------------------------------------------
// Phase display metadata (used by UI)
// ---------------------------------------------------------------------------

export interface PhaseInfo {
  id: PhaseId;
  label: string;
  description: string[];
  goal: string;
}

export const PHASE_INFO: PhaseInfo[] = [
  {
    id: "empathize",
    label: "Empathize",
    description: [
      "Understand the people you're designing for.",
      "Observe users in real contexts.",
      "Listen deeply (interviews, shadowing).",
      "Focus on emotions, pain points, motivations.",
    ],
    goal: "Build genuine human understanding.",
  },
  {
    id: "define",
    label: "Define",
    description: [
      "Clearly frame the problem.",
      "Synthesize insights from empathy work.",
      "Articulate a sharp problem statement (often as a \u201cHow might we\u2026?\u201d).",
      "Narrow from symptoms to root causes.",
    ],
    goal: "Solve the right problem, not just a visible one.",
  },
  {
    id: "ideate",
    label: "Ideate",
    description: [
      "Generate possibilities\u2014lots of them.",
      "Brainstorm without judgment.",
      "Explore wild, safe, cheap, risky ideas.",
      "Combine and remix concepts.",
    ],
    goal: "Expand the solution space.",
  },
  {
    id: "prototype",
    label: "Prototype",
    description: [
      "Make ideas tangible.",
      "Build quick, low-fidelity versions (sketches, mockups, demos).",
      "Focus on learning, not perfection.",
      "Fail fast, learn faster.",
    ],
    goal: "Turn ideas into something you can test.",
  },
  {
    id: "test",
    label: "Test",
    description: [
      "Learn from real feedback.",
      "Put prototypes in users\u2019 hands.",
      "Observe what works and what breaks.",
      "Refine, redefine, or restart.",
    ],
    goal: "Validate assumptions and improve.",
  },
];

// ---------------------------------------------------------------------------
// Empty phase factory
// ---------------------------------------------------------------------------

export function emptyPhaseState(): PhaseState {
  return { elements: [] };
}

export function emptyPhaseMap(): PhaseMap {
  return {
    empathize: emptyPhaseState(),
    define: emptyPhaseState(),
    ideate: emptyPhaseState(),
    prototype: emptyPhaseState(),
    test: emptyPhaseState(),
  };
}
