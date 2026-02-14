"use client";

import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { uploadDesignThinkingImage } from "@/lib/firebase/storage-design-thinking";
import type { PhaseId, PhaseMap, ShapeKind, ShapeElement, ImageElement } from "@/types/design-thinking";
import { SHAPE_DEFAULTS, SHAPE_CATEGORIES } from "@/types/design-thinking";
import {
  btnSoftTab,
  btnSoftTabActive,
  btnSoftTabInactive,
  btnSoftCollapse,
  btnSoftCollapseActive,
  btnSoftCollapseInactive,
  btnSoftInline,
  btnSoftPrimary,
  btnSoftSecondary,
} from "./soft-button-classes";

// ---------------------------------------------------------------------------
// Sidebar tab IDs
// ---------------------------------------------------------------------------

type SidebarTab = "elements" | "text" | "uploads" | "tools";

const SIDEBAR_TABS: { id: SidebarTab; label: string }[] = [
  { id: "elements", label: "Elements" },
  { id: "text", label: "Text" },
  { id: "uploads", label: "Uploads" },
  { id: "tools", label: "Tools" },
];

// ---------------------------------------------------------------------------
// Tab icons — shown in the icon-only collapsed state (w-10)
// ---------------------------------------------------------------------------

function TabIcon({ id }: { id: SidebarTab }) {
  switch (id) {
    case "elements":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
          <rect x="1" y="1" width="6" height="6" rx="1" opacity="0.8" />
          <rect x="9" y="1" width="6" height="6" rx="3" opacity="0.6" />
          <rect x="1" y="9" width="6" height="6" rx="3" opacity="0.6" />
          <rect x="9" y="9" width="6" height="6" rx="1" opacity="0.8" />
        </svg>
      );
    case "text":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
          <text x="2" y="13" fontSize="13" fontWeight="bold" fontFamily="sans-serif">T</text>
        </svg>
      );
    case "uploads":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
          <path d="M8 11V3M5 6l3-3 3 3" />
          <path d="M2 13h12" />
        </svg>
      );
    case "tools":
      return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
          <circle cx="8" cy="8" r="2" />
          <path d="M8 1v2M8 13v2M1 8h2M13 8h2" />
        </svg>
      );
  }
}

// ---------------------------------------------------------------------------
// WorkspaceSidebar
// ---------------------------------------------------------------------------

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
      {/* Collapse/expand toggle — floats on the right edge; keyboard: [ */}
      <button
        onClick={onToggle}
        title={open ? "Collapse sidebar ([)" : "Expand sidebar ([)"}
        className="absolute -right-3 top-4 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
      >
        {open ? "‹" : "›"}
      </button>

      {open ? (
        <>
          {/* Tab strip */}
          <div className="flex shrink-0 border-b border-zinc-800">
            {SIDEBAR_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={[
                  btnSoftTab,
                  activeTab === tab.id ? btnSoftTabActive : btnSoftTabInactive,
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
      ) : (
        /* Icon-only strip — clicking any icon expands the sidebar to that tab */
        <div className="flex flex-col items-center gap-1 pt-10">
          {SIDEBAR_TABS.map((tab) => (
            <button
              key={tab.id}
              title={tab.label}
              onClick={() => {
                onTabChange(tab.id);
                onToggle();
              }}
              className={[
                btnSoftCollapse,
                activeTab === tab.id ? btnSoftCollapseActive : btnSoftCollapseInactive,
              ].join(" ")}
            >
              <TabIcon id={tab.id} />
            </button>
          ))}
        </div>
      )}
    </aside>
  );
}

// ---------------------------------------------------------------------------
// Tab content router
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
      return (
        <ElementsPanel
          activePhase={activePhase}
          phases={phases}
          onPhasesChange={onPhasesChange}
        />
      );
    case "text":
      return (
        <TextPanel
          activePhase={activePhase}
          phases={phases}
          onPhasesChange={onPhasesChange}
        />
      );
    case "uploads":
      return (
        <UploadsPanel
          taskId={taskId}
          activePhase={activePhase}
          phases={phases}
          onPhasesChange={onPhasesChange}
        />
      );
    case "tools":
      return <ToolsPanel />;
  }
}

// ===========================================================================
// Elements panel
// ===========================================================================

