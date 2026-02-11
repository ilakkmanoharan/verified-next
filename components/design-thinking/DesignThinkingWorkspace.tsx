"use client";

import { useState, useCallback, useRef } from "react";
import { updateDesignThinkingTask } from "@/lib/firebase/firestore-design-thinking";
import {
  PHASE_INFO,
  PHASE_IDS,
  emptyPhaseMap,
} from "@/types/design-thinking";
import type { DesignThinkingTask, PhaseId, PhaseMap } from "@/types/design-thinking";
import { WorkspaceTopBar } from "./WorkspaceTopBar";
import { WorkspaceSidebar } from "./WorkspaceSidebar";
import { PhaseCanvas } from "./PhaseCanvas";

// ---------------------------------------------------------------------------
// Save-status type
// ---------------------------------------------------------------------------

type SaveStatus = "saved" | "saving" | "unsaved" | "error";

// ---------------------------------------------------------------------------
// Main workspace component
// ---------------------------------------------------------------------------

interface Props {
  initialTask: DesignThinkingTask;
}

export function DesignThinkingWorkspace({ initialTask }: Props) {
  const [title, setTitle] = useState(initialTask.title);
  const [phases, setPhases] = useState<PhaseMap>(
    initialTask.phases ?? emptyPhaseMap()
  );
  const [activePhase, setActivePhase] = useState<PhaseId>(PHASE_IDS[0]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeSidebarTab, setActiveSidebarTab] = useState<
    "elements" | "text" | "uploads" | "tools"
  >("elements");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");

  // Undo/redo stacks per phase
  const undoStack = useRef<Record<string, PhaseMap[]>>({});
  const redoStack = useRef<Record<string, PhaseMap[]>>({});

  const taskId = initialTask.id!;

  // ---------------------------------------------------------------------------
  // Save
  // ---------------------------------------------------------------------------

  const save = useCallback(
    async (titleOverride?: string, phasesOverride?: PhaseMap) => {
      setSaveStatus("saving");
      try {
        await updateDesignThinkingTask(taskId, {
          title: titleOverride ?? title,
          phases: phasesOverride ?? phases,
        });
        setSaveStatus("saved");
      } catch {
        setSaveStatus("error");
      }
    },
    [taskId, title, phases]
  );

  // ---------------------------------------------------------------------------
  // Title change
  // ---------------------------------------------------------------------------

  const handleTitleChange = useCallback(
    (newTitle: string) => {
      setTitle(newTitle);
      setSaveStatus("unsaved");
    },
    []
  );

  const handleTitleBlur = useCallback(() => {
    save(title, phases);
  }, [save, title, phases]);

  // ---------------------------------------------------------------------------
  // Phase canvas state changes (for future phases)
  // ---------------------------------------------------------------------------

  const handlePhasesChange = useCallback(
    (newPhases: PhaseMap) => {
      // Push to undo stack
      undoStack.current[activePhase] = [
        ...(undoStack.current[activePhase] ?? []),
        phases,
      ].slice(-50); // keep last 50 states
      redoStack.current[activePhase] = [];
      setPhases(newPhases);
      setSaveStatus("unsaved");
    },
    [activePhase, phases]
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
    setSaveStatus("unsaved");
  }, [activePhase, phases]);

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
    setSaveStatus("unsaved");
  }, [activePhase, phases]);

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
        canUndo={canUndo}
        canRedo={canRedo}
        onTitleChange={handleTitleChange}
        onTitleBlur={handleTitleBlur}
        onSave={() => save()}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onNew={() => {
          window.location.href = "/design-thinking";
        }}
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
          {/* Phase tabs — numbered step strip */}
          <div className="flex shrink-0 items-stretch border-b border-zinc-800 bg-zinc-900/60">
            {PHASE_INFO.map((phase, idx) => {
              const isActive = activePhase === phase.id;
              return (
                <button
                  key={phase.id}
                  onClick={() => setActivePhase(phase.id)}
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
                      "flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold",
                      isActive
                        ? "bg-blue-600 text-white"
                        : "bg-zinc-700 text-zinc-400 group-hover:bg-zinc-600",
                    ].join(" ")}
                  >
                    {idx + 1}
                  </span>
                  {phase.label}
                </button>
              );
            })}
          </div>

          {/* Phase info panel — resets to expanded on every tab switch via key */}
          <PhaseInfoBanner key={activePhase} phaseId={activePhase} />

          {/* Canvas area */}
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
        <div className="px-6 pb-4 pt-0 ml-9">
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
