"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { getAllProblemSetProblems } from "@/lib/firebase/firestore-problem-sets";
import type { ProblemSetProblem } from "@/types/problem-set";

type DifficultyFilter = "all" | "easy" | "medium" | "hard";

const DIFFICULTY_BADGE: Record<string, string> = {
  easy: "text-green-400 bg-green-400/10",
  medium: "text-yellow-400 bg-yellow-400/10",
  hard: "text-red-400 bg-red-400/10",
};

export function ProblemsNewTabContent() {
  const [problems, setProblems] = useState<(ProblemSetProblem & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>("all");

  useEffect(() => {
    getAllProblemSetProblems()
      .then(setProblems)
      .catch((err) => setError((err as Error).message ?? "Failed to load problems"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (difficultyFilter === "all") return problems;
    return problems.filter((p) => p.difficulty === difficultyFilter);
  }, [problems, difficultyFilter]);

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-zinc-400">Loading problems...</div>
    );
  }

  if (error) {
    return (
      <div className="py-12 text-center text-sm text-red-400">Error: {error}</div>
    );
  }

  if (problems.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
        <h2 className="text-lg font-semibold text-white">No problems loaded yet</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Run the load script to sync problems from GitHub.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Difficulty filter */}
      <div className="flex gap-2">
        {(["all", "easy", "medium", "hard"] as DifficultyFilter[]).map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDifficultyFilter(d)}
            className={`rounded-md px-3 py-1 text-sm font-medium transition-colors ${
              difficultyFilter === d
                ? "bg-zinc-700 text-white"
                : "text-zinc-400 hover:text-zinc-300"
            }`}
          >
            {d.charAt(0).toUpperCase() + d.slice(1)}
          </button>
        ))}
      </div>

      {/* Problem table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-900">
              <th className="px-4 py-3 text-left font-medium text-zinc-400">#</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-400">Title</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-400">Difficulty</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-400">Category</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((problem, index) => (
              <tr
                key={problem.id}
                className="border-b border-zinc-800/50 bg-zinc-900/50 transition-colors hover:bg-zinc-800/50 last:border-0"
              >
                <td className="px-4 py-3 text-zinc-500">{index + 1}</td>
                <td className="px-4 py-3">
                  <Link
                    href={`/problems-new/${problem.problemSetId}/${problem.taskId}`}
                    className="font-medium text-blue-400 hover:text-blue-300 hover:underline"
                  >
                    {problem.title}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                      DIFFICULTY_BADGE[problem.difficulty] ?? "text-zinc-400 bg-zinc-400/10"
                    }`}
                  >
                    {problem.difficulty.charAt(0).toUpperCase() + problem.difficulty.slice(1)}
                  </span>
                </td>
                <td className="px-4 py-3 text-zinc-400">
                  {problem.category.join(", ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <p className="py-8 text-center text-sm text-zinc-500">
            No problems match this filter.
          </p>
        )}
      </div>
    </div>
  );
}
