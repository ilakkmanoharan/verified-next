"use client";

import { useRef, useState, useCallback } from "react";
import type {
  PhaseId,
  PhaseMap,
  PhaseState,
  CanvasElement,
  ShapeElement,
  TextElement,
  ImageElement,
} from "@/types/design-thinking";

interface Props {
  phaseId: PhaseId;
  phaseState: PhaseState;
  phases: PhaseMap;
  onPhasesChange: (phases: PhaseMap) => void;
  onSave: () => void;
}

// ---------------------------------------------------------------------------
// Canvas: renders elements as positioned absolute divs over a scrollable area.
// Full drag/resize/edit wired in Phases 9-11.
// ---------------------------------------------------------------------------

export function PhaseCanvas({
  phaseId,
  phaseState,
  phases,
  onPhasesChange,
  onSave,
}: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const elements = phaseState?.elements ?? [];

  const updateElement = useCallback(
    (id: string, patch: Partial<CanvasElement>) => {
      const updated: PhaseMap = {
        ...phases,
        [phaseId]: {
          ...phases[phaseId],
          elements: phases[phaseId].elements.map((el) =>
            el.id === id ? ({ ...el, ...patch } as CanvasElement) : el
          ),
        },
      };
      onPhasesChange(updated);
    },
    [phases, phaseId, onPhasesChange]
  );

  const deleteElement = useCallback(
    (id: string) => {
      const updated: PhaseMap = {
        ...phases,
        [phaseId]: {
          ...phases[phaseId],
          elements: phases[phaseId].elements.filter((el) => el.id !== id),
        },
      };
      onPhasesChange(updated);
      setSelectedId(null);
    },
    [phases, phaseId, onPhasesChange]
  );

  // Drag logic
  const dragging = useRef<{
    id: string;
    startMouseX: number;
    startMouseY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const handleMouseDown = useCallback(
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

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!dragging.current) return;
      const dx = e.clientX - dragging.current.startMouseX;
      const dy = e.clientY - dragging.current.startMouseY;
      updateElement(dragging.current.id, {
        x: dragging.current.startX + dx,
        y: dragging.current.startY + dy,
      } as Partial<CanvasElement>);
    },
    [updateElement]
  );

  const handleMouseUp = useCallback(() => {
    if (dragging.current) {
      dragging.current = null;
      onSave();
    }
  }, [onSave]);

  return (
    <div
      className="relative flex-1 overflow-auto bg-zinc-950"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onClick={() => setSelectedId(null)}
    >
      {/* Canvas surface */}
      <div
        ref={canvasRef}
        className="relative mx-auto my-8 min-h-[600px] min-w-[900px] rounded-lg border border-zinc-800 bg-white/5"
        style={{ width: 1200, height: 800 }}
      >
        {elements.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="select-none text-sm text-zinc-600">
              Use the sidebar to add shapes, text, or images to this phase's canvas.
            </p>
          </div>
        )}

        {elements.map((el) =>
          el.type === "shape" ? (
            <ShapeElementView
              key={el.id}
              element={el}
              selected={selectedId === el.id}
              onMouseDown={(e) => handleMouseDown(e, el)}
              onDelete={() => deleteElement(el.id)}
            />
          ) : el.type === "text" ? (
            <TextElementView
              key={el.id}
              element={el}
              selected={selectedId === el.id}
              onMouseDown={(e) => handleMouseDown(e, el)}
              onDelete={() => deleteElement(el.id)}
              onChange={(text) => updateElement(el.id, { text } as Partial<CanvasElement>)}
            />
          ) : (
            <ImageElementView
              key={el.id}
              element={el as ImageElement}
              selected={selectedId === el.id}
              onMouseDown={(e) => handleMouseDown(e, el)}
              onDelete={() => deleteElement(el.id)}
            />
          )
        )}
      </div>

      {/* Delete hint when something is selected */}
      {selectedId && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-lg bg-zinc-800/90 px-3 py-1.5 text-xs text-zinc-300">
          Press{" "}
          <kbd
            className="pointer-events-auto cursor-pointer rounded border border-zinc-600 px-1 py-0.5 font-mono"
            onKeyDown={(e) => {
              if (e.key === "Delete" || e.key === "Backspace") deleteElement(selectedId);
            }}
            tabIndex={0}
          >
            Del
          </kbd>{" "}
          to remove · click canvas to deselect
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shape element view
// ---------------------------------------------------------------------------

interface ShapeViewProps {
  element: ShapeElement;
  selected: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onDelete: () => void;
}

function ShapeElementView({ element, selected, onMouseDown, onDelete }: ShapeViewProps) {
  const { x, y, width, height, shapeKind, fill, stroke, strokeWidth } = element;

  const shapeStyle: React.CSSProperties = {
    position: "absolute",
    left: x,
    top: y,
    width,
    height,
    cursor: "move",
    boxSizing: "border-box",
    outline: selected ? "2px solid #3b82f6" : "none",
    outlineOffset: 2,
  };

  const innerStyle: React.CSSProperties = {
    width: "100%",
    height: "100%",
    backgroundColor: shapeKind === "line" ? undefined : fill ?? "#3b82f6",
    border: shapeKind === "line" ? undefined : `${strokeWidth ?? 2}px solid ${stroke ?? "#1d4ed8"}`,
    borderRadius: shapeKind === "circle" ? "50%" : undefined,
    background: shapeKind === "line" ? (fill ?? "#3b82f6") : undefined,
  };

  return (
    <div style={shapeStyle} onMouseDown={onMouseDown} onClick={(e) => e.stopPropagation()}>
      <div style={innerStyle} />
      {selected && (
        <DeleteButton onDelete={onDelete} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Text element view
// ---------------------------------------------------------------------------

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
        outline: selected ? "2px solid #3b82f6" : "1px dashed #52525b",
        outlineOffset: 2,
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
        }}
      >
        {text}
      </div>
      {selected && <DeleteButton onDelete={onDelete} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Image element view
// ---------------------------------------------------------------------------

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
        outline: selected ? "2px solid #3b82f6" : "none",
        outlineOffset: 2,
        overflow: "hidden",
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

// ---------------------------------------------------------------------------
// Delete button (shown when element is selected)
// ---------------------------------------------------------------------------

function DeleteButton({ onDelete }: { onDelete: () => void }) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onDelete();
      }}
      className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] text-white hover:bg-red-500"
      title="Delete element"
    >
      ×
    </button>
  );
}
