"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getTestAttemptsForUser } from "@/lib/firebase/firestore";
import type { TestAttempt } from "@/types/test";

const FOCUS_AREAS = [
  { id: "java", label: "Java", slug: "java" },
  { id: "python", label: "Python", slug: "python" },
];

function formatDate(timestamp: unknown): string {
  if (!timestamp) return "Unknown";

  // Handle Firestore Timestamp
  let date: Date;
  if (timestamp && typeof timestamp === "object" && "toDate" in timestamp) {
    date = (timestamp as { toDate: () => Date }).toDate();
  } else if (timestamp instanceof Date) {
    date = timestamp;
  } else {
    return "Unknown";
  }

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? "s" : ""} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? "s" : ""} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? "s" : ""} ago`;

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const TEST_ATTEMPTS_INDEX_URL =
  "https://console.firebase.google.com/v1/r/project/verified-next/firestore/indexes?create_composite=ClJwcm9qZWN0cy92ZXJpZmllZC1uZXh0L2RhdGFiYXNlcy8oZGVmYXVsdCkvY29sbGVjdGlvbkdyb3Vwcy90ZXN0QXR0ZW1wdHMvaW5kZXhlcy9fEAEaCgoGdXNlcklkEAEaDQoJY3JlYXRlZEF0EAIaDAoIX19uYW1lX18QAg";

export function HomeTabContent() {
  const { user } = useAuth();
  const [attempts, setAttempts] = useState<(TestAttempt & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [indexRequired, setIndexRequired] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      setIndexRequired(null);
      return;
    }

    const uid = user.uid;
    let cancelled = false;
    setIndexRequired(null);

    async function loadAttempts() {
      try {
        const userAttempts = await getTestAttemptsForUser(uid);
        if (!cancelled) {
          setAttempts(userAttempts);
          setIndexRequired(null);
        }
      } catch (error) {
        const err = error as Error & { code?: string };
        const msg = err?.message ?? String(error);
        const needsIndex = msg.includes("requires an index") || err?.code === "failed-precondition";
        if (!cancelled) {
          setAttempts([]);
          setIndexRequired(needsIndex ? TEST_ATTEMPTS_INDEX_URL : null);
        }
        if (!needsIndex) {
          console.error("Failed to load test attempts:", error);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAttempts();
    return () => { cancelled = true; };
  }, [user]);

  return (
    <div className="space-y-6">
      {/* Tests taken */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-semibold text-white">Tests taken</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Your assessment history and scores will appear here.
        </p>

        {loading ? (
          <div className="mt-4 flex justify-center py-8">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
          </div>
        ) : indexRequired ? (
          <div className="mt-4 rounded-lg border border-amber-800 bg-amber-950/30 p-6 text-center">
            <p className="text-sm text-amber-200">Firestore index required</p>
            <p className="mt-1 text-xs text-amber-200/80">
              Create the composite index for test attempts, then refresh.
            </p>
            <a
              href={indexRequired}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-500"
            >
              Create index in Firebase Console
            </a>
          </div>
        ) : attempts.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-zinc-700 bg-zinc-800/30 p-6 text-center">
            <p className="text-sm text-zinc-500">No tests taken yet</p>
            <p className="mt-1 text-xs text-zinc-600">
              Take a test from the focus areas below or the Tests tab.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {attempts.map((attempt) => {
              const percentage = Math.round((attempt.score / attempt.total) * 100);
              const isPassed = attempt.passed !== null ? attempt.passed : percentage >= 60;

              return (
                <Link
                  key={attempt.id}
                  href={`/tests/${attempt.testId}`}
                  className="block rounded-lg border border-zinc-700 bg-zinc-800/50 p-4 transition-colors hover:border-zinc-600 hover:bg-zinc-800"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-white truncate">
                        {attempt.testTitle}
                      </h3>
                      <p className="mt-1 text-sm text-zinc-400">
                        {formatDate(attempt.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-semibold text-white">
                          {percentage}%
                        </span>
                        {isPassed ? (
                          <span className="rounded-full bg-green-500/10 px-2 py-0.5 text-xs font-medium text-green-400">
                            Passed
                          </span>
                        ) : (
                          <span className="rounded-full bg-zinc-700 px-2 py-0.5 text-xs font-medium text-zinc-400">
                            {percentage}%
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-zinc-500">
                        {attempt.score} / {attempt.total} correct
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Recommended tests */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-semibold text-white">Recommended for you</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Tests we recommend based on your profile (coming soon).
        </p>
        <div className="mt-4 rounded-lg border border-dashed border-zinc-700 bg-zinc-800/30 p-6 text-center">
          <p className="text-sm text-zinc-500">Complete your profile to get recommendations</p>
        </div>
      </section>

      {/* Focus areas — link to tests by topic */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-semibold text-white">Tests by focus area</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Choose a topic to browse and take 5-question assessments.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {FOCUS_AREAS.map((area) => (
            <Link
              key={area.id}
              href={`/tests?focus=${area.slug}`}
              className="flex items-center justify-between rounded-lg border border-zinc-700 bg-zinc-800/50 px-4 py-3 text-left text-sm font-medium text-white transition-colors hover:border-zinc-600 hover:bg-zinc-800"
            >
              <span>{area.label}</span>
              <span className="text-zinc-500">→</span>
            </Link>
          ))}
        </div>
        <p className="mt-3 text-xs text-zinc-500">
          Tests are available in Java and Python at basic through expert levels.
        </p>
      </section>

      {/* LeetCode-style coding problems */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-semibold text-white">Coding problems</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Solve problems with an integrated code editor, test cases, and run results.
        </p>
        <Link
          href="/problems-new"
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-zinc-600 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
        >
          Problem List
          <span className="text-zinc-500">→</span>
        </Link>
      </section>
    </div>
  );
}
