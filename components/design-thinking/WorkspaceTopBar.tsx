"use client";

import { useState, useRef } from "react";
import Link from "next/link";

type SaveStatus = "saved" | "saving" | "unsaved" | "error";

interface Props {
  title: string;
  saveStatus: SaveStatus;
  canUndo: boolean;
  canRedo: boolean;
  onTitleChange: (title: string) => void;
  onTitleBlur: () => void;
  onSave: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onNew: () => void;
}

const SAVE_STATUS_LABEL: Record<SaveStatus, string> = {
  saved: "Saved",
  saving: "Saving…",
  unsaved: "Unsaved",
  error: "Save failed",
};

const SAVE_STATUS_COLOR: Record<SaveStatus, string> = {
  saved: "text-green-400",
  saving: "text-zinc-400",
  unsaved: "text-yellow-400",
  error: "text-red-400",
};

export function WorkspaceTopBar({
  title,
  saveStatus,
  canUndo,
  canRedo,
  onTitleChange,
  onTitleBlur,
  onSave,
  onUndo,
  onRedo,
  onNew,
}: Props) {
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const fileMenuRef = useRef<HTMLDivElement>(null);

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-zinc-800 bg-zinc-900 px-3">
      {/* Back link */}
      <Link
        href="/design-thinking"
        className="shrink-0 rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
        title="Back to Design Thinking"
      >
        ←
      </Link>

      {/* File menu */}
      <div className="relative" ref={fileMenuRef}>
        <button
          onClick={() => setFileMenuOpen((o) => !o)}
          className="rounded px-2 py-1 text-sm text-zinc-300 hover:bg-zinc-800"
        >
          File ▾
        </button>
        {fileMenuOpen && (
          <div
            className="absolute left-0 top-full z-50 mt-1 w-44 rounded-lg border border-zinc-700 bg-zinc-900 py-1 shadow-xl"
            onMouseLeave={() => setFileMenuOpen(false)}
          >
            <button
              onClick={() => {
                setFileMenuOpen(false);
                onNew();
              }}
              className="block w-full px-4 py-2 text-left text-sm text-zinc-300 hover:bg-zinc-800"
            >
              New workspace
            </button>
            <button
              onClick={() => {
                setFileMenuOpen(false);
                onSave();
              }}
              className="block w-full px-4 py-2 text-left text-sm text-zinc-300 hover:bg-zinc-800"
            >
              Save
            </button>
          </div>
        )}
      </div>

      {/* Undo / Redo */}
      <div className="flex items-center gap-1">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo"
          className="rounded p-1.5 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
        >
          ↩
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo"
          className="rounded p-1.5 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
        >
          ↪
        </button>
      </div>

      {/* Title — editable, centered */}
      <div className="flex flex-1 justify-center">
        <input
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          onBlur={onTitleBlur}
          className="w-56 rounded bg-transparent px-2 py-0.5 text-center text-sm font-medium text-white placeholder-zinc-500 outline-none ring-0 hover:bg-zinc-800 focus:bg-zinc-800 focus:ring-1 focus:ring-zinc-600"
          placeholder="Untitled design"
          spellCheck={false}
        />
      </div>

      {/* Save status + manual save */}
      <div className="flex shrink-0 items-center gap-3">
        <span className={`text-xs ${SAVE_STATUS_COLOR[saveStatus]}`}>
          {SAVE_STATUS_LABEL[saveStatus]}
        </span>
        <button
          onClick={onSave}
          disabled={saveStatus === "saving"}
          className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Save
        </button>
      </div>
    </header>
  );
}
