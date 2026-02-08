"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getTestDoc, getQuestionDoc } from "@/lib/firebase/firestore";
import type { Test, Question } from "@/types/test";

function levelLabel(level: string): string {
  return level
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

type Phase = "loading" | "taking" | "submitted";

export default function TestDetailPage() {
  const params = useParams();
  const testId = typeof params.testId === "string" ? params.testId : "";

  const [test, setTest] = useState<(Test & { id: string }) | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);

  useEffect(() => {
    if (!testId) return;
    let cancelled = false;
    (async () => {
      try {
        const t = await getTestDoc(testId);
        if (cancelled) return;
        if (!t) {
          setPhase("taking");
          return;
        }
        setTest({ ...t, id: testId });
        const qDocs = await Promise.all(t.questionIds.map((id) => getQuestionDoc(id)));
        if (cancelled) return;
        const loaded: Question[] = [];
        for (const q of qDocs) {
          if (!q) throw new Error("A question document was not found.");
          loaded.push(q);
        }
        setQuestions(loaded);
        setAnswers(new Array(loaded.length).fill(null));
        setPhase("taking");
      } catch (e) {
        if (!cancelled) {
          setLoadError(e instanceof Error ? e.message : "Failed to load test.");
          setPhase("taking");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [testId]);

  if (phase === "loading") {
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
        <Link href="/tests" className="mt-4 inline-block text-blue-400 hover:underline">
          Back to tests
        </Link>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <h1 className="text-xl font-semibold text-white">Error loading test</h1>
        <p className="mt-2 text-sm text-zinc-400">{loadError}</p>
        <Link href="/tests" className="mt-4 inline-block text-blue-400 hover:underline">
          Back to tests
        </Link>
      </div>
    );
  }

  const header = (
    <div className="mb-6">
      <Link href="/tests" className="text-sm text-blue-400 hover:underline">
        ← Back to tests
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-white">{test.title}</h1>
      <p className="mt-1 text-zinc-400">
        {test.questionIds.length} questions · {levelLabel(test.level)} ·{" "}
        {test.focusArea === "java" ? "Java" : "Python"}
      </p>
    </div>
  );

  if (phase === "submitted") {
    const score = answers.reduce<number>((acc, sel, i) => {
      if (sel === null) return acc;
      return questions[i]?.options[sel]?.correct ? acc + 1 : acc;
    }, 0);

    const total = questions.length;

    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        {header}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
          <h2 className="text-xl font-semibold text-white">
            You got {score} out of {total} correct.
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {score === total
              ? "Perfect score!"
              : score >= Math.ceil(total / 2)
              ? "Good job!"
              : "Keep practicing!"}
          </p>
        </div>

        <div className="mt-6 space-y-4">
          {questions.map((q, i) => {
            const selected = answers[i];
            const correctIdx = q.options.findIndex((o) => o.correct);
            const isCorrect = selected === correctIdx;
            return (
              <div
                key={q.questionId}
                className={`rounded-xl border p-4 ${
                  isCorrect
                    ? "border-green-700 bg-green-950/30"
                    : "border-red-700 bg-red-950/30"
                }`}
              >
                <p className="font-medium text-white">
                  <span className="mr-2 text-zinc-500">{i + 1}.</span>
                  {q.question}
                </p>
                <ul className="mt-3 space-y-1">
                  {q.options.map((opt, j) => {
                    const isSelected = selected === j;
                    const isCorrectOpt = opt.correct;
                    let cls = "rounded px-3 py-1.5 text-sm ";
                    if (isCorrectOpt) cls += "bg-green-800/40 text-green-300";
                    else if (isSelected) cls += "bg-red-800/40 text-red-300 line-through";
                    else cls += "text-zinc-500";
                    return (
                      <li key={j} className={cls}>
                        {opt.text}
                        {isCorrectOpt && " ✓"}
                        {isSelected && !isCorrectOpt && " ✗"}
                      </li>
                    );
                  })}
                </ul>
                {q.explanation && (
                  <p className="mt-3 text-sm text-zinc-400">
                    <span className="text-zinc-500">Explanation: </span>
                    {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Taking phase
  const q = questions[current];
  if (!q) return null;

  const allAnswered = answers.every((a) => a !== null);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      {header}

      <div className="mb-2 flex items-center justify-between text-sm text-zinc-500">
        <span>Question {current + 1} of {questions.length}</span>
        <span>{answers.filter((a) => a !== null).length} of {questions.length} answered</span>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
        <p className="text-base text-white">{q.question}</p>
        <ul className="mt-4 space-y-2">
          {q.options.map((opt, j) => (
            <li key={j}>
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-zinc-700 px-3 py-2 hover:border-zinc-500 hover:bg-zinc-800/50">
                <input
                  type="radio"
                  name={`q-${current}`}
                  checked={answers[current] === j}
                  onChange={() => {
                    const next = [...answers];
                    next[current] = j;
                    setAnswers(next);
                  }}
                  className="mt-0.5 accent-blue-500"
                />
                <span className="text-sm text-zinc-200">{opt.text}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <div className="flex gap-2">
          {current > 0 && (
            <button
              onClick={() => setCurrent(current - 1)}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
            >
              Previous
            </button>
          )}
          {current < questions.length - 1 && (
            <button
              onClick={() => setCurrent(current + 1)}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Next
            </button>
          )}
        </div>
        <button
          onClick={() => setPhase("submitted")}
          disabled={!allAnswered}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Submit
        </button>
      </div>

      <div className="mt-4 flex gap-1.5">
        {questions.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            title={`Question ${i + 1}`}
            className={`h-2 flex-1 rounded-full transition-colors ${
              i === current
                ? "bg-blue-500"
                : answers[i] !== null
                ? "bg-zinc-500"
                : "bg-zinc-700"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
