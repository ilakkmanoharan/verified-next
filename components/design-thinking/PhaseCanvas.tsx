"use client";

import { useRef, useState, useCallback, useEffect, useLayoutEffect } from "react";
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
// Resize math — given which handle (0–7, clockwise from top-left) was dragged
// and the mouse displacement (dx, dy), compute the new x/y/width/height.
// ---------------------------------------------------------------------------

const MIN_W = 20;
const MIN_H = 4;

function computeResize(
  handleIndex: number,
  dx: number,
  dy: number,
  startX: number,
  startY: number,
  startW: number,
  startH: number,
): { x: number; y: number; width: number; height: number } {
  let x = startX, y = startY, w = startW, h = startH;

  switch (handleIndex) {
    case 0: // top-left: x+y anchor, resizes w+h
      w = Math.max(startW - dx, MIN_W);
      h = Math.max(startH - dy, MIN_H);
      x = startX + startW - w;
      y = startY + startH - h;
      break;
    case 1: // top-mid: y anchor only
      h = Math.max(startH - dy, MIN_H);
      y = startY + startH - h;
      break;
    case 2: // top-right: y anchor, x grows right
      w = Math.max(startW + dx, MIN_W);
      h = Math.max(startH - dy, MIN_H);
      y = startY + startH - h;
      break;
    case 3: // mid-right: only width
      w = Math.max(startW + dx, MIN_W);
      break;
    case 4: // bottom-right: width + height
      w = Math.max(startW + dx, MIN_W);
      h = Math.max(startH + dy, MIN_H);
      break;
    case 5: // bottom-mid: only height
      h = Math.max(startH + dy, MIN_H);
      break;
    case 6: // bottom-left: x anchor, height grows down
      w = Math.max(startW - dx, MIN_W);
      h = Math.max(startH + dy, MIN_H);
      x = startX + startW - w;
      break;
    case 7: // mid-left: only x+width
      w = Math.max(startW - dx, MIN_W);
      x = startX + startW - w;
      break;
  }

  return { x, y, width: w, height: h };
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

  // Derive the selected element if it is a text element — drives the format bar.
  const selectedTextElement = selectedId
    ? (elements.find((el) => el.id === selectedId && el.type === "text") as TextElement | undefined)
    : undefined;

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
  // Keyboard copy / cut / paste
  // Ctrl/Cmd+C = copy  Ctrl/Cmd+X = cut  Ctrl/Cmd+V = paste
  // Skipped when focus is inside a text input or contentEditable.
  // Registers once; reads the latest values via always-fresh refs above.
  // Repeated Ctrl+V staggers each paste by +20/+20 px (clipboard is updated
  // to point at the newly-pasted element so the next paste offsets from it).
  // ---------------------------------------------------------------------------

  useEffect(() => {
    function handleCCVKeyDown(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key !== "c" && e.key !== "x" && e.key !== "v") return;
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) return;

      if (e.key === "c" || e.key === "x") {
        const selId = selectedIdRef.current;
        if (!selId) return;
        const el = elementsRef.current.find((el) => el.id === selId);
        if (!el) return;
        e.preventDefault();
        clipboard.current = [el];
        if (e.key === "x") {
          deleteElementRef.current(selId);
        }
      } else {
        // Paste
        if (clipboard.current.length === 0) return;
        e.preventDefault();
        const newElements: CanvasElement[] = clipboard.current.map((el) => ({
          ...el,
          id: crypto.randomUUID(),
          x: el.x + 20,
          y: el.y + 20,
        }));
        const pid = phaseIdRef.current;
        const ps = phasesRef.current;
        onPhasesChangeRef.current({
          ...ps,
          [pid]: {
            ...ps[pid],
            elements: [...ps[pid].elements, ...newElements],
          },
        });
        // Select the pasted element and update clipboard so next paste staggers.
        setSelectedId(newElements[newElements.length - 1].id);
        clipboard.current = newElements;
      }
    }
    window.addEventListener("keydown", handleCCVKeyDown);
    return () => window.removeEventListener("keydown", handleCCVKeyDown);
  }, []); // registers once; reads latest values via refs

  // ---------------------------------------------------------------------------
  // Drag and resize — attached to window so movement/release outside the
  // canvas bounds works correctly.
  // ---------------------------------------------------------------------------

  const dragging = useRef<{
    id: string;
    startMouseX: number;
    startMouseY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const resizing = useRef<{
    id: string;
    handleIndex: number;
    startMouseX: number;
    startMouseY: number;
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
  } | null>(null);

  // Always-fresh refs so the window listeners never close over stale callbacks.
  const updateElementRef = useRef(updateElement);
  const onSaveRef = useRef(onSave);
  useEffect(() => { updateElementRef.current = updateElement; }, [updateElement]);
  useEffect(() => { onSaveRef.current = onSave; }, [onSave]);

  // ---------------------------------------------------------------------------
  // In-memory clipboard — persists for the lifetime of the component.
  // Using a ref avoids re-renders on copy/cut; the paste handler reads it fresh.
  // ---------------------------------------------------------------------------
  const clipboard = useRef<CanvasElement[]>([]);

  // Always-fresh refs for the cut/copy/paste keyboard handler (registers once).
  const phasesRef = useRef(phases);
  const phaseIdRef = useRef(phaseId);
  const selectedIdRef = useRef(selectedId);
  const elementsRef = useRef(elements);
  const deleteElementRef = useRef(deleteElement);
  const onPhasesChangeRef = useRef(onPhasesChange);
  useEffect(() => { phasesRef.current = phases; }, [phases]);
  useEffect(() => { phaseIdRef.current = phaseId; }, [phaseId]);
  useEffect(() => { selectedIdRef.current = selectedId; }, [selectedId]);
  useEffect(() => { elementsRef.current = elements; }, [elements]);
  useEffect(() => { deleteElementRef.current = deleteElement; }, [deleteElement]);
  useEffect(() => { onPhasesChangeRef.current = onPhasesChange; }, [onPhasesChange]);

  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      if (dragging.current) {
        const dx = e.clientX - dragging.current.startMouseX;
        const dy = e.clientY - dragging.current.startMouseY;
        updateElementRef.current(dragging.current.id, {
          x: dragging.current.startX + dx,
          y: dragging.current.startY + dy,
        } as Partial<CanvasElement>);
      } else if (resizing.current) {
        const r = resizing.current;
        const dx = e.clientX - r.startMouseX;
        const dy = e.clientY - r.startMouseY;
        const patch = computeResize(
          r.handleIndex, dx, dy,
          r.startX, r.startY, r.startWidth, r.startHeight,
        );
        updateElementRef.current(r.id, patch as Partial<CanvasElement>);
      }
    }
    function handleMouseUp() {
      if (dragging.current || resizing.current) {
        dragging.current = null;
        resizing.current = null;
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

  const handleResizeMouseDown = useCallback(
    (e: React.MouseEvent, el: CanvasElement, handleIndex: number) => {
      // stopPropagation in the handle div prevents drag from also starting.
      resizing.current = {
        id: el.id,
        handleIndex,
        startMouseX: e.clientX,
        startMouseY: e.clientY,
        startX: el.x,
        startY: el.y,
        startWidth: el.width,
        startHeight: el.height,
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
      {/* Text format bar — sticky at the top; visible only when a text element is selected */}
      {selectedTextElement && (
        <TextFormatBar
          element={selectedTextElement}
          onUpdate={(patch) =>
            updateElement(selectedTextElement.id, patch as Partial<CanvasElement>)
          }
        />
      )}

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
                onHandleMouseDown={(e, idx) => handleResizeMouseDown(e, el, idx)}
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
                onHandleMouseDown={(e, idx) => handleResizeMouseDown(e, el, idx)}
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
              onHandleMouseDown={(e, idx) => handleResizeMouseDown(e, el, idx)}
            />
          );
        })}
      </div>

      {/* Selection hint */}
      {selectedId && (
        <p className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-lg bg-zinc-800/90 px-3 py-1.5 text-xs text-zinc-400">
          Drag to move · Handles to resize · Del to remove · ⌘C copy · ⌘X cut · ⌘V paste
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
  onHandleMouseDown: (e: React.MouseEvent, handleIndex: number) => void;
}

function ShapeElementView({ element, selected, onMouseDown, onDelete, onHandleMouseDown }: ShapeViewProps) {
  const { x, y, width, height, shapeKind, fill, stroke, strokeWidth, strokeDasharray } = element;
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
          strokeDasharray={strokeDasharray}
        />
      </svg>

      {selected && (
        <SelectionOverlay
          width={width}
          height={height}
          onDelete={onDelete}
          onHandleMouseDown={onHandleMouseDown}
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
  strokeDasharray?: string;
}

function ShapePath({ kind, width, height, fill, stroke, strokeWidth, strokeDasharray }: ShapePathProps) {
  const sw = strokeWidth;
  const half = sw / 2;
  const w = Math.max(width - sw, 1);
  const h = Math.max(height - sw, 1);
  const cx = width / 2;
  const cy = height / 2;

  const lineProps = (dash?: string) => ({
    x1: half,
    y1: cy,
    x2: Math.max(width - half, 1),
    y2: cy,
    stroke: fill,
    strokeWidth: Math.max(height, 2),
    strokeLinecap: "round" as const,
    ...(dash && { strokeDasharray: dash }),
  });

  switch (kind) {
    case "rectangle":
    case "square":
      return (
        <rect
          x={half}
          y={half}
          width={w}
          height={h}
          rx={3}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );

    case "circle":
    case "oval":
      return (
        <ellipse
          cx={cx}
          cy={cy}
          rx={Math.max((width - sw) / 2, 1)}
          ry={Math.max((height - sw) / 2, 1)}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );

    case "line":
      return <line {...lineProps()} />;
    case "line-dashed":
      return <line {...lineProps(strokeDasharray ?? "5,5")} />;
    case "line-dotted":
      return <line {...lineProps(strokeDasharray ?? "2,4")} />;

    case "arrow-right":
      return (
        <g>
          <line {...lineProps()} />
          <path d={`M ${width - half - 12} ${cy - 8} L ${width - half} ${cy} L ${width - half - 12} ${cy + 8} z`} fill={fill} />
        </g>
      );
    case "arrow-left":
      return (
        <g>
          <line {...lineProps()} />
          <path d={`M ${half + 12} ${cy - 8} L ${half} ${cy} L ${half + 12} ${cy + 8} z`} fill={fill} />
        </g>
      );
    case "arrow-both":
      return (
        <g>
          <line {...lineProps()} />
          <path d={`M ${width - half - 12} ${cy - 8} L ${width - half} ${cy} L ${width - half - 12} ${cy + 8} z`} fill={fill} />
          <path d={`M ${half + 12} ${cy - 8} L ${half} ${cy} L ${half + 12} ${cy + 8} z`} fill={fill} />
        </g>
      );

    case "triangle":
      return (
        <polygon
          points={`${cx},${half} ${width - half},${height - half} ${half},${height - half}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case "triangle-down":
      return (
        <polygon
          points={`${cx},${height - half} ${width - half},${half} ${half},${half}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );

    case "pentagon":
      return (
        <polygon
          points={`${cx},${half} ${width - half},${half + h * 0.3} ${width - half * 1.2},${height - half} ${half * 1.2},${height - half} ${half},${half + h * 0.3}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case "hexagon":
      return (
        <polygon
          points={`${half + w * 0.25},${half} ${half + w * 0.75},${half} ${width - half},${cy} ${half + w * 0.75},${height - half} ${half + w * 0.25},${height - half} ${half},${cy}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case "heptagon":
      return (
        <polygon
          points={`${cx},${half} ${width - half * 1.1},${half + h * 0.2} ${width - half},${cy} ${width - half * 1.1},${height - half - h * 0.2} ${cx},${height - half} ${half * 1.1},${height - half - h * 0.2} ${half},${cy} ${half * 1.1},${half + h * 0.2}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case "octagon":
      return (
        <polygon
          points={`${half + w * 0.3},${half} ${half + w * 0.7},${half} ${width - half},${half + h * 0.3} ${width - half},${height - half - h * 0.3} ${half + w * 0.7},${height - half} ${half + w * 0.3},${height - half} ${half},${half + h * 0.3}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );

    case "star-4":
      return (
        <polygon
          points={`${cx},${half} ${cx + w * 0.2},${cy} ${width - half},${cy} ${cx + w * 0.2},${cy} ${cx},${height - half} ${cx - w * 0.2},${cy} ${half},${cy} ${cx - w * 0.2},${cy}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case "star-5": {
      const r = Math.min(w, h) / 2;
      const points: string[] = [];
      for (let i = 0; i < 10; i++) {
        const rad = (i * Math.PI) / 5 - Math.PI / 2;
        const r2 = i % 2 === 0 ? r : r * 0.4;
        points.push(`${cx + r2 * Math.cos(rad)},${cy + r2 * Math.sin(rad)}`);
      }
      return <polygon points={points.join(" ")} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }
    case "star-6": {
      const r = Math.min(w, h) / 2;
      const points: string[] = [];
      for (let i = 0; i < 12; i++) {
        const rad = (i * Math.PI) / 6 - Math.PI / 2;
        const r2 = i % 2 === 0 ? r : r * 0.45;
        points.push(`${cx + r2 * Math.cos(rad)},${cy + r2 * Math.sin(rad)}`);
      }
      return <polygon points={points.join(" ")} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }
    case "star-8": {
      const r = Math.min(w, h) / 2;
      const points: string[] = [];
      for (let i = 0; i < 16; i++) {
        const rad = (i * Math.PI) / 8 - Math.PI / 2;
        const r2 = i % 2 === 0 ? r : r * 0.45;
        points.push(`${cx + r2 * Math.cos(rad)},${cy + r2 * Math.sin(rad)}`);
      }
      return <polygon points={points.join(" ")} fill={fill} stroke={stroke} strokeWidth={sw} />;
    }

    case "arrow-block-right":
      return (
        <path
          d={`M ${half} ${half} L ${width - half - h * 0.6} ${half} L ${width - half} ${cy} L ${width - half - h * 0.6} ${height - half} L ${half} ${height - half} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case "arrow-block-left":
      return (
        <path
          d={`M ${width - half} ${half} L ${half + h * 0.6} ${half} L ${half} ${cy} L ${half + h * 0.6} ${height - half} L ${width - half} ${height - half} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case "arrow-block-up":
      return (
        <path
          d={`M ${cx} ${half} L ${width - half - w * 0.25} ${half + h * 0.4} L ${width - half - w * 0.15} ${height - half} L ${half + w * 0.15} ${height - half} L ${half + w * 0.25} ${half + h * 0.4} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case "arrow-block-down":
      return (
        <path
          d={`M ${half + w * 0.15} ${half} L ${half + w * 0.25} ${height - half - h * 0.4} L ${cx} ${height - half} L ${width - half - w * 0.25} ${height - half - h * 0.4} L ${width - half - w * 0.15} ${half} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case "arrow-block-double":
      return (
        <path
          d={`M ${half + h} ${half} L ${width - half - h} ${half} L ${width - half - h} ${cy - h * 0.3} L ${width - half} ${cy} L ${width - half - h} ${cy + h * 0.3} L ${width - half - h} ${height - half} L ${half + h} ${height - half} L ${half + h} ${cy + h * 0.3} L ${half} ${cy} L ${half + h} ${cy - h * 0.3} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );

    case "flowchart-hexagon-h":
      return (
        <path
          d={`M ${half + w * 0.2} ${half} L ${half + w * 0.8} ${half} L ${width - half} ${cy} L ${half + w * 0.8} ${height - half} L ${half + w * 0.2} ${height - half} L ${half} ${cy} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case "flowchart-oval":
      return (
        <rect x={half} y={half} width={w} height={h} rx={h / 2} fill={fill} stroke={stroke} strokeWidth={sw} />
      );
    case "flowchart-rect":
      return (
        <rect x={half} y={half} width={w} height={h} rx={3} fill={fill} stroke={stroke} strokeWidth={sw} />
      );
    case "flowchart-diamond":
      return (
        <path
          d={`M ${cx} ${half} L ${width - half} ${cy} L ${cx} ${height - half} L ${half} ${cy} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case "flowchart-parallelogram":
      return (
        <path
          d={`M ${half + w * 0.2} ${half} L ${width - half - w * 0.2} ${half} L ${width - half} ${height - half} L ${half + w * 0.2} ${height - half} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );

    case "speech-rect":
      return (
        <path
          d={`M ${half} ${half} L ${width - half} ${half} L ${width - half} ${height - half - h * 0.2} L ${half + w * 0.2} ${height - half - h * 0.2} L ${half + w * 0.15} ${height - half} L ${half} ${height - half - h * 0.15} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case "speech-oval":
      return (
        <path
          d={`M ${cx} ${half} Q ${width - half} ${half} ${width - half} ${cy} Q ${width - half} ${height - half} ${cx} ${height - half} Q ${half} ${height - half} ${half} ${cy} Q ${half} ${half} ${cx} ${half} L ${half + w * 0.15} ${height - half - h * 0.1} L ${half + w * 0.1} ${height - half} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case "speech-cloud":
      return (
        <path
          d={`M ${half + w * 0.15} ${cy} Q ${half} ${half} ${half + w * 0.3} ${half} Q ${half + w * 0.5} ${half} ${cx} ${half + h * 0.1} Q ${width - half - w * 0.2} ${half} ${width - half} ${half + h * 0.2} Q ${width - half} ${cy} ${width - half - w * 0.1} ${height - half} Q ${cx} ${height - half} ${half + w * 0.25} ${height - half} Q ${half} ${height - half - h * 0.2} ${half} ${cy} Q ${half} ${cy - h * 0.1} ${half + w * 0.15} ${cy} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case "thought-circle":
      return (
        <g>
          <circle cx={cx} cy={cy} r={Math.min(w, h) / 2 - half} fill={fill} stroke={stroke} strokeWidth={sw} />
          <circle cx={cx - w * 0.25} cy={cy + h * 0.35} r={Math.min(w, h) * 0.2} fill={fill} stroke={stroke} strokeWidth={sw} />
          <circle cx={cx - w * 0.45} cy={cy + h * 0.55} r={Math.min(w, h) * 0.12} fill={fill} stroke={stroke} strokeWidth={sw} />
        </g>
      );

    case "cloud-1":
    case "cloud-2":
    case "cloud-3":
    case "cloud-4":
    case "cloud-5":
      return (
        <path
          d={`M ${cx + w * 0.35} ${cy} 
            C ${cx + w * 0.5} ${half} ${width - half - w * 0.15} ${half} ${width - half} ${cy + h * 0.1}
            C ${width - half} ${height - half - h * 0.2} ${width - half - w * 0.3} ${height - half} ${cx} ${height - half}
            C ${half + w * 0.2} ${height - half} ${half} ${height - half - h * 0.25} ${half} ${cy}
            C ${half} ${half + h * 0.1} ${half + w * 0.2} ${half} ${cx + w * 0.35} ${cy} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );

    case "heart": {
      const hw = w / 2;
      const hh = h / 2;
      return (
        <path
          d={`M ${cx} ${cy - hh * 0.3} 
            C ${cx} ${half} ${half} ${half + hh * 0.2} ${half} ${cy}
            C ${half} ${height - half - hh * 0.2} ${cx} ${height - half} ${cx} ${height - half}
            C ${cx} ${height - half} ${width - half} ${height - half - hh * 0.2} ${width - half} ${cy}
            C ${width - half} ${half + hh * 0.2} ${cx} ${half} ${cx} ${cy - hh * 0.3} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    }
    case "banner-ribbon":
      return (
        <path
          d={`M ${half} ${half} L ${width - half} ${half} L ${width - half} ${height - half - h * 0.3} L ${cx} ${height - half} L ${half} ${height - half - h * 0.3} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case "teardrop":
      return (
        <path
          d={`M ${cx} ${half} C ${width - half} ${half + h * 0.3} ${width - half} ${height - half} ${cx} ${height - half} C ${half} ${height - half} ${half} ${half + h * 0.3} ${cx} ${half} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );

    case "gear-1":
    case "gear-2":
    case "gear-3": {
      const r = Math.min(w, h) / 2 - sw;
      const teeth = kind === "gear-1" ? 8 : kind === "gear-2" ? 12 : 10;
      const innerR = r * 0.6;
      const points: string[] = [];
      for (let i = 0; i < teeth * 2; i++) {
        const rad = (i * Math.PI) / teeth - Math.PI / 2;
        const rr = i % 2 === 0 ? r : innerR;
        points.push(`${cx + rr * Math.cos(rad)},${cy + rr * Math.sin(rad)}`);
      }
      return (
        <g>
          <polygon points={points.join(" ")} fill={fill} stroke={stroke} strokeWidth={sw} />
          <circle cx={cx} cy={cy} r={innerR * 0.4} fill={stroke} stroke={stroke} strokeWidth={sw} />
        </g>
      );
    }

    default:
      return (
        <rect x={half} y={half} width={w} height={h} rx={3} fill={fill} stroke={stroke} strokeWidth={sw} />
      );
  }
}

// ===========================================================================
// Shared selection overlay — dashed border + 8 interactive resize handles
// + delete button. Used by all three element types.
// ===========================================================================

const HANDLE_SIZE = 8;
const HANDLE_HALF = HANDLE_SIZE / 2;

// Handle positions: corners + midpoints (clockwise from top-left)
function handlePositions(w: number, h: number) {
  return [
    { x: 0,     y: 0     }, // 0: top-left
    { x: w / 2, y: 0     }, // 1: top-mid
    { x: w,     y: 0     }, // 2: top-right
    { x: w,     y: h / 2 }, // 3: mid-right
    { x: w,     y: h     }, // 4: bottom-right
    { x: w / 2, y: h     }, // 5: bottom-mid
    { x: 0,     y: h     }, // 6: bottom-left
    { x: 0,     y: h / 2 }, // 7: mid-left
  ];
}

// Directional resize cursors, matching the handle order above.
const RESIZE_CURSORS = [
  "nw-resize", "n-resize", "ne-resize", "e-resize",
  "se-resize", "s-resize", "sw-resize", "w-resize",
] as const;

interface SelectionOverlayProps {
  width: number;
  height: number;
  onDelete: () => void;
  onHandleMouseDown: (e: React.MouseEvent, handleIndex: number) => void;
}

function SelectionOverlay({ width, height, onDelete, onHandleMouseDown }: SelectionOverlayProps) {
  return (
    <>
      {/* Dashed bounding-box outline (pointer-events:none so it doesn't block drag) */}
      <div
        style={{
          position: "absolute",
          inset: -2,
          border: "1.5px dashed #3b82f6",
          borderRadius: 3,
          pointerEvents: "none",
        }}
      />

      {/* Interactive resize handles */}
      {handlePositions(width, height).map(({ x, y }, i) => (
        <div
          key={i}
          onMouseDown={(e) => {
            e.stopPropagation(); // prevent drag from starting on the element
            onHandleMouseDown(e, i);
          }}
          style={{
            position: "absolute",
            left: x - HANDLE_HALF,
            top: y - HANDLE_HALF,
            width: HANDLE_SIZE,
            height: HANDLE_SIZE,
            background: "white",
            border: "1.5px solid #3b82f6",
            borderRadius: 2,
            cursor: RESIZE_CURSORS[i],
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
  onHandleMouseDown: (e: React.MouseEvent, handleIndex: number) => void;
  onChange: (text: string) => void;
}

function TextElementView({ element, selected, onMouseDown, onDelete, onHandleMouseDown, onChange }: TextViewProps) {
  const { x, y, width, height, text, fontFamily, fontSize, color, fontWeight } = element;

  // Ref-based contentEditable sync.
  // We never render children inside the editable div — content is managed
  // entirely via DOM ref so React doesn't clobber user edits.
  // useLayoutEffect ensures the text is in the DOM before the browser paints,
  // preventing an empty-flash on mount and on external changes (undo/redo).
  const editRef = useRef<HTMLDivElement>(null);

  // Initial mount — set content once.
  useLayoutEffect(() => {
    if (editRef.current) editRef.current.innerText = text;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync when text prop changes from outside (undo, redo, paste from elsewhere).
  // During normal typing onChange keeps text === innerText, so this is a no-op.
  useLayoutEffect(() => {
    const el = editRef.current;
    if (el && el.innerText !== text) el.innerText = text;
  }, [text]);

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width,
        minHeight: height,
        cursor: "move",
        outline: selected ? "none" : "1px dashed #3f3f46",
        outlineOffset: 2,
        userSelect: "none",
      }}
      onMouseDown={onMouseDown}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        ref={editRef}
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
      />
      {selected && (
        <SelectionOverlay
          width={width}
          height={height}
          onDelete={onDelete}
          onHandleMouseDown={onHandleMouseDown}
        />
      )}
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
  onHandleMouseDown: (e: React.MouseEvent, handleIndex: number) => void;
}

function ImageElementView({ element, selected, onMouseDown, onDelete, onHandleMouseDown }: ImageViewProps) {
  const { x, y, width, height, imageUrl } = element;
  const [loadState, setLoadState] = useState<"loading" | "loaded" | "error">("loading");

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
      {/* Loading skeleton */}
      {loadState === "loading" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(90deg, #27272a 25%, #3f3f46 50%, #27272a 75%)",
            backgroundSize: "200% 100%",
            animation: "shimmer 1.4s infinite",
            borderRadius: 4,
          }}
        />
      )}

      {/* Error placeholder */}
      {loadState === "error" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "#27272a",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            borderRadius: 4,
            border: "1px solid #52525b",
          }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#71717a" strokeWidth="1.5">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M3 9l4-4 4 4 4-4 4 4" />
            <line x1="12" y1="13" x2="12" y2="17" />
            <line x1="12" y1="9" x2="12.01" y2="9" />
          </svg>
          <span style={{ fontSize: 11, color: "#71717a" }}>Image unavailable</span>
        </div>
      )}

      {/* Inner wrapper clips image to element bounds without blocking handles */}
      <div style={{ width: "100%", height: "100%", overflow: "hidden" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt=""
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            pointerEvents: "none",
            opacity: loadState === "loaded" ? 1 : 0,
            transition: "opacity 0.2s ease",
          }}
          draggable={false}
          onLoad={() => setLoadState("loaded")}
          onError={() => setLoadState("error")}
        />
      </div>
      {selected && (
        <SelectionOverlay
          width={width}
          height={height}
          onDelete={onDelete}
          onHandleMouseDown={onHandleMouseDown}
        />
      )}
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

// ===========================================================================
// Text format bar — sticky toolbar shown while a TextElement is selected
// ===========================================================================

const FONT_OPTIONS = [
  { value: "sans-serif",        label: "Sans-serif" },
  { value: "serif",             label: "Serif"      },
  { value: "monospace",         label: "Mono"       },
  { value: "Georgia, serif",    label: "Georgia"    },
  { value: "Arial, sans-serif", label: "Arial"      },
];

// Preset swatches: white/gray/black + common accent colours
const TEXT_COLOR_PRESETS = [
  "#ffffff", "#d4d4d8", "#000000",
  "#ef4444", "#f97316", "#eab308",
  "#22c55e", "#3b82f6", "#a855f7",
];

interface TextFormatBarProps {
  element: TextElement;
  onUpdate: (patch: Partial<TextElement>) => void;
}

function TextFormatBar({ element, onUpdate }: TextFormatBarProps) {
  const fontSize   = element.fontSize   ?? 16;
  const fontFamily = element.fontFamily ?? "sans-serif";
  const color      = element.color      ?? "#ffffff";
  const isBold     = element.fontWeight === "bold";

  // Prevent clicks inside the bar from bubbling up to the canvas deselect handler.
  function stop(e: React.SyntheticEvent) { e.stopPropagation(); }

  return (
    <div
      className="sticky top-0 z-20 flex shrink-0 flex-wrap items-center gap-3 border-b border-zinc-800 bg-zinc-900/95 px-4 py-1.5 backdrop-blur-sm"
      onClick={stop}
    >
      {/* Font family */}
      <select
        value={fontFamily}
        onChange={(e) => onUpdate({ fontFamily: e.target.value })}
        onMouseDown={stop}
        className="rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-200 focus:outline-none"
        aria-label="Font family"
      >
        {FONT_OPTIONS.map((f) => (
          <option key={f.value} value={f.value}>{f.label}</option>
        ))}
      </select>

      {/* Font size: − input + */}
      <div className="flex items-center">
        <button
          onMouseDown={stop}
          onClick={() => onUpdate({ fontSize: Math.max(fontSize - 2, 8) })}
          className="flex h-6 w-6 items-center justify-center rounded-l border border-zinc-700 bg-zinc-800 text-sm text-zinc-300 hover:bg-zinc-700"
          aria-label="Decrease font size"
        >
          −
        </button>
        <input
          type="number"
          min={8}
          max={120}
          value={fontSize}
          onChange={(e) => {
            const v = Math.max(8, Math.min(120, Number(e.target.value)));
            if (!isNaN(v)) onUpdate({ fontSize: v });
          }}
          onMouseDown={stop}
          className="h-6 w-10 border-y border-zinc-700 bg-zinc-800 text-center text-xs text-zinc-200 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          aria-label="Font size"
        />
        <button
          onMouseDown={stop}
          onClick={() => onUpdate({ fontSize: Math.min(fontSize + 2, 120) })}
          className="flex h-6 w-6 items-center justify-center rounded-r border border-zinc-700 bg-zinc-800 text-sm text-zinc-300 hover:bg-zinc-700"
          aria-label="Increase font size"
        >
          +
        </button>
      </div>

      {/* Bold toggle */}
      <button
        onMouseDown={stop}
        onClick={() => onUpdate({ fontWeight: isBold ? "normal" : "bold" })}
        aria-label="Bold"
        aria-pressed={isBold}
        className={[
          "flex h-6 w-6 items-center justify-center rounded border text-xs font-bold",
          isBold
            ? "border-blue-500 bg-blue-500/20 text-blue-300"
            : "border-zinc-700 bg-zinc-800 text-zinc-300 hover:bg-zinc-700",
        ].join(" ")}
      >
        B
      </button>

      {/* Divider */}
      <div className="h-5 w-px bg-zinc-700" aria-hidden />

      {/* Color swatches + custom picker */}
      <div className="flex items-center gap-1" role="group" aria-label="Text color">
        {TEXT_COLOR_PRESETS.map((c) => (
          <button
            key={c}
            onMouseDown={stop}
            onClick={() => onUpdate({ color: c })}
            title={c}
            aria-label={`Color ${c}`}
            aria-pressed={color === c}
            className={[
              "h-4 w-4 rounded-full border-2 transition-transform hover:scale-110",
              color === c ? "scale-110 border-white" : "border-transparent",
            ].join(" ")}
            style={{ backgroundColor: c }}
          />
        ))}

        {/* Custom colour via native <input type="color"> */}
        <label
          title="Custom color"
          className="relative flex h-4 w-4 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-zinc-500 hover:border-zinc-300"
        >
          <input
            type="color"
            value={color}
            onChange={(e) => onUpdate({ color: e.target.value })}
            onMouseDown={stop}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            aria-label="Custom text color"
          />
          <span className="pointer-events-none text-[8px] text-zinc-400">+</span>
        </label>
      </div>
    </div>
  );
}
