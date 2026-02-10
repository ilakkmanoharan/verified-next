"use client";

import { useState } from "react";
import Link from "next/link";
import { MarkdownRenderer } from "./MarkdownRenderer";
import type { ProblemSetProblem } from "@/types/problem-set";

interface ProblemStatementPanelProps {
  problem: ProblemSetProblem & { id: string };
}

function difficultyClass(d: string): string {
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

type Tab = "problem" | "tutorial";

export function ProblemStatementPanel({ problem }: ProblemStatementPanelProps) {
  const hasTutorial = Boolean(problem.tutorialMarkdown?.trim());
  const [activeTab, setActiveTab] = useState<Tab>("problem");

  return (
    <div className="flex h-full flex-col overflow-hidden bg-zinc-950">
      {/* Breadcrumb */}
      <div className="flex shrink-0 items-center gap-2 border-b border-zinc-800 px-4 py-2 text-sm">
        <Link href="/dashboard" className="text-zinc-500 hover:text-zinc-300">
          Dashboard
        </Link>
        <span className="text-zinc-700">/</span>
        <span className="text-zinc-500">Problems (new)</span>
        <span className="text-zinc-700">/</span>
        <span className="text-white">{problem.title}</span>
      </div>

      {/* Tab bar */}
      <nav
        className="flex shrink-0 gap-1 border-b border-zinc-800 px-2"
        aria-label="Problem tabs"
      >
        <button
          type="button"
          onClick={() => setActiveTab("problem")}
          className={`border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
            activeTab === "problem"
              ? "border-blue-500 text-white"
              : "border-transparent text-zinc-400 hover:text-zinc-300"
          }`}
        >
          Problem
        </button>
        {hasTutorial && (
          <button
            type="button"
            onClick={() => setActiveTab("tutorial")}
            className={`border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === "tutorial"
                ? "border-blue-500 text-white"
                : "border-transparent text-zinc-400 hover:text-zinc-300"
            }`}
          >
            Tutorial
          </button>
        )}
      </nav>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto p-6">
        {activeTab === "problem" && (
          <>
            {/* Title + difficulty */}
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-xl font-semibold text-white">{problem.title}</h1>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${difficultyClass(problem.difficulty)}`}
              >
                {problem.difficulty}
              </span>
            </div>

            {/* Category tags */}
            {problem.category.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {problem.category.map((cat) => (
                  <span
                    key={cat}
                    className="rounded bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300"
                  >
                    {cat}
                  </span>
                ))}
              </div>
            )}

            {/* Problem statement */}
            <div className="mt-6">
              <MarkdownRenderer markdown={problem.problemMarkdown} />
            </div>
          </>
        )}

        {activeTab === "tutorial" && hasTutorial && (
          <MarkdownRenderer markdown={problem.tutorialMarkdown!} />
        )}
      </div>
    </div>
  );
}
