"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import type {
  PhaseId,
  PhaseMap,
  PhaseState,
  CanvasElement,
  ShapeElement,
  ShapeKind,
  TextElement,
  ImageElement,
} from "@/types/design-thinking";

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface Props {
  phaseId: PhaseId;
  phaseState: PhaseState;
  phases: PhaseMap;
  onPhasesChange: (phases: PhaseMap) => void;
  onSave: () => void;
}

// ---------------------------------------------------------------------------
// PhaseCanvas
// ---------------------------------------------------------------------------

export function PhaseCanvas({
  phaseId,
  phaseState,
  phases,
  onPhasesChange,
  onSave,
}: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const elements = phaseState?.elements ?? [];

  // ---------------------------------------------------------------------------
  // Element mutation helpers
  // ---------------------------------------------------------------------------

  const updateElement = useCallback(
    (id: string, patch: Partial<CanvasElement>) => {
      onPhasesChange({
        ...phases,
        [phaseId]: {
          ...phases[phaseId],
          elements: phases[phaseId].elements.map((el) =>
            el.id === id ? ({ ...el, ...patch } as CanvasElement) : el
          ),
        },
      });
    },
    [phases, phaseId, onPhasesChange]
  );

  const deleteElement = useCallback(
    (id: string) => {
      onPhasesChange({
        ...phases,
        [phaseId]: {
          ...phases[phaseId],
          elements: phases[phaseId].elements.filter((el) => el.id !== id),
        },
      });
      setSelectedId(null);
    },
    [phases, phaseId, onPhasesChange]
  );

  // ---------------------------------------------------------------------------
  // Keyboard delete — Delete / Backspace removes the selected element
  // (skipped when the user is typing inside a contentEditable)
  // ---------------------------------------------------------------------------

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (!selectedId) return;
      if (e.key !== "Delete" && e.key !== "Backspace") return;
      if ((e.target as HTMLElement).isContentEditable) return;
      e.preventDefault();
      deleteElement(selectedId);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedId, deleteElement]);

  // ---------------------------------------------------------------------------
  // Drag — attached to window so movement/release outside the canvas works
  // ---------------------------------------------------------------------------

  const dragging = useRef<{
    id: string;
    startMouseX: number;
    startMouseY: number;
    startX: number;
    startY: number;
  } | null>(null);

  // Always-fresh refs so the window listeners never close over stale callbacks.
  const updateElementRef = useRef(updateElement);
  const onSaveRef = useRef(onSave);
  useEffect(() => { updateElementRef.current = updateElement; }, [updateElement]);
  useEffect(() => { onSaveRef.current = onSave; }, [onSave]);

  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      if (!dragging.current) return;
      const dx = e.clientX - dragging.current.startMouseX;
      const dy = e.clientY - dragging.current.startMouseY;
      updateElementRef.current(dragging.current.id, {
        x: dragging.current.startX + dx,
        y: dragging.current.startY + dy,
      } as Partial<CanvasElement>);
    }
    function handleMouseUp() {
      if (dragging.current) {
        dragging.current = null;
        onSaveRef.current();
      }
    }
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []); // registers once; reads latest values via refs

  const handleElementMouseDown = useCallback(
    (e: React.MouseEvent, el: CanvasElement) => {
      e.stopPropagation();
      setSelectedId(el.id);
      dragging.current = {
        id: el.id,
        startMouseX: e.clientX,
        startMouseY: e.clientY,
        startX: el.x,
        startY: el.y,
      };
    },
    []
  );

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div
      className="relative flex-1 overflow-auto bg-zinc-950"
      onClick={() => setSelectedId(null)}
    >
      {/* Canvas surface — 1200 × 800 white-tinted board */}
      <div
        className="relative mx-auto my-8 rounded-lg border border-zinc-800 bg-white/[0.03]"
        style={{ width: 1200, height: 800 }}
      >
        {/* Empty-state hint */}
        {elements.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 select-none">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" className="text-zinc-700">
              <rect x="4" y="10" width="32" height="20" rx="3" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="20" cy="20" r="6" stroke="currentColor" strokeWidth="1.5" />
              <line x1="4" y1="36" x2="36" y2="36" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <p className="text-sm text-zinc-600">
              Use the sidebar to add shapes, text, or images.
            </p>
          </div>
        )}

        {/* Elements */}
        {elements.map((el) => {
          const isSelected = selectedId === el.id;
          if (el.type === "shape") {
            return (
              <ShapeElementView
                key={el.id}
                element={el}
                selected={isSelected}
                onMouseDown={(e) => handleElementMouseDown(e, el)}
                onDelete={() => deleteElement(el.id)}
              />
            );
          }
          if (el.type === "text") {
            return (
              <TextElementView
                key={el.id}
                element={el}
                selected={isSelected}
                onMouseDown={(e) => handleElementMouseDown(e, el)}
                onDelete={() => deleteElement(el.id)}
                onChange={(text) =>
                  updateElement(el.id, { text } as Partial<CanvasElement>)
                }
              />
            );
          }
          return (
            <ImageElementView
              key={el.id}
              element={el as ImageElement}
              selected={isSelected}
              onMouseDown={(e) => handleElementMouseDown(e, el)}
              onDelete={() => deleteElement(el.id)}
            />
          );
        })}
      </div>

      {/* Selection hint */}
      {selectedId && (
        <p className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-lg bg-zinc-800/90 px-3 py-1.5 text-xs text-zinc-400">
          Drag to move · Delete/Backspace to remove · click canvas to deselect
        </p>
      )}
    </div>
  );
}

