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

const DEFAULT_TITLE = "Untitled design";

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

  // ---------------------------------------------------------------------------
  // Editable title — keyboard and focus handling
  //
  // editStartValue: snapshot of the title the moment the user focuses the
  //   input; used to restore the previous value if they press Escape.
  // escapePressed: flag that tells handleTitleBlur to skip saving when the
  //   blur was triggered by an Escape keypress.
  // ---------------------------------------------------------------------------

  const editStartValue = useRef(title);
  const escapePressed = useRef(false);
  const titleInputRef = useRef<HTMLInputElement>(null);

  function handleTitleFocus(e: React.FocusEvent<HTMLInputElement>) {
    // Capture the current value so Escape can revert back to it.
    editStartValue.current = title;
    // Select all text so the user can immediately type a replacement title.
    e.currentTarget.select();
  }

  function handleTitleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      // Commit: blur the field (handleTitleBlur will save).
      e.preventDefault();
      e.currentTarget.blur();
    } else if (e.key === "Escape") {
      // Revert: restore the pre-edit value and blur without saving.
      e.preventDefault();
      escapePressed.current = true;
      onTitleChange(editStartValue.current);
      e.currentTarget.blur();
    }
  }

  function handleTitleBlur() {
    if (escapePressed.current) {
      // Escape was pressed — revert already applied; do not save.
      escapePressed.current = false;
      return;
    }

    // Guard against empty title: fall back to default.
    if (!title.trim()) {
      onTitleChange(DEFAULT_TITLE);
    }

    // Propagate to parent (triggers Firestore save in DesignThinkingWorkspace).
    onTitleBlur();
  }

  // Input width adapts to content length (using HTML size attribute).
  // Minimum 14 chars wide; grows as the title grows.
  const inputSize = Math.max((title || DEFAULT_TITLE).length + 2, 14);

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
          title="Undo (Ctrl+Z)"
          className="rounded p-1.5 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          ↩
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          className="rounded p-1.5 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          ↪
        </button>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Task title — editable inline field, centered in the top bar        */}
      {/* ------------------------------------------------------------------ */}
      <div className="flex flex-1 justify-center">
        <div className="group relative flex items-center">
          <input
            ref={titleInputRef}
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            onFocus={handleTitleFocus}
            onBlur={handleTitleBlur}
            onKeyDown={handleTitleKeyDown}
            size={inputSize}
            className="rounded bg-transparent px-2 py-0.5 text-center text-sm font-medium text-white placeholder-zinc-500 outline-none transition-colors hover:bg-zinc-800 focus:bg-zinc-800 focus:ring-1 focus:ring-zinc-600"
            placeholder={DEFAULT_TITLE}
            spellCheck={false}
            aria-label="Task title — press Enter to confirm, Escape to cancel"
          />
          {/*
            Pencil affordance — visible on hover, hidden while focused.
            Signals to the user that the field is editable without cluttering
            the UI during active editing.
          */}
          <span
            className="pointer-events-none absolute -right-5 select-none text-xs text-zinc-600 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-0"
            aria-hidden
          >
            ✏
          </span>
        </div>
      </div>

      {/* Save status + manual Save button */}
      <div className="flex shrink-0 items-center gap-3">
        <span className={`text-xs ${SAVE_STATUS_COLOR[saveStatus]}`} aria-live="polite">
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
