"use client";

import type { MarkdownBlock } from "@/types/framework-lesson";

interface Props {
  block: MarkdownBlock;
  onChange: (content: string) => void;
  onDelete: () => void;
  /** Only show delete when there are other blocks (e.g. multiple markdown blocks). */
  showDelete?: boolean;
}

export function BlockMarkdown({ block, onChange, onDelete, showDelete }: Props) {
  return (
    <div className="group relative w-full">
      <textarea
        value={block.content}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Write your content here… You can use markdown (# headings, **bold**, lists) and formulas in [ ... ]. Paste formatted content and it will be kept as-is."
        className="min-h-[280px] w-full resize-y border-0 bg-transparent py-2 text-zinc-200 placeholder-zinc-600 focus:outline-none focus:ring-0"
        spellCheck
        style={{ minHeight: "12rem" }}
      />
      {showDelete && (
        <button
          type="button"
          onClick={onDelete}
          className="absolute right-0 top-2 rounded p-1 text-zinc-500 opacity-0 hover:bg-zinc-800 hover:text-red-400 group-hover:opacity-100"
          aria-label="Remove this section"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      )}
    </div>
  );
}
