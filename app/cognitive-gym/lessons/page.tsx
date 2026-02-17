"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Timestamp } from "firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import {
  getFrameworkLessonsByUser,
  createFrameworkLesson,
  updateFrameworkLesson,
  deleteFrameworkLesson,
} from "@/lib/firebase/firestore-framework-lessons";
import { getFrameworksWithPhases } from "@/lib/cognitive-gym/data";
import { createEmptyBlock, PROBLEM_DEFINITION_PHASE_KEY } from "@/types/framework-lesson";
import type { FrameworkLesson } from "@/types/framework-lesson";

function formatUpdatedAt(ts: Timestamp | null | undefined): string {
  if (!ts) return "";
  const date = ts.toDate();
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 60) return "just now";
  const mins = Math.floor(diff / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
}

export default function FrameworkLessonsListPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [lessons, setLessons] = useState<FrameworkLesson[]>([]);
  const [fetching, setFetching] = useState(true);
  const [creating, setCreating] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [actionLoading, setActionLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    getFrameworkLessonsByUser(user.uid)
      .then(setLessons)
      .catch(console.error)
      .finally(() => setFetching(false));
  }, [user, loading, router]);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll() {
    if (lessons.length === 0) return;
    setSelectedIds(new Set(lessons.map((l) => l.id!).filter(Boolean)));
  }

  function clearSelection() {
    setSelectedIds(new Set());
    setDeleteConfirm(false);
  }

  async function handleMoveUp() {
    if (selectedIds.size !== 1 || !user || actionLoading) return;
    const id = Array.from(selectedIds)[0];
    const idx = lessons.findIndex((l) => l.id === id);
    if (idx <= 0) return;
    const above = lessons[idx - 1];
    const current = lessons[idx];
    const orderA = above.order ?? (above.updatedAt?.toMillis?.() ?? 0);
    const orderB = current.order ?? (current.updatedAt?.toMillis?.() ?? 0);
    setActionLoading(true);
    try {
      await Promise.all([
        updateFrameworkLesson(above.id!, { order: orderB }),
        updateFrameworkLesson(current.id!, { order: orderA }),
      ]);
      const next = [...lessons];
      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
      setLessons(next);
      setSelectedIds(new Set([above.id!]));
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleMoveDown() {
    if (selectedIds.size !== 1 || !user || actionLoading) return;
    const id = Array.from(selectedIds)[0];
    const idx = lessons.findIndex((l) => l.id === id);
    if (idx < 0 || idx >= lessons.length - 1) return;
    const below = lessons[idx + 1];
    const current = lessons[idx];
    const orderA = current.order ?? (current.updatedAt?.toMillis?.() ?? 0);
    const orderB = below.order ?? (below.updatedAt?.toMillis?.() ?? 0);
    setActionLoading(true);
    try {
      await Promise.all([
        updateFrameworkLesson(current.id!, { order: orderB }),
        updateFrameworkLesson(below.id!, { order: orderA }),
      ]);
      const next = [...lessons];
      [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
      setLessons(next);
      setSelectedIds(new Set([below.id!]));
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDelete() {
    if (selectedIds.size === 0 || !user || actionLoading) return;
    if (!deleteConfirm) {
      setDeleteConfirm(true);
      return;
    }
    setActionLoading(true);
    try {
      await Promise.all(Array.from(selectedIds).map((id) => deleteFrameworkLesson(id)));
      setLessons((prev) => prev.filter((l) => !selectedIds.has(l.id!)));
      setSelectedIds(new Set());
      setDeleteConfirm(false);
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleNewLesson(frameworkId: string) {
    if (!user || creating) return;
    setCreating(true);
    try {
      const frameworksWithPhases = getFrameworksWithPhases();
      const framework = frameworksWithPhases.find((f) => f.id === frameworkId);
      const phases: Record<string, { type: "markdown"; id: string; content: string }[]> = {};
      phases[PROBLEM_DEFINITION_PHASE_KEY] = [createEmptyBlock("markdown", { content: "" }) as { type: "markdown"; id: string; content: string }];
      if (framework?.phases) {
        framework.phases.forEach((_, i) => {
          phases[String(i)] = [createEmptyBlock("markdown", { content: "" }) as { type: "markdown"; id: string; content: string }];
        });
      }
      const id = await createFrameworkLesson({
        userId: user.uid,
        frameworkId,
        title: framework ? `Untitled: ${framework.title}` : "Untitled lesson",
        type: "framework_lesson",
        phases,
      });
      router.push(`/cognitive-gym/lessons/${id}`);
    } catch (err) {
      console.error("Failed to create lesson", err);
      setCreating(false);
    }
  }

  if (loading || fetching) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <p className="text-zinc-400">Loading…</p>
      </div>
    );
  }

  const frameworksWithPhases = getFrameworksWithPhases();

  return (
    <div className="min-h-screen bg-black">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Link
          href="/cognitive-gym"
          className="mb-6 inline-block text-sm text-amber-200/80 hover:text-amber-100"
        >
          ← Cognitive Gym
        </Link>
        <h1 className="text-2xl font-bold text-amber-100">My lessons</h1>
        <p className="mt-2 text-zinc-400">
          Create a lesson using a framework. Each phase becomes a tab; write content in blocks (text, formula, image, graph).
        </p>

        <section className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-amber-100/90">Your lessons</h2>
            {lessons.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={selectAll}
                  className="rounded border border-zinc-600 px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-800"
                >
                  Select all
                </button>
                {selectedIds.size > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="rounded border border-zinc-600 px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-800"
                    >
                      Clear
                    </button>
                    {selectedIds.size === 1 && (
                      <>
                        <button
                          type="button"
                          onClick={handleMoveUp}
                          disabled={actionLoading || lessons.findIndex((l) => l.id === Array.from(selectedIds)[0]) <= 0}
                          className="rounded border border-zinc-600 px-2 py-1 text-xs text-zinc-300 hover:bg-zinc-800 disabled:opacity-50"
                        >
                          Move up
                        </button>
                        <button
                          type="button"
                          onClick={handleMoveDown}
                          disabled={actionLoading || lessons.findIndex((l) => l.id === Array.from(selectedIds)[0]) >= lessons.length - 1}
                          className="rounded border border-zinc-600 px-2 py-1 text-xs text-zinc-300 hover:bg-zinc-800 disabled:opacity-50"
                        >
                          Move down
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={handleDelete}
                      className="rounded border border-red-900/60 px-2 py-1 text-xs text-red-400 hover:bg-red-950/50 disabled:opacity-50"
                    >
                      {deleteConfirm ? "Confirm delete?" : "Delete"}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          {lessons.length === 0 ? (
            <div className="mt-4 rounded-xl border border-amber-900/50 bg-zinc-950 p-8 text-center">
              <p className="text-zinc-500">No lessons yet.</p>
              <p className="mt-2 text-sm text-zinc-500">
                Pick a framework below to create your first lesson.
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {lessons.map((lesson) => (
                <li key={lesson.id} className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(lesson.id!)}
                    onChange={() => toggleSelect(lesson.id!)}
                    className="h-4 w-4 rounded border-zinc-600 bg-zinc-900 text-amber-600 focus:ring-amber-500"
                  />
                  <Link
                    href={`/cognitive-gym/lessons/${lesson.id}`}
                    className="min-w-0 flex-1 rounded-xl border border-amber-900/50 bg-zinc-950 p-4 transition-colors hover:border-amber-700/60 hover:bg-zinc-900/80"
                  >
                    <p className="font-medium text-amber-100">{lesson.title}</p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {lesson.updatedAt
                        ? `Updated ${formatUpdatedAt(lesson.updatedAt)}`
                        : "Framework lesson"}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-10">
          <h2 className="text-lg font-semibold text-amber-100/90">New lesson</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Choose a framework. Each phase will be a tab in the editor.
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {frameworksWithPhases.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => handleNewLesson(f.id)}
                  disabled={creating}
                  className="w-full rounded-xl border border-amber-900/50 bg-zinc-950 p-4 text-left transition-colors hover:border-amber-700/60 hover:bg-zinc-900/80 disabled:opacity-50"
                >
                  <span className="font-medium text-amber-100">{f.title}</span>
                  <span className="mt-1 block text-xs text-zinc-500">
                    {f.phases?.length ?? 0} phases
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
