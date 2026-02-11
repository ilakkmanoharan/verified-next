import type { Timestamp } from "firebase/firestore";

// Phase identifier type
export type PhaseId = "empathize" | "define" | "ideate" | "prototype" | "test";

// Canvas element base type
export interface CanvasElement {
  id: string;
  type: "shape" | "text" | "image";
  x: number;
  y: number;
  width: number;
  height: number;
  // Shape-specific
  shapeKind?: "rectangle" | "line" | "square" | "circle";
  // Text-specific
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  color?: string;
  fontWeight?: string;
  // Image-specific
  imageUrl?: string;
}

// Per-phase canvas state
export interface PhaseState {
  elements: CanvasElement[];
}

// Main design thinking task document
export interface DesignThinkingTask {
  id?: string;
  userId: string;
  title: string;
  type: "design_thinking";
  createdAt: Timestamp;
  updatedAt: Timestamp;
  phases: {
    empathize: PhaseState;
    define: PhaseState;
    ideate: PhaseState;
    prototype: PhaseState;
    test: PhaseState;
  };
}
