"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import {
  updateFrameworkLesson,
} from "@/lib/firebase/firestore-framework-lessons";
import type { FrameworkLesson } from "@/types/framework-lesson";
import type { CognitiveFramework } from "@/lib/cognitive-gym/data";
import {
  createEmptyBlock,
  normalizeToSimplifiedBlocks,
  PROBLEM_DEFINITION_PHASE_KEY,
  type LessonBlock,
  type PhaseContentMap,
  type SimplifiedBlock,
} from "@/types/framework-lesson";
import { BlockMarkdown } from "./BlockMarkdown";
import { BlockImage } from "./BlockImage";
import { BlockGraph } from "./BlockGraph";

type SaveStatus = "saved" | "saving" | "unsaved";

interface Props {
  lesson: FrameworkLesson;
  framework: CognitiveFramework;
  onBack: () => void;
}

function normalizePhases(phases: PhaseContentMap, phaseCount: number): PhaseContentMap {
  const out: PhaseContentMap = {};
  const pdRaw = phases[PROBLEM_DEFINITION_PHASE_KEY];
  out[PROBLEM_DEFINITION_PHASE_KEY] = normalizeToSimplifiedBlocks(
    Array.isArray(pdRaw) ? pdRaw : []
  ) as LessonBlock[];
  for (let i = 0; i < phaseCount; i++) {
    const key = String(i);
    const arr = phases[key];
    const raw = Array.isArray(arr) ? arr : [];
    out[key] = normalizeToSimplifiedBlocks(raw) as LessonBlock[];
  }
  return out;
}

