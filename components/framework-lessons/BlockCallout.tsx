"use client";

import type { CalloutBlock } from "@/types/framework-lesson";

interface Props {
  block: CalloutBlock;
  onChange: (content: string, variant: "text" | "formula") => void;
  onDelete: () => void;
}

export function BlockCallout({ block, onChange, onDelete }: Props) {
  return (
    <div className="group relative rounded-lg border-l-4 border-amber-500/60 bg-amber-950/20 p-4">
      <select
        value={block.variant}
        onChange={(e) => onChange(block.content, e.target.value as "text" | "formula")}
        className="mb-2 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-400"
      >
        <option value="text">Text</option>
        <option value="formula">Formula</option>
      </select>
      <textarea
        value={block.content}
        onChange={(e) => onChange(e.target.value, block.variant)}
        placeholder={block.variant === "formula" ? "LaTeX" : "Callout text…"}
        className="min-h-[60px] w-full resize-y rounded border-0 bg-transparent px-0 py-1 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:ring-0"
        rows={2}
      />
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
