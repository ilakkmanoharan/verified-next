"use client";

import Link from "next/link";

export function TestsTabContent() {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
      <h2 className="text-lg font-semibold text-white">Tests</h2>
      <p className="mt-2 text-sm text-zinc-400">
        Take 5-question tests in Java and Python. Browse by focus area and track your scores.
      </p>
      <Link
        href="/tests"
        className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        Open tests page
      </Link>
    </div>
  );
}
