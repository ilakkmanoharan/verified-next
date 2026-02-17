import Link from "next/link";
import { conceptTrees, conceptTreeIds } from "@/lib/concept-trees/data";

export const metadata = {
  title: "Concept Trees — Verified",
  description: "Explore algorithmic concepts as interactive trees.",
};

export default function ConceptTreesIndexPage() {
  return (
    <div className="min-h-screen bg-black">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Link
          href="/"
          className="mb-6 inline-block text-sm text-amber-200/80 hover:text-amber-100"
        >
          ← Dashboard
        </Link>
        <h1 className="text-2xl font-bold text-amber-100">Concept Trees</h1>
        <p className="mt-2 text-zinc-400">
          Explore algorithmic concepts as interactive trees. Click any node to read about that
          technique.
        </p>
        <ul className="mt-8 space-y-4">
          {conceptTreeIds.map((id) => {
            const tree = conceptTrees[id];
            if (!tree) return null;
            return (
              <li key={tree.id}>
                <Link
                  href={`/concept-trees/${tree.id}`}
                  className="block rounded-xl border border-amber-900/50 bg-zinc-950 p-5 transition-colors hover:border-amber-700/60 hover:bg-zinc-900/80"
                >
                  <h2 className="font-semibold text-amber-100">{tree.title}</h2>
                  <p className="mt-1 text-sm text-zinc-500">{tree.description}</p>
                  <span className="mt-3 inline-block text-sm text-amber-200/80">
                    Open tree →
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
