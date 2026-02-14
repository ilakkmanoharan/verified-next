"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  updateDesignThinkingTask,
  createDesignThinkingTask,
} from "@/lib/firebase/firestore-design-thinking";
import {
  PHASE_INFO,
  PHASE_IDS,
  emptyPhaseMap,
} from "@/types/design-thinking";
import type {
  DesignThinkingTask,
  PhaseId,
  PhaseMap,
  PhaseState,
} from "@/types/design-thinking";
import { useAuth } from "@/contexts/AuthContext";
import { WorkspaceTopBar } from "./WorkspaceTopBar";
import { WorkspaceSidebar } from "./WorkspaceSidebar";
import { PhaseCanvas } from "./PhaseCanvas";

// ---------------------------------------------------------------------------
// Save-status type
// ---------------------------------------------------------------------------

type SaveStatus = "saved" | "saving" | "unsaved" | "error";

// ---------------------------------------------------------------------------
// Phase normalization helper
//
// Ensures every one of the five phase keys exists and has an elements array.
// Handles Firestore data that may have missing keys or malformed values
// (e.g. a task created before this code ran, or a partially-synced document).
// ---------------------------------------------------------------------------

function normalizePhaseState(raw: unknown): PhaseState {
  if (raw && typeof raw === "object") {
    const r = raw as Partial<PhaseState>;
    return { elements: Array.isArray(r.elements) ? r.elements : [] };
  }
  return { elements: [] };
}

function normalizePhasesFromFirestore(raw: unknown): PhaseMap {
  const empty = emptyPhaseMap();
  if (!raw || typeof raw !== "object") return empty;
  const r = raw as Record<string, unknown>;
  return {
    empathize: normalizePhaseState(r.empathize),
    define: normalizePhaseState(r.define),
    ideate: normalizePhaseState(r.ideate),
    prototype: normalizePhaseState(r.prototype),
    test: normalizePhaseState(r.test),
  };
}

// ---------------------------------------------------------------------------
// Main workspace component
// ---------------------------------------------------------------------------

interface Props {
  initialTask: DesignThinkingTask;
}

