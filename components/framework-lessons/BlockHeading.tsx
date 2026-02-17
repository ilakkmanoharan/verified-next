"use client";

import type { HeadingBlock } from "@/types/framework-lesson";

interface Props {
  block: HeadingBlock;
  onChange: (text: string, level: 1 | 2) => void;
  onDelete: () => void;
}

export function BlockHeading({ block, onChange, onDelete }: Props) {
  const Tag = block.level === 1 ? "h1" : "h2";
  return (
    <div className="group relative rounded-lg border border-transparent hover:border-zinc-700">
      <div className="flex items-center gap-2">
        <select
          value={block.level}
          onChange={(e) => onChange(block.text, Number(e.target.value) as 1 | 2)}
          className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-400"
        >
          <option value={1}>H1</option>
          <option value={2}>H2</option>
        </select>
        <input
          type="text"
          value={block.text}
          onChange={(e) => onChange(e.target.value, block.level)}
          placeholder={block.level === 1 ? "Heading 1" : "Heading 2"}
          className={`flex-1 border-0 bg-transparent py-1 text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-0 ${
            block.level === 1 ? "text-xl font-bold" : "text-lg font-semibold"
          }`}
        />
      </div>
      <button
        type="button"
        onClick={onDelete}
        className="absolute right-0 top-0 rounded p-1 text-zinc-500 opacity-0 hover:bg-zinc-800 hover:text-red-400 group-hover:opacity-100"
        aria-label="Delete block"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  );
}
