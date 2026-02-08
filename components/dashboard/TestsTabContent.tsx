"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getAllTests } from "@/lib/firebase/firestore";
import type { Test } from "@/types/test";

function levelLabel(level: string): string {
  return level.split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

export function TestsTabContent() {
  const [tests, setTests] = useState<(Test & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const list = await getAllTests();
        if (!cancelled) setTests(list);
      } catch {
        if (!cancelled) setTests([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  if (tests.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
        <h2 className="text-lg font-semibold text-white">No tests yet</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Run the seed script to add Java and Python tests:{" "}
          <code className="rounded bg-zinc-800 px-1">npm run seed:tests</code>
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Tests</h2>
        <Link href="/tests" className="text-sm text-blue-400 hover:underline">
          View all
        </Link>
      </div>
      <ul className="mt-4 space-y-3">
        {tests.map((test) => (
          <li key={test.id}>
            <Link
              href={`/tests/${test.id}`}
              className="block rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 transition-colors hover:border-zinc-700 hover:bg-zinc-800/50"
            >
              <span className="font-medium text-white">{test.title}</span>
              <span className="ml-2 text-sm text-zinc-500">
                {test.questionIds?.length ?? 0} questions · {levelLabel(test.level)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
