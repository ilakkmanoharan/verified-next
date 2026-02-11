"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Timestamp } from "firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { getDesignThinkingTasksByUser, createDesignThinkingTask } from "@/lib/firebase/firestore-design-thinking";
import { emptyPhaseMap } from "@/types/design-thinking";
import type { DesignThinkingTask } from "@/types/design-thinking";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatUpdatedAt(ts: Timestamp | null | undefined): string {
  if (!ts) return "";
  const date = ts.toDate();
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return "just now";
  const mins = Math.floor(diffSeconds / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
}

export default function DesignThinkingListPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [tasks, setTasks] = useState<DesignThinkingTask[]>([]);
  const [fetching, setFetching] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    getDesignThinkingTasksByUser(user.uid)
      .then(setTasks)
      .catch(console.error)
      .finally(() => setFetching(false));
  }, [user, loading, router]);

  async function handleNew() {
    if (!user || creating) return;
    setCreating(true);
    try {
      const id = await createDesignThinkingTask({
        userId: user.uid,
        title: "Untitled design",
        type: "design_thinking",
        phases: emptyPhaseMap(),
      });
      router.push(`/design-thinking/${id}`);
    } catch (err) {
      console.error("Failed to create task", err);
      setCreating(false);
    }
  }

  if (loading || fetching) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-zinc-400">Loading…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Design Thinking</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Your five-phase design thinking workspaces
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/" className="text-sm text-zinc-400 hover:text-white">
            ← Dashboard
          </Link>
          <button
            onClick={handleNew}
            disabled={creating}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {creating ? "Creating…" : "+ New workspace"}
          </button>
        </div>
      </div>

      <div className="mt-8">
        {tasks.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-12 text-center">
            <p className="text-zinc-400">No workspaces yet.</p>
            <button
              onClick={handleNew}
              disabled={creating}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {creating ? "Creating…" : "Create your first workspace"}
            </button>
          </div>
        ) : (
          <ul className="space-y-3">
            {tasks.map((task) => (
              <li key={task.id}>
                <Link
                  href={`/design-thinking/${task.id}`}
                  className="group flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 transition-colors hover:bg-zinc-900"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-white">{task.title}</p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {task.updatedAt
                        ? `Updated ${formatUpdatedAt(task.updatedAt)}`
                        : "Design Thinking workspace"}
                    </p>
                  </div>
                  <span className="ml-4 shrink-0 text-sm text-zinc-500 group-hover:text-zinc-300">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