/** Display label for each shape kind (search and tooltips). */
function getShapeLabel(kind: ShapeKind): string {
  const labels: Record<ShapeKind, string> = {
    rectangle: "Rectangle",
    line: "Line",
    square: "Square",
    circle: "Circle",
    "line-dashed": "Line dashed",
    "line-dotted": "Line dotted",
    "arrow-right": "Arrow right",
    "arrow-left": "Arrow left",
    "arrow-both": "Arrow both",
    triangle: "Triangle",
    "triangle-down": "Triangle down",
    oval: "Oval",
    pentagon: "Pentagon",
    hexagon: "Hexagon",
    heptagon: "Heptagon",
    octagon: "Octagon",
    "star-4": "Star 4",
    "star-5": "Star 5",
    "star-6": "Star 6",
    "star-8": "Star 8",
    "arrow-block-right": "Block arrow right",
    "arrow-block-left": "Block arrow left",
    "arrow-block-up": "Block arrow up",
    "arrow-block-down": "Block arrow down",
    "arrow-block-double": "Block arrow double",
    "flowchart-hexagon-h": "Flowchart hexagon",
    "flowchart-oval": "Flowchart oval",
    "flowchart-rect": "Flowchart rect",
    "flowchart-diamond": "Flowchart diamond",
    "flowchart-parallelogram": "Flowchart parallelogram",
    "speech-rect": "Speech rect",
    "speech-oval": "Speech oval",
    "speech-cloud": "Speech cloud",
    "thought-circle": "Thought circle",
    "cloud-1": "Cloud 1",
    "cloud-2": "Cloud 2",
    "cloud-3": "Cloud 3",
    "cloud-4": "Cloud 4",
    "cloud-5": "Cloud 5",
    heart: "Heart",
    "banner-ribbon": "Banner ribbon",
    teardrop: "Teardrop",
    "gear-1": "Gear 1",
    "gear-2": "Gear 2",
    "gear-3": "Gear 3",
  };
  return labels[kind] ?? kind;
}

// Fill/stroke color presets shown as swatches.
const COLOR_PRESETS: { fill: string; stroke: string; label: string }[] = [
  { fill: "#3b82f6", stroke: "#2563eb", label: "Blue" },
  { fill: "#22c55e", stroke: "#16a34a", label: "Green" },
  { fill: "#ef4444", stroke: "#dc2626", label: "Red" },
  { fill: "#f97316", stroke: "#ea580c", label: "Orange" },
  { fill: "#a855f7", stroke: "#9333ea", label: "Purple" },
  { fill: "#fafafa", stroke: "#d1d5db", label: "White" },
];

/**
 * Compute an (x, y) placement offset for a new element so that successive
 * additions cascade diagonally instead of all landing at the same coordinate.
 */
function getPlacementOffset(existingCount: number): { x: number; y: number } {
  const step = 28;
  const wrapAt = 8; // wrap after 8 diagonal steps
  return {
    x: 48 + (existingCount % wrapAt) * step,
    y: 48 + Math.floor(existingCount / wrapAt) * step,
  };
}

interface PanelProps {
  activePhase: PhaseId;
  phases: PhaseMap;
  onPhasesChange: (phases: PhaseMap) => void;
}