// ===========================================================================
// Shape element — SVG-based rendering
// ===========================================================================

interface ShapeViewProps {
  element: ShapeElement;
  selected: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onDelete: () => void;
}

function ShapeElementView({ element, selected, onMouseDown, onDelete }: ShapeViewProps) {
  const { x, y, width, height, shapeKind, fill, stroke, strokeWidth } = element;
  const sw = strokeWidth ?? 2;
  const fillColor = fill ?? "#3b82f6";
  const strokeColor = stroke ?? "#2563eb";

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width,
        height,
        cursor: "move",
        userSelect: "none",
      }}
      onMouseDown={onMouseDown}
      onClick={(e) => e.stopPropagation()}
    >
      {/* SVG shape — overflow visible so stroke at edge isn't clipped */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: "block", overflow: "visible" }}
        aria-hidden
      >
        <ShapePath
          kind={shapeKind}
          width={width}
          height={height}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={sw}
        />
      </svg>

      {/* Selection overlay — dashed outline + 8 handles + delete button */}
      {selected && (
        <ShapeSelectionOverlay
          width={width}
          height={height}
          onDelete={onDelete}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// SVG shape path — one per shapeKind
// ---------------------------------------------------------------------------

interface ShapePathProps {
  kind: ShapeKind;
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
}

function ShapePath({ kind, width, height, fill, stroke, strokeWidth }: ShapePathProps) {
  const sw = strokeWidth;
  const half = sw / 2;

  switch (kind) {
    case "rectangle":
    case "square":
      return (
        <rect
          x={half}
          y={half}
          width={Math.max(width - sw, 1)}
          height={Math.max(height - sw, 1)}
          rx={3}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );

    case "circle":
      return (
        <ellipse
          cx={width / 2}
          cy={height / 2}
          rx={Math.max((width - sw) / 2, 1)}
          ry={Math.max((height - sw) / 2, 1)}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );

    case "line":
      // The element's height doubles as the visual line thickness.
      return (
        <line
          x1={half}
          y1={height / 2}
          x2={Math.max(width - half, 1)}
          y2={height / 2}
          stroke={fill}
          strokeWidth={Math.max(height, 2)}
          strokeLinecap="round"
        />
      );
  }
}

// ---------------------------------------------------------------------------
// Selection overlay — dashed bounding-box + 8 resize handle dots + delete
// ---------------------------------------------------------------------------

const HANDLE_SIZE = 8;
const HANDLE_HALF = HANDLE_SIZE / 2;

// Handle positions: corners + midpoints (clockwise from top-left)
function handlePositions(w: number, h: number) {
  return [
    { x: 0,     y: 0     }, // top-left
    { x: w / 2, y: 0     }, // top-mid
    { x: w,     y: 0     }, // top-right
    { x: w,     y: h / 2 }, // mid-right
    { x: w,     y: h     }, // bottom-right
    { x: w / 2, y: h     }, // bottom-mid
    { x: 0,     y: h     }, // bottom-left
    { x: 0,     y: h / 2 }, // mid-left
  ];
}

interface SelectionOverlayProps {
  width: number;
  height: number;
  onDelete: () => void;
}

function ShapeSelectionOverlay({ width, height, onDelete }: SelectionOverlayProps) {
  return (
    <>
      {/* Dashed bounding-box outline */}
      <div
        style={{
          position: "absolute",
          inset: -2,
          border: "1.5px dashed #3b82f6",
          borderRadius: 3,
          pointerEvents: "none",
        }}
      />

      {/* Resize handle dots (visual only — resize wired in a later phase) */}
      {handlePositions(width, height).map(({ x, y }, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: x - HANDLE_HALF,
            top: y - HANDLE_HALF,
            width: HANDLE_SIZE,
            height: HANDLE_SIZE,
            background: "white",
            border: "1.5px solid #3b82f6",
            borderRadius: 2,
            pointerEvents: "none",
          }}
        />
      ))}

      {/* Delete button */}
      <DeleteButton onDelete={onDelete} />
    </>
  );
}

