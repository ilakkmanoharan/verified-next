"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import {
  getSolvedProblems,
  type SolvedProblem,
} from "@/lib/firebase/firestore-problem-sets";

const DIFFICULTY_BADGE: Record<string, string> = {
  easy: "text-green-400 bg-green-400/10",
  medium: "text-yellow-400 bg-yellow-400/10",
  hard: "text-red-400 bg-red-400/10",
};

export function ProfileTabContent() {
  const { user } = useAuth();
  const [solved, setSolved] = useState<SolvedProblem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    getSolvedProblems(user.uid)
      .then(setSolved)
      .catch(() => setSolved([]))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div className="space-y-6">
      {/* Your profile card */}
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

      {/* My lessons */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-semibold text-white">My lessons</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Create and manage lessons using Cognitive Gym frameworks. Reorder or delete from the list.
        </p>
        <Link
          href="/cognitive-gym/lessons"
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-zinc-600 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
        >
          View saved lessons
          <span className="text-zinc-500">→</span>
        </Link>
      </div>

      {/* Problems solved */}
      <div>
        <div className="mb-3 flex items-baseline gap-2">
          <h3 className="text-base font-semibold text-white">Problems solved</h3>
          {!loading && (
            <span className="text-sm text-zinc-500">{solved.length}</span>
          )}
        </div>

        {loading && (
          <p className="text-sm text-zinc-500">Loading...</p>
        )}

        {!loading && !user && (
          <p className="text-sm text-zinc-500">Sign in to see your solved problems.</p>
        )}

        {!loading && user && solved.length === 0 && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 text-center">
            <p className="text-sm text-zinc-400">No problems solved yet.</p>
            <p className="mt-1 text-xs text-zinc-600">
              Submit an accepted solution on the Problems (new) tab to see it here.
            </p>
          </div>
        )}

        {!loading && solved.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-zinc-800">
            {solved.map((p) => (
              <div
                key={p.problemId}
                className="flex items-center justify-between border-b border-zinc-800/50 px-4 py-3 last:border-0 hover:bg-zinc-800/30"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    href={p.href}
                    className="text-sm font-medium text-blue-400 hover:text-blue-300 hover:underline"
                  >
                    {p.title}
                  </Link>
                  {p.category.length > 0 && (
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {p.category.join(" · ")}
                    </p>
                  )}
                </div>
                <div className="ml-4 flex shrink-0 items-center gap-1.5">
                  {p.solvedByModel && (
                    <span className="rounded bg-amber-500/20 px-2 py-0.5 text-xs font-medium text-amber-300">
                      {p.solvedByModel === "grok" ? "Grok" : "ChatGPT"}
                    </span>
                  )}
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-medium capitalize ${
                      DIFFICULTY_BADGE[p.difficulty] ?? "text-zinc-400 bg-zinc-400/10"
                    }`}
                  >
                    {p.difficulty}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
