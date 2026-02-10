"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getSolvedProblemsForUser } from "@/lib/firebase/firestore";
import type { SolvedProblemSummary } from "@/types/problemSet";

const DIFFICULTY_COLORS: Record<string, string> = {
  easy: "text-green-400",
  medium: "text-yellow-400",
  hard: "text-red-400",
};

export function ProfileTabContent() {
  const { user } = useAuth();
  const [solved, setSolved] = useState<SolvedProblemSummary[]>([]);
  const [loadingSolved, setLoadingSolved] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoadingSolved(false);
      return;
    }
    let cancelled = false;
    getSolvedProblemsForUser(user.uid)
      .then((data) => {
        if (!cancelled) setSolved(data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingSolved(false);
      });
    return () => { cancelled = true; };
  }, [user]);

  return (
    <div className="space-y-6">
      {/* Existing profile card */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
        <h2 className="text-lg font-semibold text-white">Your profile</h2>
        <p className="mt-2 text-sm text-zinc-400">
          View and edit your headline, bio, experience, projects, certifications, and skills.
        </p>
        <Link
          href="/profile"
          className="mt-6 inline-flex rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          Go to profile
        </Link>
      </div>

      {/* Problems solved */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Problems solved</h2>
          {!loadingSolved && (
            <span className="text-sm text-zinc-400">{solved.length} solved</span>
          )}
        </div>

        {loadingSolved ? (
          <div className="flex justify-center py-6">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
          </div>
        ) : solved.length === 0 ? (
          <p className="text-sm text-zinc-500">
            No problems solved yet. Head to the{" "}
            <Link href="/dashboard" className="text-blue-400 hover:underline">
              Problems (new)
            </Link>{" "}
            tab to get started.
          </p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-900/80">
                <tr>
                  <th className="px-4 py-2 font-medium text-zinc-400">Title</th>
                  <th className="px-4 py-2 font-medium text-zinc-400 w-24">Difficulty</th>
                  <th className="px-4 py-2 font-medium text-zinc-400">Category</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {solved.map((p) => (
                  <tr key={p.problemId} className="transition-colors hover:bg-zinc-800/50">
                    <td className="px-4 py-2">
                      <Link
                        href={p.link}
                        className="font-medium text-white hover:text-blue-400 transition-colors"
                      >
                        {p.title}
                      </Link>
                    </td>
                    <td className="px-4 py-2">
                      <span className={`text-xs font-medium capitalize ${DIFFICULTY_COLORS[p.difficulty] ?? "text-zinc-400"}`}>
                        {p.difficulty}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex flex-wrap gap-1">
                        {p.category.map((cat) => (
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
    </div>
  );
}