function ElementsPanel({ activePhase, phases, onPhasesChange }: PanelProps) {
  const [selectedColor, setSelectedColor] = useState(COLOR_PRESETS[0]);
  const [searchQuery, setSearchQuery] = useState("");
  const [justAdded, setJustAdded] = useState<ShapeKind | null>(null);

  const q = searchQuery.trim().toLowerCase();
  const filteredCategories = q
    ? SHAPE_CATEGORIES.filter((cat) => {
        const labelMatch = cat.label.toLowerCase().includes(q);
        const kindMatch = cat.shapeKinds.some((k) => getShapeLabel(k).toLowerCase().includes(q));
        return labelMatch || kindMatch;
      }).map((cat) => ({
        ...cat,
        shapeKinds: cat.shapeKinds.filter((k) => getShapeLabel(k).toLowerCase().includes(q)),
      })).filter((cat) => cat.shapeKinds.length > 0)
    : SHAPE_CATEGORIES;

  function addShape(kind: ShapeKind) {
    const id = crypto.randomUUID();
    const elementCount = phases[activePhase]?.elements.length ?? 0;
    const { x, y } = getPlacementOffset(elementCount);
    const { width, height } = SHAPE_DEFAULTS[kind];

    const strokeDasharray =
      kind === "line-dashed" ? "5,5" : kind === "line-dotted" ? "2,4" : undefined;

    const element: ShapeElement = {
      id,
      type: "shape",
      shapeKind: kind,
      x,
      y,
      width,
      height,
      fill: selectedColor.fill,
      stroke: selectedColor.stroke,
      strokeWidth: 2,
      ...(strokeDasharray && { strokeDasharray }),
    };

    onPhasesChange({
      ...phases,
      [activePhase]: {
        ...phases[activePhase],
        elements: [...phases[activePhase].elements, element],
      },
    });

    setJustAdded(kind);
    setTimeout(() => setJustAdded(null), 600);
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Search bar */}
      <div className="flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800/50 px-2 py-1.5 focus-within:border-zinc-600">
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search elements"
          className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder-zinc-500 outline-none"
          aria-label="Search elements"
        />
        <button
          type="button"
          title="Search"
          className={btnSoftInline}
          onClick={() => setSearchQuery((s) => s)}
          aria-label="Search"
        >
          <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="9" cy="9" r="5" />
            <path d="m14 14 4 4" />
          </svg>
        </button>
      </div>

      {/* Color presets */}
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
          Fill color
        </p>
        <div className="flex flex-wrap gap-1.5">
          {COLOR_PRESETS.map((c) => (
            <button
              key={c.fill}
              onClick={() => setSelectedColor(c)}
              title={c.label}
              aria-label={c.label}
              aria-pressed={selectedColor.fill === c.fill}
              className={[
                "h-6 w-6 rounded-full border-2 transition-transform",
                selectedColor.fill === c.fill
                  ? "scale-110 border-white"
                  : "border-transparent hover:border-zinc-400",
              ].join(" ")}
              style={{ backgroundColor: c.fill }}
            />
          ))}
        </div>
      </div>

      {/* Category blocks — horizontal scroll per row */}
      {filteredCategories.length === 0 ? (
        <p className="text-xs text-zinc-500">
          {q ? `No results for "${searchQuery}"` : "No categories."}
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {filteredCategories.map((cat) => (
            <div key={cat.id}>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                  {cat.label}
                </span>
              </div>
              <div className="-mx-1 flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
                {cat.shapeKinds.map((kind) => (
                  <button
                    key={kind}
                    onClick={() => addShape(kind)}
                    title={`Add ${getShapeLabel(kind)}`}
                    className={[
                      "flex shrink-0 flex-col items-center gap-1 rounded-lg border px-2 py-2.5 text-xs font-medium transition-all",
                      justAdded === kind
                        ? "border-blue-500 bg-blue-500/10 text-blue-300 scale-95"
                        : "border-zinc-700 text-zinc-300 hover:border-zinc-500 hover:bg-zinc-800",
                    ].join(" ")}
                  >
                    <ShapeIcon kind={kind} fill={selectedColor.fill} />
                    <span className="max-w-[4rem] truncate">{getShapeLabel(kind)}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shape preview icons — filled with the selected color (thumbnails for panel)
// ---------------------------------------------------------------------------

interface ShapeIconProps {
  kind: ShapeKind;
  fill: string;
}

function ShapeIcon({ kind, fill }: ShapeIconProps) {
  const w = 32;
  const h = 24;
  const cx = w / 2;
  const cy = h / 2;
  const stroke = fill;

  switch (kind) {
    case "rectangle":
      return (
        <svg width="34" height="22" viewBox="0 0 34 22" aria-hidden>
          <rect x="1" y="1" width="32" height="20" rx="2" fill={fill} />
        </svg>
      );
    case "square":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <rect x="1" y="1" width="22" height="22" rx="2" fill={fill} />
        </svg>
      );
    case "circle":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <circle cx="12" cy="12" r="11" fill={fill} />
        </svg>
      );
    case "oval":
      return (
        <svg width="32" height="22" viewBox="0 0 32 22" aria-hidden>
          <ellipse cx="16" cy="11" rx="14" ry="9" fill={fill} />
        </svg>
      );
    case "line":
      return (
        <svg width="34" height="10" viewBox="0 0 34 10" aria-hidden>
          <line x1="1" y1="5" x2="33" y2="5" stroke={fill} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "line-dashed":
      return (
        <svg width="34" height="10" viewBox="0 0 34 10" aria-hidden>
          <line x1="1" y1="5" x2="33" y2="5" stroke={fill} strokeWidth="3" strokeLinecap="round" strokeDasharray="4 4" />
        </svg>
      );
    case "line-dotted":
      return (
        <svg width="34" height="10" viewBox="0 0 34 10" aria-hidden>
          <line x1="1" y1="5" x2="33" y2="5" stroke={fill} strokeWidth="3" strokeLinecap="round" strokeDasharray="2 4" />
        </svg>
      );
    case "arrow-right":
      return (
        <svg width="34" height="14" viewBox="0 0 34 14" aria-hidden>
          <line x1="2" y1="7" x2="24" y2="7" stroke={fill} strokeWidth="2" strokeLinecap="round" />
          <path d="M24 3v8l6-4z" fill={fill} />
        </svg>
      );
    case "arrow-left":
      return (
        <svg width="34" height="14" viewBox="0 0 34 14" aria-hidden>
          <line x1="32" y1="7" x2="10" y2="7" stroke={fill} strokeWidth="2" strokeLinecap="round" />
          <path d="M10 3v8l-6-4z" fill={fill} />
        </svg>
      );
    case "arrow-both":
      return (
        <svg width="34" height="14" viewBox="0 0 34 14" aria-hidden>
          <line x1="10" y1="7" x2="24" y2="7" stroke={fill} strokeWidth="2" strokeLinecap="round" />
          <path d="M24 3v8l6-4z" fill={fill} />
          <path d="M10 3v8l-6-4z" fill={fill} />
        </svg>
      );
    case "triangle":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <path d="M12 2L22 20H2L12 2z" fill={fill} />
        </svg>
      );
    case "triangle-down":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <path d="M12 22L2 4h20L12 22z" fill={fill} />
        </svg>
      );
    case "pentagon":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <polygon points="12,2 22,9 18,22 6,22 2,9" fill={fill} />
        </svg>
      );
    case "hexagon":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <polygon points="12,2 20,7 20,17 12,22 4,17 4,7" fill={fill} />
        </svg>
      );
    case "heptagon":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <polygon points="12,2 21,6 21,16 12,22 3,16 3,6" fill={fill} />
        </svg>
      );
    case "octagon":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <polygon points="8,2 16,2 22,8 22,16 16,22 8,22 2,16 2,8" fill={fill} />
        </svg>
      );
    case "star-4":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <polygon points="12,2 14,10 22,10 16,16 18,24 12,20 6,24 8,16 2,10 10,10" fill={fill} />
        </svg>
      );
    case "star-5":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <path d="M12 2l2.5 7.5H22l-6 4.5 2.5 7.5L12 17l-6.5 4.5L8 14l-6-4.5h7.5L12 2z" fill={fill} />
        </svg>
      );
    case "star-6":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <path d="M12 1l2 6 6 1-4 4 1 6-5-3-5 3 1-6-4-4 6-1z" fill={fill} />
        </svg>
      );
    case "star-8":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <path d="M12 1l1.5 4.5 4.5 1.5-3 3 1 4.5L12 11l-4 3 1-4.5-3-3 4.5-1.5L12 1z" fill={fill} />
        </svg>
      );
    case "arrow-block-right":
      return (
        <svg width="32" height="20" viewBox="0 0 32 20" aria-hidden>
          <path d="M2 2h18v6l10-8v16l-10-8v6H2z" fill={fill} />
        </svg>
      );
    case "arrow-block-left":
      return (
        <svg width="32" height="20" viewBox="0 0 32 20" aria-hidden>
          <path d="M30 2H12v6L2 0v16l10-8v6h18z" fill={fill} />
        </svg>
      );
    case "arrow-block-up":
      return (
        <svg width="20" height="32" viewBox="0 0 20 32" aria-hidden>
          <path d="M2 30V12H0l10-10 10 10h-2v18z" fill={fill} />
        </svg>
      );
    case "arrow-block-down":
      return (
        <svg width="20" height="32" viewBox="0 0 20 32" aria-hidden>
          <path d="M2 2v18h2l-2 2 10 10 10-10h-2V2z" fill={fill} />
        </svg>
      );
    case "arrow-block-double":
      return (
        <svg width="32" height="20" viewBox="0 0 32 20" aria-hidden>
          <path d="M2 2h10v6l6-6v16l-6-6v6H2zM30 2h-10v6l-6-6v16l6-6v6h10z" fill={fill} />
        </svg>
      );
    case "flowchart-hexagon-h":
      return (
        <svg width="32" height="20" viewBox="0 0 32 20" aria-hidden>
          <path d="M8 0h16l4 10-4 10H8l-4-10z" fill={fill} />
        </svg>
      );
    case "flowchart-oval":
      return (
        <svg width="28" height="18" viewBox="0 0 28 18" aria-hidden>
          <rect x="2" y="2" width="24" height="14" rx="7" fill={fill} />
        </svg>
      );
    case "flowchart-rect":
      return (
        <svg width="28" height="18" viewBox="0 0 28 18" aria-hidden>
          <rect x="1" y="1" width="26" height="16" rx="2" fill={fill} />
        </svg>
      );
    case "flowchart-diamond":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <path d="M12 2l10 10-10 10L2 12z" fill={fill} />
        </svg>
      );
    case "flowchart-parallelogram":
      return (
        <svg width="28" height="18" viewBox="0 0 28 18" aria-hidden>
          <path d="M6 1h18l-4 16H2z" fill={fill} />
        </svg>
      );
    case "speech-rect":
      return (
        <svg width="24" height="22" viewBox="0 0 24 22" aria-hidden>
          <path d="M2 2h20v12H8l-4 4v-4H2z" fill={fill} />
        </svg>
      );
    case "speech-oval":
      return (
        <svg width="24" height="20" viewBox="0 0 24 20" aria-hidden>
          <path d="M12 2c6 0 10 4 10 8s-4 8-10 8c-1 0-2 0-3-.5L4 20v-6C2 14 0 12 0 10s4-8 12-8z" fill={fill} />
        </svg>
      );
    case "speech-cloud":
      return (
        <svg width="24" height="18" viewBox="0 0 24 18" aria-hidden>
          <path d="M18 8c0-3-2.5-6-6-6S6 5 6 8c-2 0-4 2-4 4s2 4 4 4h12c2 0 4-2 4-4s-2-4-4-4z" fill={fill} />
        </svg>
      );
    case "thought-circle":
      return (
        <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
          <circle cx="11" cy="11" r="8" fill={fill} />
          <circle cx="6" cy="18" r="3" fill={fill} opacity={0.6} />
        </svg>
      );
    case "cloud-1":
    case "cloud-2":
    case "cloud-3":
    case "cloud-4":
    case "cloud-5":
      return (
        <svg width="28" height="18" viewBox="0 0 28 18" aria-hidden>
          <path d="M22 10c0-3-2-6-6-6-1 0-2 .5-3 1C11 3 8 1 5 1 2 1 0 4 0 7c0 2 1 4 3 5h19c2 0 4-1.5 4-4 0-1.5-.5-2.5-1-3z" fill={fill} />
        </svg>
      );
    case "heart":
      return (
        <svg width="24" height="22" viewBox="0 0 24 22" aria-hidden>
          <path d="M12 21l-1.5-1.4C5.4 15.4 2 12.3 2 8.5 2 5.4 4.4 3 7.5 3c2 0 3.7 1 4.5 2.4.8-1.4 2.5-2.4 4.5-2.4C19.6 3 22 5.4 22 8.5c0 3.8-3.4 6.9-8.5 11.1L12 21z" fill={fill} />
        </svg>
      );
    case "banner-ribbon":
      return (
        <svg width="32" height="18" viewBox="0 0 32 18" aria-hidden>
          <path d="M0 0h32v12H16l-2 6-2-6H0z" fill={fill} />
        </svg>
      );
    case "teardrop":
      return (
        <svg width="16" height="24" viewBox="0 0 16 24" aria-hidden>
          <path d="M8 0C3.6 6 0 11.2 0 16c0 4.4 3.6 8 8 8s8-3.6 8-8c0-4.8-3.6-10-8-16z" fill={fill} />
        </svg>
      );
    case "gear-1":
    case "gear-2":
    case "gear-3":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <path d="M12 2l1.5 4.5 4.5 1.5-3 3 1 4.5L12 14l-4 1.5 1-4.5-3-3 4.5-1.5L12 2z" fill={fill} />
          <circle cx="12" cy="12" r="3" fill={fill} />
        </svg>
      );
    default:
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <rect x="2" y="2" width="20" height="20" rx="2" fill={fill} />
        </svg>
      );
  }
}