export function DesignThinkingWorkspace({ initialTask }: Props) {
  const router = useRouter();
  const { user } = useAuth();

  const [title, setTitle] = useState(initialTask.title);
  // Normalize on load so every phase always has an elements array, even when
  // the Firestore document was created before this schema was finalized.
  const [phases, setPhases] = useState<PhaseMap>(() =>
    normalizePhasesFromFirestore(initialTask.phases)
  );
  const [activePhase, setActivePhase] = useState<PhaseId>(PHASE_IDS[0]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeSidebarTab, setActiveSidebarTab] = useState<
    "elements" | "text" | "uploads" | "tools"
  >("elements");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  // Timestamp of the last successful write to Firestore (shown in the top bar).
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  // Phase tab element count visibility — persisted in localStorage (spec §2.3).
  const [showPhaseElementCount, setShowPhaseElementCount] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      const v = localStorage.getItem("design-thinking-show-phase-element-count");
      return v !== "false";
    } catch {
      return true;
    }
  });

  function togglePhaseElementCountVisibility() {
    setShowPhaseElementCount((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("design-thinking-show-phase-element-count", String(next));
      } catch {}
      return next;
    });
  }

  // Undo/redo stacks per phase
  const undoStack = useRef<Record<string, PhaseMap[]>>({});
  const redoStack = useRef<Record<string, PhaseMap[]>>({});

  const taskId = initialTask.id!;

  // ---------------------------------------------------------------------------
  // Browser tab title — kept in sync with the editable task title
  // ---------------------------------------------------------------------------

  useEffect(() => {
    const prev = document.title;
    document.title = title
      ? `${title} — Design Thinking`
      : "Design Thinking";
    return () => { document.title = prev; };
  }, [title]);

  // ---------------------------------------------------------------------------
  // Latest-value refs — used by the debounced auto-save timer so it always
  // writes the most recent title and phases even when the closure is stale.
  // ---------------------------------------------------------------------------

  const latestTitle = useRef(title);
  const latestPhases = useRef(phases);
  useEffect(() => { latestTitle.current = title; }, [title]);
  useEffect(() => { latestPhases.current = phases; }, [phases]);

  // ---------------------------------------------------------------------------
  // Debounced auto-save (2 s after last canvas change)
  // ---------------------------------------------------------------------------

  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cancel any pending timer when the component unmounts.
  useEffect(() => {
    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, []);

  // ---------------------------------------------------------------------------
  // beforeunload — warn the user if they try to close/navigate away while
  // there are unsaved changes. Uses a ref to avoid re-registering the listener
  // on every saveStatus change.
  // ---------------------------------------------------------------------------

  const saveStatusRef = useRef(saveStatus);
  useEffect(() => { saveStatusRef.current = saveStatus; }, [saveStatus]);

  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (saveStatusRef.current === "unsaved") {
        e.preventDefault();
        // Some browsers require returnValue to trigger the native dialog.
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []); // registers once; reads live status via ref

  // ---------------------------------------------------------------------------
  // Explicit save (top-bar button / on-blur title)
  // Must be declared before the Ctrl+S useEffect that lists it as a dependency.
  // ---------------------------------------------------------------------------

  const save = useCallback(
    async (titleOverride?: string, phasesOverride?: PhaseMap) => {
      // Cancel any pending debounced save since we're saving right now.
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
      setSaveStatus("saving");
      try {
        await updateDesignThinkingTask(taskId, {
          title: titleOverride ?? latestTitle.current,
          phases: phasesOverride ?? latestPhases.current,
        });
        setSaveStatus("saved");
        setLastSavedAt(new Date());
      } catch {
        setSaveStatus("error");
      }
    },
    [taskId]
  );

  // ---------------------------------------------------------------------------
  // Debounced auto-save (2 s after last canvas change)
  // ---------------------------------------------------------------------------

  const triggerAutoSave = useCallback(() => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    setSaveStatus("unsaved");
    autoSaveTimer.current = setTimeout(async () => {
      setSaveStatus("saving");
      try {
        await updateDesignThinkingTask(taskId, {
          title: latestTitle.current,
          phases: latestPhases.current,
        });
        setSaveStatus("saved");
        setLastSavedAt(new Date());
      } catch {
        setSaveStatus("error");
      }
    }, 2000);
  }, [taskId]);

  // ---------------------------------------------------------------------------
  // Ctrl/Cmd+S keyboard shortcut — explicit save from anywhere in the page
  // ---------------------------------------------------------------------------

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        save();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [save]);

  // ---------------------------------------------------------------------------
  // [ key — toggle sidebar (skip when typing in an input / contentEditable)
  // ---------------------------------------------------------------------------

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== "[") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) return;
      e.preventDefault();
      setSidebarOpen((o) => !o);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // ---------------------------------------------------------------------------
  // Title change
  // ---------------------------------------------------------------------------

  const handleTitleChange = useCallback((newTitle: string) => {
    setTitle(newTitle);
    setSaveStatus("unsaved");
  }, []);

  const handleTitleBlur = useCallback(() => {
    save();
  }, [save]);

  // ---------------------------------------------------------------------------
  // New task — create a fresh task in Firestore then navigate to it.
  // If there are unsaved changes, ask the user to confirm before leaving.
  // ---------------------------------------------------------------------------

  const handleNew = useCallback(async () => {
    if (!user) return;

    if (saveStatusRef.current === "unsaved") {
      const ok = window.confirm(
        "You have unsaved changes. Create a new workspace anyway?"
      );
      if (!ok) return;
    }

    try {
      const newId = await createDesignThinkingTask({
        userId: user.uid,
        title: "Untitled design",
        type: "design_thinking",
        phases: emptyPhaseMap(),
      });
      router.push(`/design-thinking/${newId}`);
    } catch {
      router.push("/design-thinking");
    }
  }, [user, router]);

  // ---------------------------------------------------------------------------
  // Phase canvas state changes
  // ---------------------------------------------------------------------------

  const handlePhasesChange = useCallback(
    (newPhases: PhaseMap) => {
      // Push current state to undo stack before applying the change.
      undoStack.current[activePhase] = [
        ...(undoStack.current[activePhase] ?? []),
        phases,
      ].slice(-50);
      redoStack.current[activePhase] = [];

      setPhases(newPhases);
      triggerAutoSave();
    },
    [activePhase, phases, triggerAutoSave]
  );

  // ---------------------------------------------------------------------------
  // Phase switch — flush any unsaved changes before switching
  // ---------------------------------------------------------------------------

  const handlePhaseSwitch = useCallback(
    async (newPhase: PhaseId) => {
      if (newPhase === activePhase) return;

      // If there are unsaved changes, save synchronously before switching so
      // the user never loses work when rapidly switching between tabs.
      if (saveStatus === "unsaved") {
        if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
        setSaveStatus("saving");
        try {
          await updateDesignThinkingTask(taskId, {
            title: latestTitle.current,
            phases: latestPhases.current,
          });
          setSaveStatus("saved");
        } catch {
          setSaveStatus("error");
          // Still switch phases even on error so the user isn't blocked.
        }
      }

      setActivePhase(newPhase);
    },
    [activePhase, saveStatus, taskId]
  );

  // ---------------------------------------------------------------------------
  // Undo / Redo
  // ---------------------------------------------------------------------------

  const handleUndo = useCallback(() => {
    const stack = undoStack.current[activePhase] ?? [];
    if (stack.length === 0) return;
    const prev = stack[stack.length - 1];
    undoStack.current[activePhase] = stack.slice(0, -1);
    redoStack.current[activePhase] = [
      phases,
      ...(redoStack.current[activePhase] ?? []),
    ].slice(0, 50);
    setPhases(prev);
    triggerAutoSave();
  }, [activePhase, phases, triggerAutoSave]);

  const handleRedo = useCallback(() => {
    const stack = redoStack.current[activePhase] ?? [];
    if (stack.length === 0) return;
    const next = stack[0];
    redoStack.current[activePhase] = stack.slice(1);
    undoStack.current[activePhase] = [
      ...(undoStack.current[activePhase] ?? []),
      phases,
    ].slice(0, 50);
    setPhases(next);
    triggerAutoSave();
  }, [activePhase, phases, triggerAutoSave]);

  // ---------------------------------------------------------------------------
  // Undo / Redo keyboard shortcuts
  // Ctrl+Z = undo, Ctrl+Y or Ctrl+Shift+Z = redo.
  // Skipped when focus is inside a text input or contentEditable so native
  // browser undo still works for those fields.
  // Uses always-fresh refs so the listener only registers once.
  // ---------------------------------------------------------------------------

  const handleUndoRef = useRef(handleUndo);
  const handleRedoRef = useRef(handleRedo);
  useEffect(() => { handleUndoRef.current = handleUndo; }, [handleUndo]);
  useEffect(() => { handleRedoRef.current = handleRedo; }, [handleRedo]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey)) return;
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) return;
      if (e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndoRef.current();
      } else if (e.key === "y" || (e.key === "z" && e.shiftKey)) {
        e.preventDefault();
        handleRedoRef.current();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []); // registers once; reads latest handlers via refs

  const canUndo = (undoStack.current[activePhase]?.length ?? 0) > 0;
  const canRedo = (redoStack.current[activePhase]?.length ?? 0) > 0;

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-zinc-950 text-white">
      {/* Top bar */}
      <WorkspaceTopBar
        title={title}
        saveStatus={saveStatus}
        lastSavedAt={lastSavedAt}
        canUndo={canUndo}
        canRedo={canRedo}
        onTitleChange={handleTitleChange}
        onTitleBlur={handleTitleBlur}
        onSave={() => save()}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onNew={handleNew}
      />

      {/* Body: sidebar + main */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left sidebar */}
        <WorkspaceSidebar
          open={sidebarOpen}
          activeTab={activeSidebarTab}
          onToggle={() => setSidebarOpen((o) => !o)}
          onTabChange={setActiveSidebarTab}
          taskId={taskId}
          activePhase={activePhase}
          phases={phases}
          onPhasesChange={handlePhasesChange}
        />

        {/* Main area: phase tabs + canvas */}
        <main className="flex flex-1 flex-col overflow-hidden">
          {/* Phase tabs — numbered step strip + optional element count + visibility toggle */}
          <div className="flex shrink-0 items-stretch border-b border-zinc-800 bg-zinc-900/60">
            {PHASE_INFO.map((phase, idx) => {
              const isActive = activePhase === phase.id;
              const elementCount = phases[phase.id]?.elements.length ?? 0;
              return (
                <button
                  key={phase.id}
                  onClick={() => handlePhaseSwitch(phase.id)}
                  className={[
                    "group flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors",
                    isActive
                      ? "border-b-2 border-blue-500 text-white"
                      : "text-zinc-400 hover:text-zinc-200",
                  ].join(" ")}
                  aria-current={isActive ? "page" : undefined}
                >
                  <span
                    className={[
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      isActive
                        ? "bg-blue-600 text-white"
                        : "bg-zinc-700 text-zinc-400 group-hover:bg-zinc-600",
                    ].join(" ")}
                  >
                    {idx + 1}
                  </span>
                  <span className="min-w-0 truncate">{phase.label}</span>
                  {showPhaseElementCount && elementCount > 0 && (
                    <span
                      className="shrink-0 rounded bg-zinc-700/80 px-1.5 py-0.5 text-[10px] text-zinc-400"
                      title={`${elementCount} element${elementCount === 1 ? "" : "s"} on this phase`}
                    >
                      {elementCount} item{elementCount === 1 ? "" : "s"}
                    </span>
                  )}
                </button>
              );
            })}
            <div className="ml-auto flex items-center border-l border-zinc-800 pl-2">
              <button
                type="button"
                onClick={togglePhaseElementCountVisibility}
                title={showPhaseElementCount ? "Hide item counts on phase tabs" : "Show item counts on phase tabs"}
                aria-label={showPhaseElementCount ? "Hide item counts" : "Show item counts"}
                aria-pressed={showPhaseElementCount}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200 aria-pressed:bg-zinc-700 aria-pressed:text-zinc-200"
              >
                {/* Badge/count icon — toggles visibility of "X items" on phase tabs */}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <circle cx="12" cy="12" r="8" />
                  <path d="M9 12h6M12 9v6" />
                </svg>
              </button>
            </div>
          </div>

          {/* Phase info panel — key resets expanded state on every tab switch */}
          <PhaseInfoBanner key={activePhase} phaseId={activePhase} />

          {/* Canvas — receives only the active phase's state */}
          <PhaseCanvas
            phaseId={activePhase}
            phaseState={phases[activePhase]}
            phases={phases}
            onPhasesChange={handlePhasesChange}
            onSave={() => save()}
          />
        </main>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Phase info panel
