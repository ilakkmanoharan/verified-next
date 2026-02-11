"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { getDesignThinkingTask } from "@/lib/firebase/firestore-design-thinking";
import { DesignThinkingWorkspace } from "@/components/design-thinking/DesignThinkingWorkspace";
import type { DesignThinkingTask } from "@/types/design-thinking";

export default function DesignThinkingWorkspacePage() {
  const { user, loading: authLoading } = useAuth();
  const { taskId } = useParams<{ taskId: string }>();
  const router = useRouter();

  const [task, setTask] = useState<DesignThinkingTask | null>(null);
  const [fetching, setFetching] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!taskId) return;

    getDesignThinkingTask(taskId)
      .then((t) => {
        if (!t) {
          setNotFound(true);
        } else if (t.userId !== user.uid) {
          // Accessing another user's task — redirect away.
          router.replace("/design-thinking");
        } else {
          setTask(t);
        }
      })
      .catch((err) => {
        console.error("Failed to load workspace:", err);
        setFetchError("Could not load this workspace. It may have been deleted or you may not have access.");
      })
      .finally(() => setFetching(false));
  }, [user, authLoading, taskId, router]);

  if (authLoading || fetching) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-zinc-400">Loading workspace…</p>
      </div>
    );
  }

  if (notFound || fetchError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <p className="text-zinc-300">
          {fetchError ?? "Workspace not found."}
        </p>
        <button
          onClick={() => router.push("/design-thinking")}
          className="rounded-lg border border-zinc-600 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
        >
          Back to Design Thinking
        </button>
      </div>
    );
  }

  if (!task) return null;

  return <DesignThinkingWorkspace initialTask={task} />;
}
