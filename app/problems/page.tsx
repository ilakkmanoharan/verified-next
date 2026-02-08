"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getAllProblems } from "@/lib/firebase/firestore";
import type { CodingProblem } from "@/types/problem";

function difficultyColor(d: string) {
  switch (d) {
    case "easy":
      return "text-green-400";
    case "medium":
      return "text-amber-400";
    case "hard":
      return "text-red-400";
    default:
      return "text-zinc-400";
  }
}

export default function ProblemListPage() {
  const [problems, setProblems] = useState<(CodingProblem & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getAllProblems()
      .then((list) => {
        if (!cancelled) setProblems(list);
      })
      .catch(() => {
        if (!cancelled) setProblems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Problem List</h1>
        <Link href="/" className="text-sm text-zinc-400 hover:text-white">
          ← Dashboard
        </Link>
      </div>
      {loading ? (
        <div className="mt-8 flex justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
        </div>
      ) : problems.length === 0 ? (
        <div className="mt-8 rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
          <p className="text-zinc-400">No problems yet. Run: npm run seed:problems</p>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-xl border border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-900/80">
              <tr>
                <th className="px-4 py-3 font-medium text-zinc-400">#</th>
                <th className="px-4 py-3 font-medium text-zinc-400">Title</th>
                <th className="px-4 py-3 font-medium text-zinc-400">Difficulty</th>
                <th className="px-4 py-3 font-medium text-zinc-400">Tags</th>
              </tr>
            </thead>
            <tbody>
              {problems.map((p, i) => (
                <tr
                  key={p.id}
                  className="border-b border-zinc-800/80 transition-colors hover:bg-zinc-800/50"
                >
                  <td className="px-4 py-3 text-zinc-500">{i + 1}</td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/problems/${p.slug}`}
                      className="font-medium text-white hover:text-blue-400"
                    >
                      {p.title}
                    </Link>
                  </td>
                  <td className={`px-4 py-3 capitalize ${difficultyColor(p.difficulty)}`}>
                    {p.difficulty}
                  </td>
                  <td className="px-4 py-3 text-zinc-500">
                    {p.tags?.slice(0, 3).join(", ") || "—"}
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
