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

  // Load task from Firestore by taskId
  const loadTask = async () => {
    // Wait for auth to complete
    if (authLoading) return;

    // Redirect to login if not authenticated
    if (!user) {
      router.push("/login");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Fetch task from Firestore
      const taskData = await getDesignThinkingTask(taskId);

      // Check if task exists
      if (!taskData) {
        setError("Task not found. It may have been deleted or the ID is incorrect.");
        setLoading(false);
        return;
      }

      // Verify user owns this task
      if (taskData.userId !== user.uid) {
        setError("You don't have permission to view this task. Only the task owner can access it.");
        setLoading(false);
        return;
      }

      // Verify task has required structure (title and phases)
      if (!taskData.title) {
        console.warn("Task loaded without title, setting default");
        taskData.title = "Untitled design";
      }

      if (!taskData.phases) {
        console.warn("Task loaded without phases, initializing empty phases");
        taskData.phases = {
          empathize: { elements: [] },
          define: { elements: [] },
          ideate: { elements: [] },
          prototype: { elements: [] },
          test: { elements: [] },
        };
      }

      // Set task state - this will populate title and phases in workspace
      setTask(taskData);
      console.log("Task loaded successfully:", {
        id: taskData.id,
        title: taskData.title,
        phaseCount: Object.keys(taskData.phases).length,
      });
    } catch (err) {
      console.error("Failed to load task:", err);
      setError("Failed to load task. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTask();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading, taskId, router]);

  // Loading state
  if (authLoading || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950">
        <div className="text-center">
          <svg
            className="mx-auto h-12 w-12 animate-spin text-blue-400"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <p className="mt-4 text-zinc-400">Loading workspace...</p>
          <p className="mt-2 text-sm text-zinc-500">Task ID: {taskId}</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950">
        <div className="text-center">
          <svg
            className="mx-auto h-16 w-16 text-red-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <h2 className="mt-4 text-xl font-semibold text-white">Unable to Load Task</h2>
          <p className="mt-2 text-zinc-400">{error}</p>
          <div className="mt-6 flex justify-center gap-4">
            <button
              onClick={loadTask}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Retry
            </button>
            <button
              onClick={() => router.push("/dashboard")}
              className="rounded-lg border border-zinc-600 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
            >
              Back to Dashboard
            </button>
          </div>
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
