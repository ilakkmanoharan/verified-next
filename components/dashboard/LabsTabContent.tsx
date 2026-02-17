"use client";

import Link from "next/link";

export function LabsTabContent() {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-semibold text-white">Patterns & Algorithms</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Solve problems with an integrated code editor, test cases, and run results.
        </p>
        <Link
          href="/problems-new"
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-zinc-600 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
        >
          Patterns & Algorithms
          <span className="text-zinc-500">→</span>
        </Link>
      </section>

      <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-semibold text-white">Design Thinking</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Work through the five phases of design thinking — Empathize, Define, Ideate, Prototype,
          and Test — with a visual canvas per phase.
        </p>
        <Link
          href="/design-thinking"
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-zinc-600 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
        >
          Design Thinking
          <span className="text-zinc-500">→</span>
        </Link>
      </section>

      <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-semibold text-white">Concept Trees</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Explore algorithmic concepts as interactive trees. Click any node to read about that
          technique.
        </p>
        <Link
          href="/concept-trees"
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-zinc-600 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
        >
          Concept Trees
          <span className="text-zinc-500">→</span>
        </Link>
      </section>

      <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-semibold text-white">Cognitive Gym</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Mental frameworks for thinking and learning: system design, math, physics, chemistry, and
          universal methods (Polya, Feynman, Bloom, Systems Thinking).
        </p>
        <Link
          href="/cognitive-gym"
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-zinc-600 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
        >
          Cognitive Gym
          <span className="text-zinc-500">→</span>
        </Link>
      </section>
    </div>
  );
}
