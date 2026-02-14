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

/** All supported shape kinds (Canva-like extended library). */
export type ShapeKind =
  | "rectangle"
  | "line"
  | "square"
  | "circle"
  // Lines
  | "line-dashed"
  | "line-dotted"
  | "arrow-right"
  | "arrow-left"
  | "arrow-both"
  // Basic
  | "triangle"
  | "triangle-down"
  | "oval"
  // Polygons
  | "pentagon"
  | "hexagon"
  | "heptagon"
  | "octagon"
  // Stars
  | "star-4"
  | "star-5"
  | "star-6"
  | "star-8"
  // Block arrows
  | "arrow-block-right"
  | "arrow-block-left"
  | "arrow-block-up"
  | "arrow-block-down"
  | "arrow-block-double"
  // Flowchart
  | "flowchart-hexagon-h"
  | "flowchart-oval"
  | "flowchart-rect"
  | "flowchart-diamond"
  | "flowchart-parallelogram"
  // Speech bubbles
  | "speech-rect"
  | "speech-oval"
  | "speech-cloud"
  | "thought-circle"
  // Clouds
  | "cloud-1"
  | "cloud-2"
  | "cloud-3"
  | "cloud-4"
  | "cloud-5"
  // Hearts, banners, teardrops
  | "heart"
  | "banner-ribbon"
  | "teardrop"
  // Cogs
  | "gear-1"
  | "gear-2"
  | "gear-3";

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

/** A geometric shape (extended Canva-like library). */
export interface ShapeElement extends BaseCanvasElement {
  type: "shape";
  shapeKind: ShapeKind;
  /** Fill color (CSS color string). */
  fill?: string;
  /** Stroke/border color. */
  stroke?: string;
  strokeWidth?: number;
  /** Dashed/dotted line style (e.g. "5,5", "2,4"). Omit for solid. */
  strokeDasharray?: string;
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
// Shape defaults and categories (Elements panel)
// ---------------------------------------------------------------------------

/** Default width/height per shape kind. */
export const SHAPE_DEFAULTS: Record<ShapeKind, { width: number; height: number }> = {
  rectangle: { width: 160, height: 80 },
  square: { width: 100, height: 100 },
  circle: { width: 100, height: 100 },
  line: { width: 160, height: 4 },
  "line-dashed": { width: 160, height: 4 },
  "line-dotted": { width: 160, height: 4 },
  "arrow-right": { width: 160, height: 24 },
  "arrow-left": { width: 160, height: 24 },
  "arrow-both": { width: 160, height: 24 },
  triangle: { width: 100, height: 86 },
  "triangle-down": { width: 100, height: 86 },
  oval: { width: 120, height: 80 },
  pentagon: { width: 100, height: 96 },
  hexagon: { width: 100, height: 86 },
  heptagon: { width: 100, height: 96 },
  octagon: { width: 100, height: 96 },
  "star-4": { width: 80, height: 80 },
  "star-5": { width: 80, height: 80 },
  "star-6": { width: 80, height: 80 },
  "star-8": { width: 80, height: 80 },
  "arrow-block-right": { width: 120, height: 60 },
  "arrow-block-left": { width: 120, height: 60 },
  "arrow-block-up": { width: 60, height: 100 },
  "arrow-block-down": { width: 60, height: 100 },
  "arrow-block-double": { width: 120, height: 60 },
  "flowchart-hexagon-h": { width: 120, height: 60 },
  "flowchart-oval": { width: 100, height: 56 },
  "flowchart-rect": { width: 100, height: 56 },
  "flowchart-diamond": { width: 80, height: 80 },
  "flowchart-parallelogram": { width: 100, height: 56 },
  "speech-rect": { width: 100, height: 70 },
  "speech-oval": { width: 100, height: 60 },
  "speech-cloud": { width: 100, height: 60 },
  "thought-circle": { width: 80, height: 80 },
  "cloud-1": { width: 100, height: 56 },
  "cloud-2": { width: 100, height: 56 },
  "cloud-3": { width: 100, height: 56 },
  "cloud-4": { width: 100, height: 56 },
  "cloud-5": { width: 100, height: 56 },
  heart: { width: 80, height: 72 },
  "banner-ribbon": { width: 120, height: 48 },
  teardrop: { width: 60, height: 80 },
  "gear-1": { width: 80, height: 80 },
  "gear-2": { width: 80, height: 80 },
  "gear-3": { width: 80, height: 80 },
};

/** Category ID and label for Elements panel. */
export type ShapeCategoryId =
  | "lines"
  | "basic"
  | "polygons"
  | "stars"
  | "block-arrows"
  | "flowchart"
  | "speech"
  | "clouds"
  | "hearts-banners"
  | "gears";

export interface ShapeCategory {
  id: ShapeCategoryId;
  label: string;
  shapeKinds: ShapeKind[];
}

/** Categories for the Elements panel (search and horizontal rows). */
export const SHAPE_CATEGORIES: ShapeCategory[] = [
  { id: "lines", label: "Lines", shapeKinds: ["line", "line-dashed", "line-dotted", "arrow-right", "arrow-left", "arrow-both"] },
  { id: "basic", label: "Basic", shapeKinds: ["rectangle", "square", "circle", "triangle", "triangle-down", "oval"] },
  { id: "polygons", label: "Polygons", shapeKinds: ["pentagon", "hexagon", "heptagon", "octagon"] },
  { id: "stars", label: "Stars", shapeKinds: ["star-4", "star-5", "star-6", "star-8"] },
  { id: "block-arrows", label: "Block arrows", shapeKinds: ["arrow-block-right", "arrow-block-left", "arrow-block-up", "arrow-block-down", "arrow-block-double"] },
  { id: "flowchart", label: "Flowchart", shapeKinds: ["flowchart-hexagon-h", "flowchart-oval", "flowchart-rect", "flowchart-diamond", "flowchart-parallelogram"] },
  { id: "speech", label: "Speech & thought", shapeKinds: ["speech-rect", "speech-oval", "speech-cloud", "thought-circle"] },
  { id: "clouds", label: "Clouds", shapeKinds: ["cloud-1", "cloud-2", "cloud-3", "cloud-4", "cloud-5"] },
  { id: "hearts-banners", label: "Hearts & banners", shapeKinds: ["heart", "banner-ribbon", "teardrop"] },
  { id: "gears", label: "Gears", shapeKinds: ["gear-1", "gear-2", "gear-3"] },
];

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
