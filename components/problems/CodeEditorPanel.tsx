"use client";

import { useState } from "react";
import type { CodingProblem } from "@/types/problem";

interface CodeEditorPanelProps {
  problem: CodingProblem & { id: string };
  onRun: (code: string, language: string) => void;
  onSubmit?: (code: string, language: string) => void | Promise<void>;
  runResult: "idle" | "running" | "success" | "fail" | null;
  testOutput: string | null;
  submitStatus?: "idle" | "submitting" | "accepted" | "rejected";
}

export function CodeEditorPanel({
  problem,
  onRun,
  onSubmit,
  runResult,
  testOutput,
  submitStatus = "idle",
}: CodeEditorPanelProps) {
  const [language, setLanguage] = useState<"python" | "java">("python");
  const [code, setCode] = useState(
    problem.starterCode?.python ?? "def solution():\n    ..."
  );

  const handleLanguageChange = (lang: "python" | "java") => {
    setLanguage(lang);
    setCode(
      lang === "python"
        ? problem.starterCode?.python ?? ""
        : problem.starterCode?.java ?? ""
    );
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-zinc-950">
      <div className="flex shrink-0 items-center justify-between border-b border-zinc-800 px-4 py-2">
        <span className="text-sm font-medium text-zinc-300">Code</span>
        <div className="flex items-center gap-2">
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value as "python" | "java")}
            className="rounded border border-zinc-600 bg-zinc-800 px-2 py-1 text-sm text-white"
          >
            <option value="python">Python</option>
            <option value="java">Java</option>
          </select>
          <span className="text-xs text-zinc-500">Auto</span>
        </div>
      </div>
      <div className="min-h-[240px] flex-1 overflow-hidden">
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          className="h-full min-h-[240px] w-full resize-none border-0 bg-zinc-900 p-4 font-mono text-sm leading-relaxed text-zinc-200 focus:outline-none focus:ring-0"
          placeholder="Write your code here..."
        />
      </div>
      <div className="shrink-0 border-t border-zinc-800 px-4 py-2 text-xs text-zinc-500">
        Ln 1, Col 1 · Saved
      </div>
      <div className="shrink-0 border-t border-zinc-800">
        <div className="flex border-b border-zinc-800">
          <button
            type="button"
            className="border-b-2 border-zinc-700 px-4 py-2 text-sm text-zinc-400"
          >
            Testcase
          </button>
          <button
            type="button"
            className="border-b-2 border-blue-500 px-4 py-2 text-sm font-medium text-white"
          >
            Test Result
          </button>
        </div>
        <div className="min-h-[120px] p-4">
          {runResult === "running" && (
            <p className="text-sm text-zinc-400">Running your code...</p>
          )}
          {runResult === "idle" && !testOutput && (
            <p className="text-sm text-zinc-500">You must run your code first</p>
          )}
          {(runResult === "success" || runResult === "fail" || testOutput) && (
            <pre className="whitespace-pre-wrap font-mono text-sm text-zinc-300">
              {testOutput ?? "No output"}
            </pre>
          )}
        </div>
        <div className="flex gap-2 border-t border-zinc-800 p-3">
          <button
            type="button"
            onClick={() => onRun(code, language)}
            disabled={runResult === "running"}
            className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            {runResult === "running" ? "Running..." : "Run"}
          </button>
          <button
            type="button"
            onClick={() => onSubmit?.(code, language)}
            disabled={!onSubmit || submitStatus === "submitting"}
            className="rounded-lg border border-zinc-600 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800 disabled:opacity-50"
          >
            {submitStatus === "submitting"
              ? "Submitting..."
              : submitStatus === "accepted"
                ? "Accepted"
                : submitStatus === "rejected"
                  ? "Wrong Answer"
                  : "Submit"}
          </button>
        </div>
      </div>
    </div>
  );
}
