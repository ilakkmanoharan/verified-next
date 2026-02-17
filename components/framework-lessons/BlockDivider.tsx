"use client";

import type { DividerBlock } from "@/types/framework-lesson";

interface Props {
  block: DividerBlock;
  onDelete: () => void;
}

export function BlockDivider({ onDelete }: Props) {
  return (
    <div className="group relative py-2">
      <hr className="border-zinc-700" />
      <button
        type="button"
        onClick={onDelete}
        className="absolute right-0 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-500 opacity-0 hover:bg-zinc-800 hover:text-red-400 group-hover:opacity-100"
        aria-label="Delete divider"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  );
}