// ===========================================================================
// Text panel
// ===========================================================================

// Preset text styles — Canva-like labels: "Add a heading", "Add a subheading", etc.
const TEXT_STYLES: {
  label: string;
  preview: string;
  fontSize: number;
  fontWeight: "bold" | "normal";
  width: number;
  height: number;
  defaultText: string;
}[] = [
  { label: "Add a heading",           preview: "Aa", fontSize: 28, fontWeight: "bold",   width: 240, height: 44, defaultText: "Heading"     },
  { label: "Add a subheading",        preview: "Aa", fontSize: 20, fontWeight: "bold",   width: 200, height: 36, defaultText: "Subheading"  },
  { label: "Add a little bit of body text", preview: "Aa", fontSize: 16, fontWeight: "normal", width: 200, height: 32, defaultText: "Body text"   },
  { label: "Add a caption",          preview: "Aa", fontSize: 12, fontWeight: "normal", width: 160, height: 24, defaultText: "Caption"     },
];

function TextPanel({ activePhase, phases, onPhasesChange }: PanelProps) {
  function addText(style: typeof TEXT_STYLES[number]) {
    const id = crypto.randomUUID();
    const elementCount = phases[activePhase]?.elements.length ?? 0;
    const { x, y } = getPlacementOffset(elementCount);

    onPhasesChange({
      ...phases,
      [activePhase]: {
        ...phases[activePhase],
        elements: [
          ...phases[activePhase].elements,
          {
            id,
            type: "text" as const,
            text: style.defaultText,
            x,
            y,
            width: style.width,
            height: style.height,
            fontFamily: "sans-serif",
            fontSize: style.fontSize,
            color: "#ffffff",
            fontWeight: style.fontWeight,
          },
        ],
      },
    });
  }

  function addTextBox() {
    addText({
      label: "Add a text box",
      preview: "T",
      fontSize: 16,
      fontWeight: "normal",
      width: 200,
      height: 32,
      defaultText: "Text box",
    });
  }

  return (
    <div className="space-y-4">
      {/* Primary: Add a text box */}
      <button
        type="button"
        onClick={addTextBox}
        className={`flex w-full items-center justify-center gap-2 ${btnSoftPrimary}`}
      >
        <span className="text-lg font-bold leading-none" aria-hidden>T</span>
        Add a text box
      </button>

      <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
        Text styles
      </p>

      <div className="space-y-2">
        {TEXT_STYLES.map((style) => (
          <button
            key={style.defaultText}
            onClick={() => addText(style)}
            title={`${style.label} (${style.fontSize}px)`}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left ${btnSoftSecondary}`}
          >
            <span
              className="w-8 shrink-0 text-center text-white leading-none"
              style={{ fontSize: Math.min(style.fontSize, 22), fontWeight: style.fontWeight }}
              aria-hidden
            >
              {style.preview}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-zinc-200">{style.label}</p>
              <p className="text-[10px] text-zinc-500">
                {style.fontSize}px · {style.fontWeight}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ===========================================================================
// Uploads panel
// ===========================================================================

interface UploadsPanelProps extends PanelProps {
  taskId: string;
}

// An uploaded image URL paired with its display name (trimmed filename).
interface UploadedImage {
  url: string;
  name: string;
}

function UploadsPanel({ taskId, activePhase, phases, onPhasesChange }: UploadsPanelProps) {
  const { user } = useAuth();

  const [uploaded, setUploaded] = useState<UploadedImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  // Track URL of the most-recently placed image for 600 ms of visual feedback.
  const [justPlaced, setJustPlaced] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setUploading(true);
    setProgress(0);
    setError(null);

    try {
      const url = await uploadDesignThinkingImage(
        user.uid,
        taskId,
        file,
        (pct) => setProgress(pct),
      );
      setUploaded((prev) => [{ url, name: file.name }, ...prev]);
    } catch (err: unknown) {
      const code =
        err && typeof err === "object" && "code" in err
          ? (err as { code?: string }).code
          : undefined;
      const message =
        err && typeof err === "object" && "message" in err
          ? String((err as { message?: unknown }).message)
          : "";
      const isRetryLimitExceeded =
        code === "storage/retry-limit-exceeded" ||
        (message.includes("retry") && message.includes("exceeded"));
      const is403PermissionDenied =
        code === "storage/unauthorized" ||
        message.includes("does not have permission") ||
        message.includes("User does not have permission");
      const is404OrCors =
        message.includes("404") ||
        message.includes("access control") ||
        message.includes("Preflight") ||
        message.includes("Failed to fetch");
      setError(
        is403PermissionDenied
          ? "Storage permission denied (403). Deploy rules: firebase deploy --only storage"
          : is404OrCors
            ? "Storage upload failed (404/CORS). Check bucket name in .env.local and CORS on the bucket."
            : isRetryLimitExceeded
              ? "Upload timed out. Check your connection and try again, or use a smaller image."
              : "Upload failed. Please try again."
      );
      if (process.env.NODE_ENV === "development") {
        console.warn("Upload failed:", message || err);
      }
    } finally {
      setUploading(false);
      // Reset so the same file can be re-selected.
      e.target.value = "";
    }
  }

  function placeOnCanvas(url: string) {
    const id = crypto.randomUUID();
    const elementCount = phases[activePhase]?.elements.length ?? 0;
    const { x, y } = getPlacementOffset(elementCount);
    const element: ImageElement = {
      id,
      type: "image",
      imageUrl: url,
      x,
      y,
      width: 200,
      height: 150,
    };
    onPhasesChange({
      ...phases,
      [activePhase]: {
        ...phases[activePhase],
        elements: [...phases[activePhase].elements, element],
      },
    });
    // Brief highlight feedback.
    setJustPlaced(url);
    setTimeout(() => setJustPlaced(null), 600);
  }

  return (
    <div className="space-y-3">
      {/* Drop zone / file picker */}
      <label
        className={[
          "block w-full cursor-pointer rounded-lg border border-dashed p-4 text-center text-xs transition-colors",
          uploading
            ? "cursor-not-allowed border-blue-700 text-blue-400"
            : "border-zinc-600 text-zinc-400 hover:border-zinc-400 hover:text-zinc-200",
        ].join(" ")}
      >
        {uploading ? (
          <div className="space-y-2">
            <p>Uploading… {progress}%</p>
            <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-1 rounded-full bg-blue-500 transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <span>Click to upload image</span>
        )}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          disabled={uploading}
          onChange={handleFileChange}
        />
      </label>

      {/* Error message */}
      {error && <p className="text-xs text-red-400">{error}</p>}

      {/* Uploaded images — thumbnail + "Place on canvas" button */}
      {uploaded.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Uploaded
          </p>
          {uploaded.map((img, i) => {
            const placed = justPlaced === img.url;
            return (
              <div
                key={i}
                className="overflow-hidden rounded-lg border border-zinc-700 bg-zinc-800/50"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={img.name}
                  className="h-24 w-full object-cover"
                />
                <div className="space-y-1 px-2 py-1.5">
                  <p
                    className="truncate text-[10px] text-zinc-500"
                    title={img.name}
                  >
                    {img.name}
                  </p>
                  <button
                    onClick={() => placeOnCanvas(img.url)}
                    className={[
                      "w-full rounded border py-1 text-[11px] font-medium transition-all",
                      placed
                        ? "border-blue-500 bg-blue-500/10 text-blue-300 scale-95"
                        : "border-zinc-600 bg-zinc-800 text-zinc-300 hover:border-zinc-400 hover:bg-zinc-700 hover:text-white",
                    ].join(" ")}
                  >
                    {placed ? "Added ✓" : "+ Place on canvas"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-xs text-zinc-500">
        Upload an image above, then place it on the canvas.
      </p>
    </div>
  );
}

// ===========================================================================
// Tools panel (select / pan — wired in a later phase)
// ===========================================================================

function ToolsPanel() {
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
        Tools
      </p>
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
