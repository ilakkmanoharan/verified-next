"use client";

import Link from "next/link";

export function WritingTabContent() {
  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-rose-200/80 bg-rose-50/70 p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-stone-800">Notebooks</h2>
        <p className="mt-1 text-xs text-stone-600">
          Create notebooks, add numbered pages, and choose ruled, graph, or math paper. Pages are private by default; make any page public when you want to share.
        </p>
        <Link
          href="/writing/notebooks"
          className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-rose-300/80 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-rose-100/60"
        >
          Notebooks
          <span className="text-stone-400">→</span>
        </Link>
      </section>

      <section className="rounded-lg border border-amber-200/80 bg-amber-50/60 p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-stone-800">Books</h2>
        <p className="mt-1 text-xs text-stone-600">
          Longer-form writing and book projects. Coming soon.
        </p>
        <span className="mt-3 inline-block rounded-md border border-amber-300/80 bg-white/50 px-3 py-1.5 text-xs text-stone-500">
          Coming soon
        </span>
      </section>

      <section className="rounded-lg border border-stone-200/90 bg-stone-100/50 p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-stone-800">Magazines</h2>
        <p className="mt-1 text-xs text-stone-600">
          Curated collections and magazine-style content. Coming soon.
        </p>
        <span className="mt-3 inline-block rounded-md border border-stone-200 bg-white/50 px-3 py-1.5 text-xs text-stone-500">
          Coming soon
        </span>
      </section>
    </div>
  );
}
