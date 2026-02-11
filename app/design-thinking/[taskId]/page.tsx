"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/firebase/auth";
import { getDesignThinkingTask, updateDesignThinkingTask } from "@/lib/firebase/firestore";
import type { DesignThinkingTask } from "@/types/design-thinking";
import { DesignThinkingWorkspace } from "@/components/design-thinking/DesignThinkingWorkspace";

export default function DesignThinkingWorkspacePage() {
  const params = useParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [task, setTask] = useState<(DesignThinkingTask & { id: string }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const taskId = params.taskId as string;

  useEffect(() => {
    async function loadTask() {
      if (authLoading) return;

      if (!user) {
        router.push("/login");
        return;
      }

      try {
        const taskData = await getDesignThinkingTask(taskId);
        if (!taskData) {
          setError("Task not found");
          return;
        }

        if (taskData.userId !== user.uid) {
          setError("You don't have permission to view this task");
          return;
        }

        setTask(taskData);
      } catch (err) {
        console.error("Failed to load task:", err);
        setError("Failed to load task");
      } finally {
        setLoading(false);
      }
    }

    loadTask();
  }, [user, authLoading, taskId, router]);

  if (authLoading || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950">
        <div className="text-zinc-400">Loading workspace...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950">
        <div className="text-center">
          <div className="text-red-400">{error}</div>
          <button
            onClick={() => router.push("/dashboard")}
            className="mt-4 rounded-lg border border-zinc-600 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!task) {
    return null;
  }

  const handleTaskUpdate = async (updates: Partial<DesignThinkingTask>): Promise<void> => {
    try {
      await updateDesignThinkingTask(taskId, updates);
      setTask((prevTask) => (prevTask ? { ...prevTask, ...updates } : prevTask));
    } catch (err) {
      console.error("Failed to update task:", err);
      throw err; // Re-throw to let the workspace component handle the error
    }
  };

  return <DesignThinkingWorkspace task={task} onTaskUpdate={handleTaskUpdate} />;
}