export function LessonEditor({ lesson, framework, onBack }: Props) {
  const lessonId = lesson.id!;
  const phaseCount = framework.phases?.length ?? 0;
  const phaseKeys = [PROBLEM_DEFINITION_PHASE_KEY, ...Array.from({ length: phaseCount }, (_, i) => String(i))];
  const phaseLabels = ["Problem definition", ...(framework.phases ?? [])];

  const [title, setTitle] = useState(lesson.title);
  const [phases, setPhases] = useState<PhaseContentMap>(() =>
    normalizePhases(lesson.phases ?? {}, phaseCount)
  );
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const addMenuRef = useRef<HTMLDivElement>(null);

  const phaseKey = phaseKeys[activeTabIndex] ?? PROBLEM_DEFINITION_PHASE_KEY;
  const blocks = phases[phaseKey] ?? [];

  const setPhaseBlocks = useCallback((key: string, next: LessonBlock[]) => {
    setPhases((prev) => ({ ...prev, [key]: next }));
    setSaveStatus("unsaved");
  }, []);

  const addBlock = useCallback(
    (afterIndex: number, block: SimplifiedBlock) => {
      const next = [...blocks];
      next.splice(afterIndex + 1, 0, block as LessonBlock);
      if (block.type === "image" || block.type === "graph") {
        next.splice(afterIndex + 2, 0, createEmptyBlock("markdown", { content: "" }) as LessonBlock);
      }
      setPhaseBlocks(phaseKey, next);
      setShowAddMenu(false);
    },
    [blocks, phaseKey, setPhaseBlocks]
  );

  const updateBlock = useCallback(
    (index: number, patch: Partial<LessonBlock>) => {
      const next = [...blocks];
      const b = next[index];
      if (!b) return;
      next[index] = { ...b, ...patch } as LessonBlock;
      setPhaseBlocks(phaseKey, next);
    },
    [blocks, phaseKey, setPhaseBlocks]
  );

  const removeBlock = useCallback(
    (index: number) => {
      const next = blocks.filter((_, i) => i !== index);
      setPhaseBlocks(phaseKey, next);
      setShowAddMenu(false);
    },
    [blocks, phaseKey, setPhaseBlocks]
  );

  const handleSave = useCallback(() => {
    setSaveStatus("saving");
    updateFrameworkLesson(lessonId, { title, phases })
      .then(() => setSaveStatus("saved"))
      .catch(() => setSaveStatus("unsaved"));
  }, [lessonId, title, phases]);

  useEffect(() => {
    if (!showAddMenu) return;
    const close = () => setShowAddMenu(false);
    const onMouseDown = (e: MouseEvent) => {
      if (addMenuRef.current?.contains(e.target as Node)) return;
      close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [showAddMenu]);

  // Debounced save
  useEffect(() => {
    if (saveStatus !== "unsaved") return;
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      setSaveStatus("saving");
      updateFrameworkLesson(lessonId, { title, phases })
        .then(() => {
          setSaveStatus("saved");
        })
        .catch(() => {
          setSaveStatus("unsaved");
        })
        .finally(() => {
          saveTimeoutRef.current = null;
        });
    }, 1500);
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [title, phases, saveStatus, lessonId]);

  const markdownBlockCount = blocks.filter((b) => b.type === "markdown").length;

  function renderBlock(block: LessonBlock, index: number) {
    const common = {
      onDelete: () => removeBlock(index),
    };
    switch (block.type) {
      case "markdown":
        return (
          <BlockMarkdown
            key={block.id}
            block={block}
            onChange={(content) => updateBlock(index, { content })}
            showDelete={markdownBlockCount > 1}
            {...common}
          />
        );
      case "image":
        return (
          <BlockImage
            key={block.id}
            block={block}
            onChange={(url, alt) => updateBlock(index, { url, alt })}
            userId={lesson.userId}
            lessonId={lessonId}
            {...common}
          />
        );
      case "graph":
        return (
          <BlockGraph
            key={block.id}
            block={block}
            onChange={(segments, width, height) =>
              updateBlock(index, { segments, width, height })
            }
            {...common}
          />
        );
      default:
        return null;
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-black">
      {/* Top bar: back, full-width title (no truncation), save status */}
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-zinc-800 bg-zinc-950 px-4 py-3">
        <button
          type="button"
          onClick={onBack}
          className="shrink-0 text-sm text-amber-200/80 hover:text-amber-100"
        >
          ← My lessons
        </button>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Lesson title"
          className="min-w-0 flex-1 rounded border-0 bg-transparent text-lg font-semibold text-white placeholder-zinc-500 focus:outline-none focus:ring-0"
        />
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={saveStatus === "saving"}
            className="rounded border border-zinc-600 px-2 py-1 text-xs font-medium text-zinc-300 hover:bg-zinc-800 disabled:opacity-50"
          >
            Save
          </button>
          <span className="text-xs text-zinc-500" title="Auto-saved when you pause typing">
            {saveStatus === "saving" && "Saving…"}
            {saveStatus === "saved" && "Saved"}
            {saveStatus === "unsaved" && "Unsaved"}
          </span>
        </div>
      </header>

      {/* Tabs: Problem definition first, then framework phases */}
      <div className="flex shrink-0 gap-1 border-b border-zinc-800 bg-zinc-900/60 px-4">
        {phaseLabels.map((label, i) => (
          <button
            key={phaseKeys[i]}
            type="button"
            onClick={() => setActiveTabIndex(i)}
            className={`border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
              i === activeTabIndex
                ? "border-amber-500 text-amber-100"
                : "border-transparent text-zinc-500 hover:text-zinc-300"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Toolbar: + Add (picture/graph) so content area stays clear */}
      <div className="relative flex shrink-0 items-center gap-2 border-b border-zinc-800 bg-zinc-950/80 px-4 py-2">
        <span className="text-xs text-zinc-500">{phaseLabels[activeTabIndex]}</span>
        <div className="h-4 w-px bg-zinc-700" />
        <div className="relative flex items-center gap-1" ref={addMenuRef}>
          <button
            type="button"
            onClick={() => setShowAddMenu(!showAddMenu)}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-zinc-600 px-3 py-1.5 text-sm text-zinc-400 hover:border-amber-600 hover:text-amber-400"
            aria-label="Add picture or graph"
          >
            <span className="text-base leading-none">+</span>
            <span>Add</span>
          </button>
          {showAddMenu && (
            <div className="absolute left-0 top-full z-20 mt-1 flex items-center gap-1 rounded-lg border border-zinc-600 bg-zinc-900 px-1 py-1 shadow-xl">
              <button
                type="button"
                onClick={() => setShowAddMenu(false)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-800 hover:text-white"
                aria-label="Cancel"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => addBlock(blocks.length - 1, createEmptyBlock("image", { url: "" }))}
                className="flex items-center gap-2 rounded px-2 py-1.5 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-amber-400"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Picture
              </button>
              <button
                type="button"
                onClick={() => addBlock(blocks.length - 1, createEmptyBlock("graph", { segments: [], width: 600, height: 400 }))}
                className="flex items-center gap-2 rounded px-2 py-1.5 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-amber-400"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                Graph paper
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Content: no + in flow so you can see full draft */}
      <main className="flex-1 overflow-y-auto px-4 py-8">
        <div className="mx-auto max-w-2xl">
          <p className="mb-4 text-sm text-zinc-500">
            Add a picture or graph from the toolbar above. Type freely below.
          </p>

          {blocks.map((block, index) => (
            <div key={block.id} className="relative">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">{renderBlock(block, index)}</div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
