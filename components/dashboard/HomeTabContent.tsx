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
    <div className="space-y-4">
      {/* Tests taken */}
      <section className="rounded-lg border border-rose-200/80 bg-rose-50/70 p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-stone-800">Tests taken</h2>
        <p className="mt-1 text-xs text-stone-600">
          Your assessment history and scores will appear here.
        </p>

        {loading ? (
          <div className="mt-3 flex justify-center py-6">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
          </div>
        ) : indexRequired ? (
          <div className="mt-3 rounded-md border border-amber-300 bg-amber-100/80 p-4 text-center">
            <p className="text-xs text-amber-800">Firestore index required</p>
            <p className="mt-1 text-xs text-amber-700/90">
              Create the composite index for test attempts, then refresh.
            </p>
            <a
              href={indexRequired}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-600"
            >
              Create index in Firebase Console
            </a>
          </div>
        ) : attempts.length === 0 ? (
          <div className="mt-3 rounded-md border border-dashed border-rose-300/80 bg-white/60 p-4 text-center">
            <p className="text-xs text-stone-600">No tests taken yet</p>
            <p className="mt-0.5 text-xs text-stone-500">
              Take a test from the focus areas below or the Tests tab.
            </p>
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            {attempts.map((attempt) => {
              const percentage = Math.round((attempt.score / attempt.total) * 100);
              const isPassed = attempt.passed !== null ? attempt.passed : percentage >= 60;

              return (
                <Link
                  key={attempt.id}
                  href={`/tests/${attempt.testId}`}
                  className="block rounded-md border border-rose-200/80 bg-white/70 p-3 transition-colors hover:border-rose-300 hover:bg-rose-50/50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-xs font-medium text-stone-800">
                        {attempt.testTitle}
                      </h3>
                      <p className="mt-0.5 text-xs text-stone-500">
                        {formatDate(attempt.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-semibold text-stone-800">
                          {percentage}%
                        </span>
                        {isPassed ? (
                          <span className="rounded-full bg-green-500/15 px-1.5 py-0.5 text-[10px] font-medium text-green-700">
                            Passed
                          </span>
                        ) : (
                          <span className="rounded-full bg-stone-200 px-1.5 py-0.5 text-[10px] font-medium text-stone-600">
                            {percentage}%
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-stone-500">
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
      <section className="rounded-lg border border-amber-200/80 bg-amber-50/60 p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-stone-800">Recommended for you</h2>
        <p className="mt-1 text-xs text-stone-600">
          Tests we recommend based on your profile (coming soon).
        </p>
        <div className="mt-3 rounded-md border border-dashed border-amber-300/80 bg-white/50 p-4 text-center">
          <p className="text-xs text-stone-600">Complete your profile to get recommendations</p>
        </div>
      </section>

      {/* Focus areas — link to tests by topic */}
      <section className="rounded-lg border border-stone-200/90 bg-stone-100/50 p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-stone-800">Tests by focus area</h2>
        <p className="mt-1 text-xs text-stone-600">
          Choose a topic to browse and take 5-question assessments.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {FOCUS_AREAS.map((area) => (
            <Link
              key={area.id}
              href={`/tests?focus=${area.slug}`}
              className="flex items-center justify-between rounded-md border border-stone-200 bg-white/80 px-3 py-2 text-left text-xs font-medium text-stone-700 transition-colors hover:border-amber-300 hover:bg-amber-50/50"
            >
              <span>{area.label}</span>
              <span className="text-stone-400">→</span>
            </Link>
          ))}
        </div>
        <p className="mt-2 text-[10px] text-stone-500">
          Tests are available in Java and Python at basic through expert levels.
        </p>
      </section>

      {/* LeetCode-style coding problems */}
      <section className="rounded-lg border border-sky-200/80 bg-sky-50/50 p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-stone-800">Coding problems</h2>
        <p className="mt-1 text-xs text-stone-600">
          Solve problems with an integrated code editor, test cases, and run results.
        </p>
        <Link
          href="/problems-new"
          className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-sky-300/80 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-sky-100/60"
        >
          Problem List
          <span className="text-stone-400">→</span>
        </Link>
      </section>
    </div>
  );
}
