"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getProblemSetProblemDoc } from "@/lib/firebase/firestore-problem-sets";
import { ProblemStatementPanel } from "@/components/problems-new/ProblemStatementPanel";
import type { ProblemSetProblem } from "@/types/problem-set";

export default function ProblemNewDetailPage() {
  const params = useParams();
  const problemSetId = typeof params.problemSetId === "string" ? params.problemSetId : "";
  const taskId = typeof params.taskId === "string" ? params.taskId : "";
  const problemId = problemSetId && taskId ? `${problemSetId}__${taskId}` : "";

  const [problem, setProblem] = useState<(ProblemSetProblem & { id: string }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!problemId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    getProblemSetProblemDoc(problemId)
      .then((p) => {
        if (!cancelled) setProblem(p);
      })
      .catch((err) => {
        if (!cancelled) setError((err as Error).message ?? "Failed to load problem");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [problemId]);

  if (loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  if (error || !problem) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <h1 className="text-xl font-semibold text-white">
          {error ? "Error loading problem" : "Problem not found"}
        </h1>
        {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
        <Link
          href="/dashboard"
          className="mt-4 inline-block text-blue-400 hover:underline"
        >
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col bg-zinc-950 lg:flex-row">
      {/* Left panel: problem statement */}
      <div className="flex-1 overflow-y-auto border-b border-zinc-800 lg:max-w-[50%] lg:border-b-0 lg:border-r">
        <ProblemStatementPanel problem={problem} />
      </div>

      {/* Right panel: editor placeholder (Phase 19) */}
      <div className="flex-1 lg:max-w-[50%]">
        <div className="flex h-full min-h-[40vh] items-center justify-center text-sm text-zinc-600">
          Code editor — coming soon
        </div>
      </div>
    </div>
  );
}