//
// Displays the exact spec copy (heading, bullet list, goal) for the active
// phase. Defaults to expanded. Use `key={phaseId}` in the parent to reset
// the expanded state each time the user switches phases.
// ---------------------------------------------------------------------------

function PhaseInfoBanner({ phaseId }: { phaseId: PhaseId }) {
  // Default open so the spec copy is immediately visible on every phase switch.
  const [expanded, setExpanded] = useState(true);

  const info = PHASE_INFO.find((p) => p.id === phaseId)!;
  const phaseIndex = PHASE_IDS.indexOf(phaseId) + 1;

  return (
    <div className="shrink-0 border-b border-zinc-800 bg-zinc-900/40">
      {/* Heading row — click to collapse/expand */}
      <button
        onClick={() => setExpanded((e) => !e)}
        className="flex w-full items-center justify-between px-6 py-3 text-left"
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
            {phaseIndex}
          </span>
          <span className="font-semibold text-white">{info.label}</span>
          <span className="hidden text-xs text-zinc-500 sm:inline">
            Phase {phaseIndex} of {PHASE_IDS.length}
          </span>
        </div>
        <span className="text-xs text-zinc-500" aria-hidden>
          {expanded ? "▲ collapse" : "▼ expand"}
        </span>
      </button>

      {/* Body — bullet list + goal */}
      {expanded && (
        <div className="ml-9 px-6 pb-4 pt-0">
          <ul className="space-y-1.5" role="list">
            {info.description.map((line, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-zinc-400">
                <span
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-500"
                  aria-hidden
                />
                <span>{line}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm">
            <span className="font-semibold text-white">Goal:</span>{" "}
            <span className="text-zinc-300">{info.goal}</span>
          </p>
        </div>
      )}
    </div>
  );
}
