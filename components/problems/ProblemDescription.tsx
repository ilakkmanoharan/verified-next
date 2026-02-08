"use client";

import { useState, useEffect } from "react";
import { getSubmissionsForProblem } from "@/lib/firebase/firestore";
import type { CodingProblem, Submission } from "@/types/problem";

function difficultyClass(d: string) {
  switch (d) {
    case "easy":
      return "bg-green-500/20 text-green-400 border-green-500/40";
    case "medium":
      return "bg-amber-500/20 text-amber-400 border-amber-500/40";
    case "hard":
      return "bg-red-500/20 text-red-400 border-red-500/40";
    default:
      return "bg-zinc-500/20 text-zinc-400 border-zinc-500/40";
  }
}

interface ProblemDescriptionProps {
  problem: CodingProblem & { id: string };
  userId?: string | null;
}

export function ProblemDescription({ problem, userId }: ProblemDescriptionProps) {
  const [activeTab, setActiveTab] = useState<"description" | "editorial" | "solutions" | "submissions">("description");
  const [submissions, setSubmissions] = useState<(Submission & { id: string })[]>([]);

  useEffect(() => {
    if (activeTab === "submissions" && userId && problem.id) {
      getSubmissionsForProblem(userId, problem.id)
        .then(setSubmissions)
        .catch(() => setSubmissions([]));
    }
  }, [activeTab, userId, problem.id]);

  const tabs = [
    { id: "description" as const, label: "Description" },
    { id: "editorial" as const, label: "Editorial" },
    { id: "solutions" as const, label: "Solutions" },
    { id: "submissions" as const, label: "Submissions" },
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden bg-zinc-950">
      <div className="flex shrink-0 items-center gap-2 border-b border-zinc-800 px-4 py-2">
        <span className="text-sm text-zinc-500">Problem List</span>
        <span className="text-zinc-600">/</span>
        <span className="text-sm text-white">{problem.title}</span>
      </div>
      <nav className="flex shrink-0 gap-1 border-b border-zinc-800 px-2" aria-label="Problem tabs">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === t.id
                ? "border-blue-500 text-white"
                : "border-transparent text-zinc-400 hover:text-zinc-300"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === "description" && (
          <>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-white">{problem.title}</h1>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${difficultyClass(problem.difficulty)}`}
              >
                {problem.difficulty}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {problem.tags?.map((tag) => (
                <span
                  key={tag}
                  className="rounded bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300"
                >
                  {tag}
                </span>
              ))}
            </div>
            <div className="prose prose-invert mt-4 max-w-none">
              <div className="whitespace-pre-wrap text-zinc-300">{problem.description}</div>
            </div>
            {problem.examples && problem.examples.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-white">Examples</h3>
                {problem.examples.map((ex, i) => (
                  <div key={i} className="mt-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
                    <p className="text-xs font-medium uppercase text-zinc-500">Example {i + 1}</p>
                    <p className="mt-1 font-mono text-sm text-zinc-300">
                      <span className="text-zinc-500">Input: </span>
                      {ex.input}
                    </p>
                    <p className="mt-1 font-mono text-sm text-zinc-300">
                      <span className="text-zinc-500">Output: </span>
                      {ex.output}
                    </p>
                    {ex.explanation && (
                      <p className="mt-2 text-sm text-zinc-400">
                        <span className="text-zinc-500">Explanation: </span>
                        {ex.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
            {problem.constraints && problem.constraints.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-white">Constraints</h3>
                <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-zinc-400">
                  {problem.constraints.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
        {activeTab === "editorial" && (
          <div className="prose prose-invert max-w-none">
            {problem.editorial ? (
              <div className="whitespace-pre-wrap text-zinc-300">{problem.editorial}</div>
            ) : (
              <p className="text-zinc-500">No editorial available for this problem yet.</p>
            )}
          </div>
        )}
        {activeTab === "solutions" && (
          <div className="space-y-4">
            {problem.solutionCode && Object.keys(problem.solutionCode).length > 0 ? (
              Object.entries(problem.solutionCode).map(([lang, code]) => (
                <div key={lang}>
                  <h3 className="text-sm font-semibold capitalize text-white">{lang}</h3>
                  <pre className="mt-2 overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 font-mono text-sm text-zinc-300">
                    {code}
                  </pre>
                </div>
              ))
            ) : (
              <p className="text-zinc-500">No official solutions posted yet.</p>
            )}
          </div>
        )}
        {activeTab === "submissions" && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Your submissions</h3>
            {!userId ? (
              <p className="text-zinc-500">Sign in to see your submissions.</p>
            ) : submissions.length === 0 ? (
              <p className="text-zinc-500">No submissions yet. Run your code and click Submit.</p>
            ) : (
              <ul className="space-y-2">
                {submissions.map((s) => (
                  <li
                    key={s.id}
                    className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-3 text-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium capitalize text-zinc-300">{s.language}</span>
                      <span
                        className={
                          s.status === "accepted"
                            ? "text-green-400"
                            : s.status === "wrong_answer"
                              ? "text-amber-400"
                              : "text-zinc-400"
                        }
                      >
                        {s.status.replace("_", " ")}
                      </span>
                    </div>
                    {s.submittedAt != null && (
                      <p className="mt-1 text-xs text-zinc-500">
                        {typeof (s.submittedAt as { toDate?: () => Date })?.toDate === "function"
                          ? (s.submittedAt as { toDate: () => Date }).toDate().toLocaleString()
                          : String(s.submittedAt)}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
