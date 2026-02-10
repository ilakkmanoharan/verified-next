"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getProblemSetProblemDoc } from "@/lib/firebase/firestore";
import { MarkdownRenderer } from "@/components/problems-new/MarkdownRenderer";
import type { ProblemSetProblem } from "@/types/problemSet";

export default function ProblemNewDetailPage() {
  const params = useParams();
  const problemSetId = typeof params.problemSetId === "string" ? params.problemSetId : "";
  const taskId = typeof params.taskId === "string" ? params.taskId : "";
  const docId = `${problemSetId}__${taskId}`;

  const [problem, setProblem] = useState<ProblemSetProblem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!problemSetId || !taskId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    getProblemSetProblemDoc(docId)
      .then((p) => {
        if (!cancelled) setProblem(p);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [docId, problemSetId, taskId]);

  if (loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <h1 className="text-xl font-semibold text-white">Problem not found</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Could not find problem &quot;{taskId}&quot; in set &quot;{problemSetId}&quot;.
        </p>
        <Link href="/dashboard" className="mt-4 inline-block text-blue-400 hover:underline">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const difficultyColor =
    problem.difficulty === "easy"
      ? "text-green-400"
      : problem.difficulty === "medium"
        ? "text-yellow-400"
        : "text-red-400";

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col bg-zinc-950 lg:flex-row">
      {/* Left panel: problem statement */}
      <div className="flex-1 overflow-y-auto border-b border-zinc-800 lg:max-w-[50%] lg:border-b-0 lg:border-r">
        <div className="p-6">
          <div className="mb-4">
            <h1 className="text-2xl font-bold text-white">{problem.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span className={`text-sm font-medium capitalize ${difficultyColor}`}>
                {problem.difficulty}
              </span>
              {problem.category.map((cat) => (
                <span
                  key={cat}
                  className="rounded bg-zinc-800 px-2 py-0.5 text-xs text-zinc-400"
                >
                  {cat}
                </span>
              ))}
              {problem.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded bg-zinc-800/50 px-2 py-0.5 text-xs text-zinc-500"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
          <MarkdownRenderer content={problem.problemMarkdown} />
        </div>
      </div>

      {/* Right panel: editor placeholder (Phase 19) */}
      <div className="flex-1 lg:max-w-[50%]">
        <div className="flex h-full items-center justify-center p-6">
          <div className="text-center">
            <p className="text-zinc-400">Code editor</p>
            <p className="mt-1 text-sm text-zinc-600">Coming in Phase 19</p>
          </div>
        </div>
      </div>
    </div>
  );
}
