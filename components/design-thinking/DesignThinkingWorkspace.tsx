"use client";

import { useState } from "react";
import type { DesignThinkingTask, PhaseId } from "@/types/design-thinking";
import { PhaseContent } from "./PhaseContent";

interface DesignThinkingWorkspaceProps {
  task: DesignThinkingTask & { id: string };
  onTaskUpdate: (updates: Partial<DesignThinkingTask>) => void;
}

type SidebarTab = "elements" | "text" | "uploads" | "tools";

export function DesignThinkingWorkspace({ task, onTaskUpdate }: DesignThinkingWorkspaceProps) {
  const [currentPhase, setCurrentPhase] = useState<PhaseId>("empathize");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("elements");

  return (
    <div className="flex h-screen flex-col bg-zinc-950">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-4 py-3">
        <div className="flex items-center gap-4">
          {/* Task Title */}
          <input
            type="text"
            value={task.title}
            onChange={(e) => onTaskUpdate({ title: e.target.value })}
            className="border-none bg-transparent text-lg font-semibold text-white outline-none focus:ring-0"
            placeholder="Untitled Task"
          />
          <span className="text-sm text-zinc-500">Saved</span>
        </div>

        <div className="flex items-center gap-4">
          {/* File Menu */}
          <button className="text-sm text-zinc-400 hover:text-white">File</button>

          {/* Undo/Redo */}
          <div className="flex gap-2">
            <button
              className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              title="Undo"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
                />
              </svg>
            </button>
            <button
              className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              title="Redo"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 10h-10a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        {sidebarOpen && (
          <div className="flex w-64 flex-col border-r border-zinc-800 bg-zinc-900">
            {/* Sidebar Tabs */}
            <div className="flex border-b border-zinc-800">
              {(["elements", "text", "uploads", "tools"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setSidebarTab(tab)}
                  className={`flex-1 border-b-2 px-4 py-3 text-sm font-medium capitalize transition-colors ${
                    sidebarTab === tab
                      ? "border-blue-500 text-white"
                      : "border-transparent text-zinc-400 hover:text-white"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Sidebar Content */}
            <div className="flex-1 overflow-y-auto p-4">
              {sidebarTab === "elements" && (
                <div className="space-y-2">
                  <h3 className="mb-3 text-sm font-semibold text-white">Basic Shapes</h3>
                  <button className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-left text-sm text-zinc-300 hover:bg-zinc-700">
                    Rectangle
                  </button>
                  <button className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-left text-sm text-zinc-300 hover:bg-zinc-700">
                    Line
                  </button>
                  <button className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-left text-sm text-zinc-300 hover:bg-zinc-700">
                    Square
                  </button>
                  <button className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-left text-sm text-zinc-300 hover:bg-zinc-700">
                    Circle
                  </button>
                </div>
              )}

              {sidebarTab === "text" && (
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-white">Text</h3>
                  <button className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-left text-sm text-zinc-300 hover:bg-zinc-700">
                    Add Text Box
                  </button>
                  <div className="space-y-2">
                    <label className="block text-xs text-zinc-400">Font</label>
                    <select className="w-full rounded border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-300">
                      <option>Arial</option>
                      <option>Times New Roman</option>
                      <option>Courier New</option>
                    </select>
                  </div>
                </div>
              )}

              {sidebarTab === "uploads" && (
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-white">Uploads</h3>
                  <button className="w-full rounded-lg border border-dashed border-zinc-700 bg-zinc-800 p-6 text-center text-sm text-zinc-400 hover:bg-zinc-700">
                    Upload Image
                  </button>
                </div>
              )}

              {sidebarTab === "tools" && (
                <div className="space-y-2">
                  <h3 className="mb-3 text-sm font-semibold text-white">Tools</h3>
                  <button className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-left text-sm text-zinc-300 hover:bg-zinc-700">
                    Select
                  </button>
                  <button className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-left text-sm text-zinc-300 hover:bg-zinc-700">
                    Pan / Zoom
                  </button>
                </div>
              )}
            </div>

            {/* Collapse Button */}
            <button
              onClick={() => setSidebarOpen(false)}
              className="border-t border-zinc-800 p-2 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-white"
            >
              ← Collapse
            </button>
          </div>
        )}

        {/* Sidebar Toggle (when collapsed) */}
        {!sidebarOpen && (
          <button
            onClick={() => setSidebarOpen(true)}
            className="flex w-12 items-center justify-center border-r border-zinc-800 bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            →
          </button>
        )}

        {/* Main Area */}
        <div className="flex flex-1 flex-col">
          {/* Phase Tabs */}
          <div className="flex border-b border-zinc-800 bg-zinc-900">
            {(["empathize", "define", "ideate", "prototype", "test"] as const).map((phase) => (
              <button
                key={phase}
                onClick={() => setCurrentPhase(phase)}
                className={`border-b-2 px-6 py-3 text-sm font-medium capitalize transition-colors ${
                  currentPhase === phase
                    ? "border-blue-500 text-white"
                    : "border-transparent text-zinc-400 hover:text-white"
                }`}
              >
                {phase}
              </button>
            ))}
          </div>

          {/* Canvas Area */}
          <div className="flex-1 overflow-auto bg-zinc-950 p-8">
            <div className="mx-auto max-w-5xl">
              {/* Phase Description */}
              <PhaseContent phaseId={currentPhase} />

              {/* Canvas */}
              <div className="rounded-lg border border-zinc-800 bg-white p-8 shadow-2xl">
                <div className="h-[600px] rounded border border-zinc-300 bg-zinc-50">
                  <div className="flex h-full items-center justify-center text-zinc-400">
                    Canvas area - elements will be rendered here
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
