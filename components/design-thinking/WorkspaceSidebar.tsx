"use client";

import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { uploadDesignThinkingImage } from "@/lib/firebase/storage-design-thinking";
import type { PhaseId, PhaseMap, ShapeKind, ShapeElement, ImageElement } from "@/types/design-thinking";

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
        className="absolute -right-3 top-4 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-white"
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
                "flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
                activeTab === tab.id
                  ? "bg-zinc-700 text-white"
                  : "text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300",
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

// Shape buttons in spec order (§3.4): Rectangle, Line, Square, Circle
const SHAPES: { kind: ShapeKind; label: string }[] = [
  { kind: "rectangle", label: "Rectangle" },
  { kind: "line", label: "Line" },
  { kind: "square", label: "Square" },
  { kind: "circle", label: "Circle" },
];

// Default width/height per shape kind.
const SHAPE_DEFAULTS: Record<ShapeKind, { width: number; height: number }> = {
  rectangle: { width: 160, height: 80 },
  square: { width: 100, height: 100 },
  circle: { width: 100, height: 100 },
  line: { width: 160, height: 4 },
};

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
  // Which shape kind was most recently added — used for the brief highlight.
  const [justAdded, setJustAdded] = useState<ShapeKind | null>(null);

  function addShape(kind: ShapeKind) {
    const id = crypto.randomUUID();
    const elementCount = phases[activePhase]?.elements.length ?? 0;
    const { x, y } = getPlacementOffset(elementCount);
    const { width, height } = SHAPE_DEFAULTS[kind];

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
    };

    onPhasesChange({
      ...phases,
      [activePhase]: {
        ...phases[activePhase],
        elements: [...phases[activePhase].elements, element],
      },
    });

    // Brief visual feedback: highlight the button for 600 ms.
    setJustAdded(kind);
    setTimeout(() => setJustAdded(null), 600);
  }

  return (
    <div className="space-y-4">
      {/* ── Color presets ── */}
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

      {/* ── Shape grid ── */}
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
          Shapes
        </p>
        <div className="grid grid-cols-2 gap-2">
          {SHAPES.map(({ kind, label }) => (
            <button
              key={kind}
              onClick={() => addShape(kind)}
              title={`Add ${label}`}
              className={[
                "flex flex-col items-center gap-1.5 rounded-lg border px-2 py-3 text-xs font-medium transition-all",
                justAdded === kind
                  ? "border-blue-500 bg-blue-500/10 text-blue-300 scale-95"
                  : "border-zinc-700 text-zinc-300 hover:border-zinc-500 hover:bg-zinc-800",
              ].join(" ")}
            >
              <ShapeIcon kind={kind} fill={selectedColor.fill} />
              {label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-zinc-600">
          Click a shape to add it to the canvas.
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shape preview icons — filled with the selected color
// ---------------------------------------------------------------------------

interface ShapeIconProps {
  kind: ShapeKind;
  fill: string;
}

function ShapeIcon({ kind, fill }: ShapeIconProps) {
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
    case "line":
      return (
        <svg width="34" height="10" viewBox="0 0 34 10" aria-hidden>
          <line
            x1="1"
            y1="5"
            x2="33"
            y2="5"
            stroke={fill}
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

// ===========================================================================
// Text panel
// ===========================================================================

// Four preset text styles — each maps to a distinct TextElement configuration.
const TEXT_STYLES: {
  label: string;
  preview: string;    // text shown inside the preview "A" area
  fontSize: number;
  fontWeight: "bold" | "normal";
  width: number;
  height: number;
  defaultText: string;
}[] = [
  { label: "Heading",     preview: "Aa", fontSize: 28, fontWeight: "bold",   width: 240, height: 44, defaultText: "Heading"     },
  { label: "Subheading",  preview: "Aa", fontSize: 20, fontWeight: "bold",   width: 200, height: 36, defaultText: "Subheading"  },
  { label: "Body text",   preview: "Aa", fontSize: 16, fontWeight: "normal", width: 200, height: 32, defaultText: "Body text"   },
  { label: "Caption",     preview: "Aa", fontSize: 12, fontWeight: "normal", width: 160, height: 24, defaultText: "Caption"     },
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

  return (
    <div className="space-y-3">
      <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
        Text styles
      </p>

      <div className="space-y-1.5">
        {TEXT_STYLES.map((style) => (
          <button
            key={style.label}
            onClick={() => addText(style)}
            title={`Add ${style.label} (${style.fontSize}px)`}
            className="flex w-full items-center gap-3 rounded-lg border border-zinc-700 px-2.5 py-2 text-left hover:border-zinc-500 hover:bg-zinc-800"
          >
            {/* Size preview */}
            <span
              className="w-8 shrink-0 text-center text-white leading-none"
              style={{ fontSize: Math.min(style.fontSize, 22), fontWeight: style.fontWeight }}
              aria-hidden
            >
              {style.preview}
            </span>
            {/* Label + meta */}
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-zinc-300">{style.label}</p>
              <p className="text-[10px] text-zinc-600">
                {style.fontSize}px · {style.fontWeight}
              </p>
            </div>
          </button>
        ))}
      </div>

      <p className="text-xs text-zinc-500">
        Click a style to add it to the canvas.
      </p>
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
