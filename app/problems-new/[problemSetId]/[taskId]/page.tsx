"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getProblemSetProblemDoc } from "@/lib/firebase/firestore";
import { MarkdownRenderer } from "@/components/problems-new/MarkdownRenderer";
import { ProblemNewEditorPanel } from "@/components/problems-new/ProblemNewEditorPanel";
import type { ProblemSetProblem } from "@/types/problemSet";

export default function ProblemNewDetailPage() {
  const params = useParams();
  const problemSetId = typeof params.problemSetId === "string" ? params.problemSetId : "";
  const taskId = typeof params.taskId === "string" ? params.taskId : "";
  const docId = `${problemSetId}__${taskId}`;

  const [problem, setProblem] = useState<ProblemSetProblem | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"problem" | "tutorial">("problem");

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

  const hasTutorial = !!problem.tutorialMarkdown;

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col bg-zinc-950 lg:flex-row">
      {/* Left panel: problem statement / tutorial */}
      <div className="flex flex-1 flex-col overflow-hidden border-b border-zinc-800 lg:max-w-[50%] lg:border-b-0 lg:border-r">
        {/* Tabs */}
        <div className="flex shrink-0 gap-1 border-b border-zinc-800 px-4 pt-3">
          <button
            type="button"
            onClick={() => setActiveTab("problem")}
            className={`rounded-t px-3 py-1.5 text-sm font-medium transition-colors ${
              activeTab === "problem"
                ? "bg-zinc-800 text-white"
                : "text-zinc-400 hover:text-zinc-300"
            }`}
          >
            Problem
          </button>
          {hasTutorial && (
            <button
              type="button"
              onClick={() => setActiveTab("tutorial")}
              className={`rounded-t px-3 py-1.5 text-sm font-medium transition-colors ${
                activeTab === "tutorial"
                  ? "bg-zinc-800 text-white"
                  : "text-zinc-400 hover:text-zinc-300"
              }`}
            >
              Tutorial
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === "problem" ? (
            <>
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
            </>
          ) : (
            <MarkdownRenderer content={problem.tutorialMarkdown!} />
          )}
        </div>
      </div>

      {/* Right panel: code editor */}
      <div className="flex-1 lg:max-w-[50%]">
        <ProblemNewEditorPanel problemId={docId} />
      </div>
    </div>
  );
}
