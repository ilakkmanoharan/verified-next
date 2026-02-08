"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getTestDoc } from "@/lib/firebase/firestore";
import type { Test } from "@/types/test";

function levelLabel(level: string): string {
  return level.split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

export default function TestDetailPage() {
  const params = useParams();
  const testId = typeof params.testId === "string" ? params.testId : "";
  const [test, setTest] = useState<(Test & { id: string }) | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!testId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    getTestDoc(testId).then((t) => {
      if (!cancelled && t) setTest({ ...t, id: testId });
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [testId]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  if (!test) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <h1 className="text-xl font-semibold text-white">Test not found</h1>
        <Link href="/tests" className="mt-4 inline-block text-blue-400 hover:underline">Back to tests</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-2xl font-bold text-white">{test.title}</h1>
      <p className="mt-2 text-zinc-400">
        {test.questionIds?.length ?? 0} questions · {levelLabel(test.level)} · {test.focusArea === "java" ? "Java" : "Python"}
      </p>
      <div className="mt-8 rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
        <p className="text-zinc-300">Take-test flow (questions, timer, submit, review) is coming next.</p>
        <Link href="/tests" className="mt-4 inline-block text-blue-400 hover:underline">Back to tests</Link>
      </div>
    </div>
  );
}
