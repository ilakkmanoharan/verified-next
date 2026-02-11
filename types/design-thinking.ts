import type { Timestamp } from "firebase/firestore";

// Phase identifier type
export type PhaseId = "empathize" | "define" | "ideate" | "prototype" | "test";

// Shape kind type
export type ShapeKind = "rectangle" | "line" | "square" | "circle";

// Canvas element base properties
interface CanvasElementBase {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

// Shape element
export interface ShapeElement extends CanvasElementBase {
  type: "shape";
  shapeKind: ShapeKind;
  color?: string;
}

// Text element
export interface TextElement extends CanvasElementBase {
  type: "text";
  text: string;
  fontFamily?: string;
  fontSize?: number;
  color?: string;
  fontWeight?: string;
}

// Image element
export interface ImageElement extends CanvasElementBase {
  type: "image";
  imageUrl: string;
}

// Discriminated union of all canvas elements
export type CanvasElement = ShapeElement | TextElement | ImageElement;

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