// ===========================================================================
// Text element view
// ===========================================================================

interface TextViewProps {
  element: TextElement;
  selected: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onDelete: () => void;
  onChange: (text: string) => void;
}

function TextElementView({ element, selected, onMouseDown, onDelete, onChange }: TextViewProps) {
  const { x, y, width, height, text, fontFamily, fontSize, color, fontWeight } = element;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width,
        minHeight: height,
        cursor: "move",
        outline: selected ? "1.5px dashed #3b82f6" : "1px dashed #3f3f46",
        outlineOffset: 2,
        userSelect: "none",
      }}
      onMouseDown={onMouseDown}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        contentEditable
        suppressContentEditableWarning
        onInput={(e) => onChange((e.currentTarget as HTMLDivElement).innerText)}
        style={{
          width: "100%",
          minHeight: height,
          fontFamily: fontFamily ?? "sans-serif",
          fontSize: fontSize ?? 16,
          color: color ?? "#ffffff",
          fontWeight: fontWeight ?? "normal",
          padding: "4px 6px",
          outline: "none",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          cursor: "text",
          userSelect: "text",
        }}
      >
        {text}
      </div>
      {selected && <DeleteButton onDelete={onDelete} />}
    </div>
  );
}

// ===========================================================================
// Image element view
// ===========================================================================

interface ImageViewProps {
  element: ImageElement;
  selected: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onDelete: () => void;
}

function ImageElementView({ element, selected, onMouseDown, onDelete }: ImageViewProps) {
  const { x, y, width, height, imageUrl } = element;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width,
        height,
        cursor: "move",
        outline: selected ? "1.5px dashed #3b82f6" : "none",
        outlineOffset: 2,
        overflow: "hidden",
        userSelect: "none",
      }}
      onMouseDown={onMouseDown}
      onClick={(e) => e.stopPropagation()}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt=""
        style={{ width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }}
        draggable={false}
      />
      {selected && <DeleteButton onDelete={onDelete} />}
    </div>
  );
}

// ===========================================================================
// Shared delete button
// ===========================================================================

function DeleteButton({ onDelete }: { onDelete: () => void }) {
  return (
    <button
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onDelete();
      }}
      className="absolute -right-3 -top-3 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] text-white shadow hover:bg-red-500"
      title="Delete element (Del)"
    >
      ×
    </button>
  );
}
