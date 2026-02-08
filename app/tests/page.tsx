"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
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

export default function TestsPage() {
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
        <div className="mt-8 rounded-xl border border-zinc-800 bg-zinc-900/50 p-8">
          <h2 className="text-lg font-semibold text-white">No tests yet</h2>
          <p className="mt-2 text-sm text-zinc-400">
            The tests collection is empty. Run the seed script to populate it with Java and Python assessments.
          </p>

          <div className="mt-6 rounded-lg border border-zinc-700 bg-zinc-800/50 p-4">
            <h3 className="text-sm font-semibold text-zinc-300">Setup steps:</h3>
            <ol className="mt-3 space-y-2 text-sm text-zinc-400">
              <li className="flex items-start">
                <span className="mr-2 font-mono text-zinc-500">1.</span>
                <span>
                  Get your Firebase service account key from{" "}
                  <a href="https://console.firebase.google.com" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                    Firebase Console
                  </a>{" "}
                  → Project settings → Service accounts
                </span>
              </li>
              <li className="flex items-start">
                <span className="mr-2 font-mono text-zinc-500">2.</span>
                <span>
                  Save it as <code className="rounded bg-zinc-700 px-1.5 py-0.5">private/service-account-key.json</code>
                </span>
              </li>
              <li className="flex items-start">
                <span className="mr-2 font-mono text-zinc-500">3.</span>
                <span>Run the seed command:</span>
              </li>
            </ol>
            <div className="mt-3 rounded bg-zinc-900 p-3">
              <code className="text-sm text-green-400">npm run seed:tests</code>
            </div>
          </div>

          <div className="mt-4 text-xs text-zinc-500">
            For detailed instructions, see{" "}
            <a
              href="https://github.com/ilakkmanoharan/verified-next/blob/main/SEED-TESTS.md"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:underline"
            >
              SEED-TESTS.md
            </a>
            {" "}or the{" "}
            <a
              href="https://github.com/ilakkmanoharan/verified-next/blob/main/README.md"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:underline"
            >
              README
            </a>
          </div>

          <div className="mt-6 flex justify-center gap-3">
            <Link href="/" className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800">
              Back to home
            </Link>
            <button
              onClick={() => window.location.reload()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Refresh page
            </button>
          </div>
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
