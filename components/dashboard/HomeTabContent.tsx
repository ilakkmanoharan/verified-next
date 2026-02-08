"use client";

import Link from "next/link";

const FOCUS_AREAS = [
  { id: "java", label: "Java", slug: "java" },
  { id: "python", label: "Python", slug: "python" },
];

export function HomeTabContent() {
  return (
    <div className="space-y-6">
      {/* Tests taken */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-semibold text-white">Tests taken</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Your assessment history and scores will appear here.
        </p>
        <div className="mt-4 rounded-lg border border-dashed border-zinc-700 bg-zinc-800/30 p-6 text-center">
          <p className="text-sm text-zinc-500">No tests taken yet</p>
          <p className="mt-1 text-xs text-zinc-600">
            Take a test from the focus areas below or the Tests tab.
          </p>
        </div>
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
          href="/problems"
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-zinc-600 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
        >
          Problem List
          <span className="text-zinc-500">→</span>
        </Link>
      </section>
    </div>
  );
}
