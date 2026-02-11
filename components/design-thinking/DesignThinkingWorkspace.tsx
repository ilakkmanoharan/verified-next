"use client";

import { useState, useCallback, useRef } from "react";
import Link from "next/link";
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
          {/* Phase tabs */}
          <div className="flex shrink-0 border-b border-zinc-800 bg-zinc-900/60">
            {PHASE_INFO.map((phase) => (
              <button
                key={phase.id}
                onClick={() => setActivePhase(phase.id)}
                className={[
                  "px-5 py-3 text-sm font-medium transition-colors",
                  activePhase === phase.id
                    ? "border-b-2 border-blue-500 text-white"
                    : "text-zinc-400 hover:text-zinc-200",
                ].join(" ")}
              >
                {phase.label}
              </button>
            ))}
          </div>

          {/* Phase info header */}
          <PhaseInfoBanner phaseId={activePhase} />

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
// Phase info banner (shows phase description and goal)
// ---------------------------------------------------------------------------

function PhaseInfoBanner({ phaseId }: { phaseId: PhaseId }) {
  const [expanded, setExpanded] = useState(false);
  const info = PHASE_INFO.find((p) => p.id === phaseId)!;

  return (
    <div className="shrink-0 border-b border-zinc-800 bg-zinc-900/30 px-6 py-3">
      <button
        onClick={() => setExpanded((e) => !e)}
        className="flex items-center gap-2 text-left"
      >
        <span className="font-semibold text-white">{info.label}</span>
        <span className="text-xs text-zinc-500">{expanded ? "▲" : "▼"}</span>
      </button>
      {expanded && (
        <div className="mt-2 space-y-1 text-sm text-zinc-400">
          {info.description.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
          <p className="mt-2 text-zinc-300">
            <span className="font-medium text-white">Goal:</span> {info.goal}
          </p>
        </div>
      )}
    </div>
  );
}
