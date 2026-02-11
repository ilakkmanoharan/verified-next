"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { getDesignThinkingTask } from "@/lib/firebase/firestore-design-thinking";
import { DesignThinkingWorkspace } from "@/components/design-thinking/DesignThinkingWorkspace";
import type { DesignThinkingTask } from "@/types/design-thinking";

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function DesignThinkingWorkspacePage() {
  const { user, loading: authLoading } = useAuth();
  const { taskId } = useParams<{ taskId: string }>();
  const router = useRouter();

  const [task, setTask] = useState<DesignThinkingTask | null>(null);
  const [fetching, setFetching] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  // Incrementing this counter re-runs the fetch effect (retry mechanism).
  const [fetchAttempt, setFetchAttempt] = useState(0);
  // Prevents the loading skeleton from briefly flickering after a redirect.
  const redirectingRef = useRef(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!taskId) return;

    // Reset states before each attempt.
    setFetching(true);
    setNotFound(false);
    setFetchError(null);
    redirectingRef.current = false;

    getDesignThinkingTask(taskId)
      .then((t) => {
        if (!t) {
          setNotFound(true);
        } else if (t.userId !== user.uid) {
          // Not the owner — redirect silently; keep loading state until gone.
          redirectingRef.current = true;
          router.replace("/design-thinking");
        } else {
          setTask(t);
        }
      })
      .catch((err: unknown) => {
        console.error("Failed to load workspace:", err);
        setFetchError(
          "Could not load this workspace. It may have been deleted or you may not have access."
        );
      })
      .finally(() => {
        // Don't clear the loading state while a redirect is in flight —
        // it avoids a momentary blank render before navigation completes.
        if (!redirectingRef.current) {
          setFetching(false);
        }
      });
  // fetchAttempt is intentionally in deps so the retry button re-runs the effect.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading, taskId, router, fetchAttempt]);

  // ---------------------------------------------------------------------------
  // Loading
  // ---------------------------------------------------------------------------

  if (authLoading || fetching) {
    return <WorkspaceSkeleton />;
  }

  // ---------------------------------------------------------------------------
  // Not found / error
  // ---------------------------------------------------------------------------

  if (notFound || fetchError) {
    return (
      <ErrorScreen
        heading={notFound ? "Workspace not found" : "Could not load workspace"}
        body={
          fetchError ??
          "This workspace doesn't exist or the link may be incorrect."
        }
        showRetry={!!fetchError}
        onRetry={() => setFetchAttempt((n) => n + 1)}
        onBack={() => router.push("/design-thinking")}
      />
    );
  }

  // Still redirecting (non-owner case) — render nothing while router finishes.
  if (!task) return null;

  return <DesignThinkingWorkspace initialTask={task} />;
}

// ---------------------------------------------------------------------------
// Workspace skeleton — shown while auth + Firestore load is in progress.
// Mirrors the three-region workspace layout so the transition feels smooth.
// ---------------------------------------------------------------------------

function WorkspaceSkeleton() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-zinc-950">
      {/* Top bar */}
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-zinc-800 bg-zinc-900 px-3">
        <div className="h-6 w-6 animate-pulse rounded bg-zinc-800" />
        <div className="h-5 w-14 animate-pulse rounded bg-zinc-800" />
        <div className="h-5 w-16 animate-pulse rounded bg-zinc-800" />
        <div className="flex flex-1 justify-center">
          <div className="h-5 w-48 animate-pulse rounded bg-zinc-800" />
        </div>
        <div className="h-5 w-20 animate-pulse rounded bg-zinc-800" />
        <div className="h-7 w-14 animate-pulse rounded bg-zinc-800" />
      </div>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar skeleton */}
        <div className="w-56 shrink-0 border-r border-zinc-800 bg-zinc-900 p-3">
          {/* Tab strip */}
          <div className="mb-3 flex gap-1 border-b border-zinc-800 pb-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-4 flex-1 animate-pulse rounded bg-zinc-800" />
            ))}
          </div>
          {/* Sidebar content */}
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-10 animate-pulse rounded-lg bg-zinc-800"
                style={{ opacity: 1 - i * 0.12 }}
              />
            ))}
          </div>
        </div>

        {/* Main area skeleton */}
        <div className="flex flex-1 flex-col overflow-hidden bg-zinc-950">
          {/* Phase tab strip */}
          <div className="flex h-12 shrink-0 items-center gap-4 border-b border-zinc-800 bg-zinc-900/60 px-5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-4 w-20 animate-pulse rounded bg-zinc-800" />
            ))}
          </div>
          {/* Phase info banner */}
          <div className="shrink-0 border-b border-zinc-800 bg-zinc-900/40 px-6 py-4 space-y-2">
            <div className="h-5 w-40 animate-pulse rounded bg-zinc-800" />
            <div className="h-3 w-full animate-pulse rounded bg-zinc-800" />
            <div className="h-3 w-3/4 animate-pulse rounded bg-zinc-800" />
          </div>
          {/* Canvas area */}
          <div className="flex-1 p-8">
            <div className="mx-auto h-full max-w-5xl animate-pulse rounded-xl bg-zinc-900/40 border border-zinc-800" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Error / not-found screen
// ---------------------------------------------------------------------------

interface ErrorScreenProps {
  heading: string;
  body: string;
  showRetry: boolean;
  onRetry: () => void;
  onBack: () => void;
}

function ErrorScreen({ heading, body, showRetry, onRetry, onBack }: ErrorScreenProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4">
      <div className="w-full max-w-sm rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
        {/* Icon */}
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-zinc-800">
          <svg
            width="22"
            height="22"
            viewBox="0 0 20 20"
            fill="none"
            className="text-zinc-400"
          >
            <path
              d="M10 3a7 7 0 1 0 0 14A7 7 0 0 0 10 3zm0 4v4m0 2.5v.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <h2 className="text-base font-semibold text-white">{heading}</h2>
        <p className="mt-2 text-sm text-zinc-400">{body}</p>

        <div className="mt-6 flex flex-col gap-2">
          {showRetry && (
            <button
              onClick={onRetry}
              className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Try again
            </button>
          )}
          <button
            onClick={onBack}
            className="w-full rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
          >
            Back to Design Thinking
          </button>
        </div>
      </div>
    </div>
  );
}
