"use client";

import { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import type { FormulaBlock } from "@/types/framework-lesson";

interface Props {
  block: FormulaBlock;
  onChange: (latex: string) => void;
  onDelete: () => void;
}

export function BlockFormula({ block, onChange, onDelete }: Props) {
  const html = useMemo(() => {
    if (!block.latex.trim()) return null;
    try {
      return katex.renderToString(block.latex, {
        displayMode: true,
        throwOnError: false,
        output: "html",
      });
    } catch {
      return null;
    }
  }, [block.latex]);

  return (
    <div className="group relative rounded-lg border border-zinc-700 bg-zinc-900/50 p-3">
      <textarea
        value={block.latex}
        onChange={(e) => onChange(e.target.value)}
        placeholder="LaTeX formula (e.g. T(t) = 10{,}000t)"
        className="mb-2 min-h-[60px] w-full resize-y rounded border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-sm text-zinc-300 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-amber-500/50"
        rows={2}
      />
      {html && (
        <div
          className="overflow-x-auto rounded border border-zinc-800 bg-zinc-950 px-4 py-3 text-center"
          dangerouslySetInnerHTML={{ __html: html }}
        />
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
