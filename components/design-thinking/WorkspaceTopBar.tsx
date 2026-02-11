"use client";

import { useState, useRef } from "react";
import Link from "next/link";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SaveStatus = "saved" | "saving" | "unsaved" | "error";

interface Props {
  title: string;
  saveStatus: SaveStatus;
  /** Timestamp of the last successful Firestore write; null until first save. */
  lastSavedAt?: Date | null;
  canUndo: boolean;
  canRedo: boolean;
  onTitleChange: (title: string) => void;
  onTitleBlur: () => void;
  onSave: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onNew: () => void;
}

const DEFAULT_TITLE = "Untitled design";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Format a "last saved" timestamp as a human-readable relative string.
 * Returns null when the date is not yet available.
 */
function formatLastSaved(date: Date | null | undefined): string | null {
  if (!date) return null;
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  // Older than an hour — show clock time
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// ---------------------------------------------------------------------------
// Status icon components (inline SVG, no external deps)
// ---------------------------------------------------------------------------

function IconCloud({ className }: { className?: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 20 20"
      fill="currentColor"
      className={className}
      aria-hidden
    >
      <path d="M16.35 8.05A5.5 5.5 0 0 0 5.2 9.1 3.5 3.5 0 0 0 6.5 16h10a3 3 0 0 0 3-3 3 3 0 0 0-3.15-2.95z" />
    </svg>
  );
}

function IconCloudCheck({ className }: { className?: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 20 20"
      fill="currentColor"
      className={className}
      aria-hidden
    >
      <path d="M16.35 8.05A5.5 5.5 0 0 0 5.2 9.1 3.5 3.5 0 0 0 6.5 16h10a3 3 0 0 0 3-3 3 3 0 0 0-3.15-2.95z" />
      {/* Check mark overlay */}
      <path
        d="M8.5 12.5l1.5 1.5 3-3"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

function IconDot({ className }: { className?: string }) {
  return (
    <span
      className={`inline-block h-2 w-2 rounded-full ${className ?? ""}`}
      aria-hidden
    />
  );
}

function IconWarning({ className }: { className?: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 20 20"
      fill="currentColor"
      className={className}
      aria-hidden
    >
      <path
        fillRule="evenodd"
        d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 6a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 6zm0 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"
      />
    </svg>
  );
}

// Spinner uses a CSS animation; keyframes are inline so no extra CSS file needed.
function IconSpinner({ className }: { className?: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 20 20"
      fill="none"
      className={`animate-spin ${className ?? ""}`}
      aria-hidden
    >
      <circle
        cx="10"
        cy="10"
        r="8"
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray="30 20"
      />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Save status indicator
// ---------------------------------------------------------------------------

interface StatusProps {
  status: SaveStatus;
  lastSavedAt?: Date | null;
}

function SaveStatusIndicator({ status, lastSavedAt }: StatusProps) {
  const label = formatLastSaved(lastSavedAt);

  switch (status) {
    case "saved":
      return (
        <span className="flex items-center gap-1.5 text-xs text-green-400" aria-live="polite">
          <IconCloudCheck />
          {label ? `Saved ${label}` : "Saved"}
        </span>
      );
    case "saving":
      return (
        <span className="flex items-center gap-1.5 text-xs text-zinc-400" aria-live="polite">
          <IconSpinner />
          Saving…
        </span>
      );
    case "unsaved":
      return (
        <span className="flex items-center gap-1.5 text-xs text-yellow-400" aria-live="polite">
          <IconDot className="bg-yellow-400" />
          Unsaved
        </span>
      );
    case "error":
      return (
        <span className="flex items-center gap-1.5 text-xs text-red-400" aria-live="assertive">
          <IconWarning />
          Save failed
        </span>
      );
  }
}

// ---------------------------------------------------------------------------
// WorkspaceTopBar
// ---------------------------------------------------------------------------

export function WorkspaceTopBar({
  title,
  saveStatus,
  lastSavedAt,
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
  // Title keyboard + focus handling
  // ---------------------------------------------------------------------------

  const editStartValue = useRef(title);
  const escapePressed = useRef(false);
  const titleInputRef = useRef<HTMLInputElement>(null);

  function handleTitleFocus(e: React.FocusEvent<HTMLInputElement>) {
    editStartValue.current = title;
    e.currentTarget.select();
  }

  function handleTitleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      e.currentTarget.blur();
    } else if (e.key === "Escape") {
      e.preventDefault();
      escapePressed.current = true;
      onTitleChange(editStartValue.current);
      e.currentTarget.blur();
    }
  }

  function handleTitleBlur() {
    if (escapePressed.current) {
      escapePressed.current = false;
      return;
    }
    if (!title.trim()) {
      onTitleChange(DEFAULT_TITLE);
    }
    onTitleBlur();
  }

  const inputSize = Math.max((title || DEFAULT_TITLE).length + 2, 14);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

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
              <kbd className="ml-2 text-xs text-zinc-500">⌘S</kbd>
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
          title="Redo (Ctrl+Y / Ctrl+Shift+Z)"
          className="rounded p-1.5 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          ↪
        </button>
      </div>

      {/* Task title — editable, centred */}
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
          <span
            className="pointer-events-none absolute -right-5 select-none text-xs text-zinc-600 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-0"
            aria-hidden
          >
            ✏
          </span>
        </div>
      </div>

      {/* Save status + Save button */}
      <div className="flex shrink-0 items-center gap-3">
        <SaveStatusIndicator status={saveStatus} lastSavedAt={lastSavedAt} />
        <button
          onClick={onSave}
          disabled={saveStatus === "saving"}
          title="Save (Ctrl+S)"
          className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Save
        </button>
      </div>
    </header>
  );
}
