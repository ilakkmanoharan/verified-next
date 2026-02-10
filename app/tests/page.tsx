"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { getTestsByFocus, getAllTests } from "@/lib/firebase/firestore";
import type { Test } from "@/types/test";

const FOCUS_AREAS = [
  { slug: "java", label: "Java" },
  { slug: "python", label: "Python" },
];

function levelLabel(level: string): string {
  return level.split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

function TestsPageContent() {
  const searchParams = useSearchParams();
  const focus = searchParams.get("focus");
  const [tests, setTests] = useState<(Test & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        if (focus && (focus === "java" || focus === "python")) {
          const list = await getTestsByFocus(focus);
          if (!cancelled) setTests(list);
        } else {
          const list = await getAllTests();
          if (!cancelled) setTests(list);
        }
      } catch (e) {
        if (!cancelled) setTests([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [focus]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-bold text-white">Tests</h1>
      <p className="mt-2 text-zinc-400">
        Browse and take 5-question assessments. Each test has 5 multiple-choice questions.
      </p>
      {focus && (
        <p className="mt-2 text-sm text-zinc-500">
          Focus: <span className="text-zinc-300">{FOCUS_AREAS.find((a) => a.slug === focus)?.label ?? focus}</span>
        </p>
      )}

      <div className="mt-6">
        <h2 className="text-sm font-semibold text-zinc-500">Focus areas</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link
            href="/tests"
            className={`rounded-lg border px-3 py-2 text-sm ${!focus ? "border-blue-500 bg-blue-500/10 text-white" : "border-zinc-600 text-zinc-400 hover:bg-zinc-800"}`}
          >
            All
          </Link>
          {FOCUS_AREAS.map((area) => (
            <Link
              key={area.slug}
              href={`/tests?focus=${area.slug}`}
              className={`rounded-lg border px-3 py-2 text-sm ${focus === area.slug ? "border-blue-500 bg-blue-500/10 text-white" : "border-zinc-600 text-zinc-400 hover:bg-zinc-800"}`}
            >
              {area.label}
            </Link>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-8 flex justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
        </div>
      ) : tests.length === 0 ? (
        <div className="mt-8 rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
          <h2 className="text-lg font-semibold text-white">No tests yet</h2>
          <p className="mt-2 text-sm text-zinc-400">
            Run the seed script to add Java and Python tests: <code className="rounded bg-zinc-800 px-1">npm run seed:tests</code>
          </p>
          <Link href="/" className="mt-4 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
            Back to home
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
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
      )}
    </div>
  );
}

export default function TestsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-12">
          <h1 className="text-2xl font-bold text-white">Tests</h1>
          <div className="mt-8 flex justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
          </div>
        </div>
      }
    >
      <TestsPageContent />
    </Suspense>
  );
}
