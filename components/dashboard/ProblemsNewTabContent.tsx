"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getAllProblemSetProblems } from "@/lib/firebase/firestore";
import type { ProblemSetProblem } from "@/types/problemSet";

const DIFFICULTY_COLORS: Record<string, string> = {
  easy: "text-green-400",
  medium: "text-yellow-400",
  hard: "text-red-400",
};

type DifficultyFilter = "all" | "easy" | "medium" | "hard";

export function ProblemsNewTabContent() {
  const [problems, setProblems] = useState<(ProblemSetProblem & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("all");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const all = await getAllProblemSetProblems();
        if (!cancelled) {
          setProblems(all);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to load problems");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, []);

  const filtered = difficulty === "all"
    ? problems
    : problems.filter((p) => p.difficulty === difficulty);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-white">Problems (new)</h2>
        <div className="flex gap-1">
          {(["all", "easy", "medium", "hard"] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDifficulty(d)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                difficulty === d
                  ? "bg-zinc-700 text-white"
                  : "text-zinc-400 hover:text-zinc-300"
              }`}
            >
              {d === "all" ? "All" : d.charAt(0).toUpperCase() + d.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-800 bg-red-950/30 p-6 text-center">
          <p className="text-sm text-red-300">{error}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-700 bg-zinc-800/30 p-8 text-center">
          <p className="text-sm text-zinc-500">
            {problems.length === 0
              ? "No problems loaded yet. Run the load script to sync from GitHub."
              : "No problems match the selected filter."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-900/80">
              <tr>
                <th className="px-4 py-3 font-medium text-zinc-400 w-10">#</th>
                <th className="px-4 py-3 font-medium text-zinc-400">Title</th>
                <th className="px-4 py-3 font-medium text-zinc-400 w-24">Difficulty</th>
                <th className="px-4 py-3 font-medium text-zinc-400">Category</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {filtered.map((problem, idx) => (
                <tr
                  key={problem.id}
                  className="transition-colors hover:bg-zinc-800/50"
                >
                  <td className="px-4 py-3 text-zinc-500">{idx + 1}</td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/problems-new/${problem.problemSetId}/${problem.taskId}`}
                      className="font-medium text-white hover:text-blue-400 transition-colors"
                    >
                      {problem.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium capitalize ${DIFFICULTY_COLORS[problem.difficulty] ?? "text-zinc-400"}`}>
                      {problem.difficulty}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {problem.category.map((cat) => (
                        <span
                          key={cat}
                          className="rounded bg-zinc-800 px-2 py-0.5 text-xs text-zinc-400"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
