"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import type { GraphBlock as GraphBlockType, GraphSegment } from "@/types/framework-lesson";

interface Props {
  block: GraphBlockType;
  onChange: (segments: GraphSegment[], width: number, height: number) => void;
  onDelete: () => void;
}

const GRID_CELL = 20;
const DEFAULT_W = 600;
const DEFAULT_H = 400;

export function BlockGraph({ block, onChange, onDelete }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const width = block.width || DEFAULT_W;
  const height = block.height || DEFAULT_H;

  const toCanvas = useCallback(
    (clientX: number, clientY: number) => {
      const el = canvasRef.current;
      if (!el) return { x: 0, y: 0 };
      const rect = el.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * width;
      const y = ((clientY - rect.top) / rect.height) * height;
      return { x, y };
    },
    [width, height]
  );

  const toStored = useCallback(
    (x: number, y: number) => ({
      x: Math.round((x / width) * 1000) / 1000,
      y: Math.round((y / height) * 1000) / 1000,
    }),
    [width, height]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      const el = canvasRef.current;
      if (!el) return;
      const { x, y } = toCanvas(e.clientX, e.clientY);
      if (drawStart !== null) {
        const seg: GraphSegment = {
          x1: toStored(drawStart.x, drawStart.y).x,
          y1: toStored(drawStart.x, drawStart.y).y,
          x2: toStored(x, y).x,
          y2: toStored(x, y).y,
        };
        onChange([...block.segments, seg], width, height);
        setDrawStart(null);
        setPointer(null);
      } else {
        setDrawStart({ x, y });
        setPointer({ x, y });
      }
    },
    [block.segments, drawStart, onChange, toCanvas, toStored, width, height]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (drawStart === null) return;
      const { x, y } = toCanvas(e.clientX, e.clientY);
      setPointer({ x, y });
    },
    [drawStart, toCanvas]
  );

  const handlePointerUp = useCallback(() => {
    setDrawStart(null);
    setPointer(null);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = "#18181b";
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "#27272a";
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += GRID_CELL) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += GRID_CELL) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    ctx.strokeStyle = "#e4e4e7";
    ctx.lineWidth = 2;
    block.segments.forEach((seg) => {
      const x1 = seg.x1 * width;
      const y1 = seg.y1 * height;
      const x2 = seg.x2 * width;
      const y2 = seg.y2 * height;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });

    if (drawStart && pointer) {
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "#a1a1aa";
      ctx.beginPath();
      ctx.moveTo(drawStart.x, drawStart.y);
      ctx.lineTo(pointer.x, pointer.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, [width, height, block.segments, drawStart, pointer]);

  return (
    <div className="group relative rounded-lg border border-zinc-700 bg-zinc-900/50 p-3">
      <p className="mb-2 text-xs text-zinc-500">
        Click to start a line, click again to end. Straight segments only.
      </p>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="cursor-crosshair rounded border border-zinc-700"
        style={{ width, height, touchAction: "none" }}
      />
      {block.segments.length > 0 && (
        <button
          type="button"
          onClick={() => onChange([], width, height)}
          className="mt-2 text-xs text-zinc-500 hover:text-amber-400"
        >
          Clear lines
        </button>
      )}
      <button
        type="button"
        onClick={onDelete}
        className="absolute right-2 top-2 rounded p-1 text-zinc-500 opacity-0 hover:bg-zinc-800 hover:text-red-400 group-hover:opacity-100"
        aria-label="Delete block"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  );
}
