"use client";

import type { PhaseId, PhaseMap } from "@/types/design-thinking";

type SidebarTab = "elements" | "text" | "uploads" | "tools";

interface Props {
  open: boolean;
  activeTab: SidebarTab;
  onToggle: () => void;
  onTabChange: (tab: SidebarTab) => void;
  taskId: string;
  activePhase: PhaseId;
  phases: PhaseMap;
  onPhasesChange: (phases: PhaseMap) => void;
}

const SIDEBAR_TABS: { id: SidebarTab; label: string }[] = [
  { id: "elements", label: "Elements" },
  { id: "text", label: "Text" },
  { id: "uploads", label: "Uploads" },
  { id: "tools", label: "Tools" },
];

export function WorkspaceSidebar({
  open,
  activeTab,
  onToggle,
  onTabChange,
  taskId,
  activePhase,
  phases,
  onPhasesChange,
}: Props) {
  return (
    <aside
      className={[
        "relative flex shrink-0 flex-col border-r border-zinc-800 bg-zinc-900 transition-all duration-200",
        open ? "w-56" : "w-10",
      ].join(" ")}
    >
      {/* Collapse/expand toggle on right edge */}
      <button
        onClick={onToggle}
        title={open ? "Collapse sidebar" : "Expand sidebar"}
        className="absolute -right-3 top-1/2 z-10 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-white"
      >
        {open ? "‹" : "›"}
      </button>

      {open && (
        <>
          {/* Tab strip */}
          <div className="flex shrink-0 border-b border-zinc-800">
            {SIDEBAR_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={[
                  "flex-1 py-2 text-xs font-medium transition-colors",
                  activeTab === tab.id
                    ? "border-b-2 border-blue-500 text-white"
                    : "text-zinc-500 hover:text-zinc-300",
                ].join(" ")}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto p-3">
            <SidebarTabContent
              tab={activeTab}
              taskId={taskId}
              activePhase={activePhase}
              phases={phases}
              onPhasesChange={onPhasesChange}
            />
          </div>
        </>
      )}
    </aside>
  );
}

// ---------------------------------------------------------------------------
// Tab content (placeholders — filled in by later phases)
// ---------------------------------------------------------------------------

interface TabContentProps {
  tab: SidebarTab;
  taskId: string;
  activePhase: PhaseId;
  phases: PhaseMap;
  onPhasesChange: (phases: PhaseMap) => void;
}

function SidebarTabContent({
  tab,
  taskId,
  activePhase,
  phases,
  onPhasesChange,
}: TabContentProps) {
  switch (tab) {
    case "elements":
      return <ElementsPanel activePhase={activePhase} phases={phases} onPhasesChange={onPhasesChange} />;
    case "text":
      return <TextPanel activePhase={activePhase} phases={phases} onPhasesChange={onPhasesChange} />;
    case "uploads":
      return <UploadsPanel taskId={taskId} activePhase={activePhase} phases={phases} onPhasesChange={onPhasesChange} />;
    case "tools":
      return <ToolsPanel />;
  }
}

// ---------------------------------------------------------------------------
// Elements panel — basic shapes (Phase 9 will wire add-to-canvas)
// ---------------------------------------------------------------------------

interface PanelProps {
  activePhase: PhaseId;
  phases: PhaseMap;
  onPhasesChange: (phases: PhaseMap) => void;
}

const SHAPES = [
  { kind: "rectangle" as const, label: "Rectangle" },
  { kind: "square" as const, label: "Square" },
  { kind: "circle" as const, label: "Circle" },
  { kind: "line" as const, label: "Line" },
];

function ElementsPanel({ activePhase, phases, onPhasesChange }: PanelProps) {
  function addShape(kind: "rectangle" | "square" | "circle" | "line") {
    const id = crypto.randomUUID();
    const element = {
      id,
      type: "shape" as const,
      shapeKind: kind,
      x: 60,
      y: 60,
      width: kind === "line" ? 120 : 100,
      height: kind === "line" ? 4 : 100,
      fill: "#3b82f6",
      stroke: "#1d4ed8",
      strokeWidth: 2,
    };
    const updated = {
      ...phases,
      [activePhase]: {
        ...phases[activePhase],
        elements: [...phases[activePhase].elements, element],
      },
    };
    onPhasesChange(updated);
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">Shapes</p>
      <div className="grid grid-cols-2 gap-2">
        {SHAPES.map((s) => (
          <button
            key={s.kind}
            onClick={() => addShape(s.kind)}
            className="flex flex-col items-center gap-1 rounded-lg border border-zinc-700 p-3 text-xs text-zinc-300 hover:border-zinc-500 hover:bg-zinc-800"
          >
            <ShapeIcon kind={s.kind} />
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ShapeIcon({ kind }: { kind: "rectangle" | "square" | "circle" | "line" }) {
  switch (kind) {
    case "rectangle":
      return <svg width="28" height="20" viewBox="0 0 28 20"><rect x="1" y="1" width="26" height="18" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>;
    case "square":
      return <svg width="20" height="20" viewBox="0 0 20 20"><rect x="1" y="1" width="18" height="18" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>;
    case "circle":
      return <svg width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>;
    case "line":
      return <svg width="28" height="8" viewBox="0 0 28 8"><line x1="0" y1="4" x2="28" y2="4" stroke="currentColor" strokeWidth="2" /></svg>;
  }
}

// ---------------------------------------------------------------------------
// Text panel (Phase 10 will add full controls)
// ---------------------------------------------------------------------------

function TextPanel({ activePhase, phases, onPhasesChange }: PanelProps) {
  function addTextBox() {
    const id = crypto.randomUUID();
    const element = {
      id,
      type: "text" as const,
      text: "Add text",
      x: 80,
      y: 80,
      width: 160,
      height: 40,
      fontFamily: "sans-serif",
      fontSize: 16,
      color: "#ffffff",
      fontWeight: "normal" as const,
    };
    const updated = {
      ...phases,
      [activePhase]: {
        ...phases[activePhase],
        elements: [...phases[activePhase].elements, element],
      },
    };
    onPhasesChange(updated);
  }

  return (
    <div className="space-y-3">
      <button
        onClick={addTextBox}
        className="w-full rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
      >
        + Add text box
      </button>
      <p className="text-xs text-zinc-500">
        Font, size, and color controls appear when a text element is selected on the canvas.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Uploads panel (Phase 11 will wire Storage upload)
// ---------------------------------------------------------------------------

interface UploadsPanelProps extends PanelProps {
  taskId: string;
}

function UploadsPanel({ taskId, activePhase, phases, onPhasesChange }: UploadsPanelProps) {
  return (
    <div className="space-y-3">
      <label className="block w-full cursor-pointer rounded-lg border border-dashed border-zinc-600 p-4 text-center text-xs text-zinc-400 hover:border-zinc-400 hover:text-zinc-200">
        <span>Click to upload image</span>
        {/* File input wired in Phase 11 */}
        <input type="file" accept="image/*" className="hidden" />
      </label>
      <p className="text-xs text-zinc-500">
        Uploaded images will be stored in Cloud Storage and placed on the canvas.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tools panel (Phase 9 will wire select/pan tools)
// ---------------------------------------------------------------------------

function ToolsPanel() {
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">Tools</p>
      <div className="space-y-1">
        {[
          { id: "select", label: "Select", icon: "↖" },
          { id: "pan", label: "Pan / Zoom", icon: "✥" },
        ].map((tool) => (
          <button
            key={tool.id}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
          >
            <span className="w-5 text-center text-base">{tool.icon}</span>
            {tool.label}
          </button>
        ))}
      </div>
    </div>
  );
}
