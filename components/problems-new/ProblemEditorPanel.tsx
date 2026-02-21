"use client";

import { useState, useMemo, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import type { ProblemSetProblem } from "@/types/problem-set";
import type { EvaluateResponse, TestResult } from "@/types/evaluate";

/** Minimal starter so the user can write from a clean slate. Reset and initial load use this only. */
const DEFAULT_CODE_TEMPLATE = "def solve(input):\n    pass\n";

function getDefaultCode(_problem: ProblemSetProblem): string {
  return DEFAULT_CODE_TEMPLATE;
}

type SolveModel = "grok" | "chatgpt";

interface ProblemEditorPanelProps {
  problem: ProblemSetProblem & { id: string };
}

const STATUS_STYLE: Record<TestResult["status"], string> = {
  pass: "text-green-400",
  fail: "text-red-400",
  timeout: "text-yellow-400",
  runtime_error: "text-orange-400",
};

const STATUS_LABEL: Record<TestResult["status"], string> = {
  pass: "Pass",
  fail: "Fail",
  timeout: "Timeout",
  runtime_error: "Error",
};

export function ProblemEditorPanel({ problem }: ProblemEditorPanelProps) {
  const { user } = useAuth();

  const defaultCode = useMemo(() => getDefaultCode(problem), [problem.id]);
  const [language] = useState<string>("python");
  const [code, setCode] = useState(defaultCode);

  useEffect(() => {
    setCode(getDefaultCode(problem));
  }, [problem.id]);

  // AI Solve: selected model and last model used (for Submit attribution)
  const [solveModel, setSolveModel] = useState<SolveModel>("grok");
  const [lastSolvedByModel, setLastSolvedByModel] = useState<SolveModel | null>(null);
  const [solving, setSolving] = useState(false);
  const [solveError, setSolveError] = useState<string | null>(null);

  // Run state
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<EvaluateResponse | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<EvaluateResponse | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Which action populated the current results panel
  const [lastAction, setLastAction] = useState<"run" | "submit" | null>(null);

  // Expandable test rows
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  const callEvaluate = async (submit: boolean): Promise<EvaluateResponse> => {
    const body: Record<string, unknown> = submit
      ? {
          code,
          language,
          problemId: problem.id,
          submit: true,
          userId: user!.uid,
          solvedByModel: lastSolvedByModel ?? null,
        }
      : { code, language, problemId: problem.id, submit: false };

    const res = await fetch("/api/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`);
    }
    return data as EvaluateResponse;
  };

  const handleRun = async () => {
    setRunning(true);
    setRunResult(null);
    setRunError(null);
    setLastAction("run");
    setExpanded(new Set());
    try {
      const data = await callEvaluate(false);
      setRunResult(data);
    } catch (err) {
      setRunError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!user) return;
    setSubmitting(true);
    setSubmitResult(null);
    setSubmitError(null);
    setLastAction("submit");
    setExpanded(new Set());
    try {
      const data = await callEvaluate(true);
      setSubmitResult(data);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSolve = async () => {
    setSolveError(null);
    setSolving(true);
    try {
      const res = await fetch("/api/solve-with-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemId: problem.id, model: solveModel }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error((data as { error?: string }).error ?? "Solve request failed");
      }
      const { code: newCode } = data as { code: string };
      if (newCode && typeof newCode === "string") {
        setCode(newCode);
        setLastSolvedByModel(solveModel);
      } else {
        throw new Error("Invalid response from solver");
      }
    } catch (err) {
      setSolveError(err instanceof Error ? err.message : "Solve failed");
    } finally {
      setSolving(false);
    }
  };

  const toggleRow = (i: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i); else next.add(i);
      return next;
    });
  };

  const busy = running || submitting || solving;
  const activeResult = lastAction === "submit" ? submitResult : runResult;
  const activeError = lastAction === "submit" ? submitError : runError;

  const handleResetToDefault = () => {
    setCode(defaultCode);
    setRunResult(null);
    setRunError(null);
    setSubmitResult(null);
    setSubmitError(null);
    setLastAction(null);
    setExpanded(new Set());
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-zinc-950">
      {/* Toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-zinc-800 px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-zinc-300">Code</span>
          {/* Reset to default code — LeetCode-style with hover tooltip */}
          <div className="relative group">
            <button
              type="button"
              onClick={handleResetToDefault}
              disabled={busy}
              className="flex items-center gap-1.5 rounded border border-zinc-600 bg-zinc-800/80 px-2 py-1.5 text-xs font-medium text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200 disabled:opacity-50"
              aria-label="Reset to default code definition"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-4 w-4 shrink-0"
                aria-hidden
              >
                <path
                  fillRule="evenodd"
                  d="M15.312 4.437A7.5 7.5 0 0 0 2.5 10a7.5 7.5 0 0 0 12.812 5.563 .75.75 0 0 1 1.06 1.06 9 9 0 0 1-15.36 6.687A9 9 0 0 1 19 10a9 9 0 0 1-3.688 7.313.75.75 0 0 1-1.06-1.06 7.5 7.5 0 0 0 3.06-6.187A7.5 7.5 0 0 0 4 10a7.5 7.5 0 0 0 11.312 5.563.75.75 0 1 1 1.06 1.06 9 9 0 0 1-15.36-6.687 9 9 0 0 1 15.36-6.687z"
                  clipRule="evenodd"
                />
              </svg>
              <span>Reset</span>
            </button>
            <div
              className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1 -translate-x-1/2 whitespace-nowrap rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-sm font-medium text-zinc-900 shadow-md opacity-0 transition-opacity duration-150 group-hover:opacity-100"
              role="tooltip"
            >
              Reset to default code definition
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-zinc-500">Solve with</label>
          <select
            value={solveModel}
            onChange={(e) => setSolveModel(e.target.value as SolveModel)}
            disabled={solving}
            className="rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-sm text-zinc-200 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
          >
            <option value="grok">Grok</option>
            <option value="chatgpt">ChatGPT</option>
          </select>
          <button
            type="button"
            onClick={handleSolve}
            disabled={solving}
            className="rounded bg-amber-600 px-3 py-1 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
          >
            {solving ? "Solving..." : "Solve"}
          </button>
          <span className="rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-sm text-zinc-300">
            Python
          </span>
        </div>
      </div>
      {solveError && (
        <div className="shrink-0 border-b border-zinc-800 bg-red-900/20 px-4 py-2">
          <p className="text-sm text-red-400" role="alert">
            {solveError}
          </p>
        </div>
      )}

      {/* Editor */}
      <div className="min-h-[240px] flex-1 overflow-hidden">
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          className="h-full min-h-[240px] w-full resize-none border-0 bg-zinc-900 p-4 font-mono text-sm leading-relaxed text-zinc-200 focus:outline-none focus:ring-0"
          placeholder="Write your solution here..."
        />
      </div>

      {/* Bottom panel */}
      <div className="shrink-0 border-t border-zinc-800">
        {/* Action bar */}
        <div className="flex items-center gap-2 border-b border-zinc-800 px-4 py-2">
          {/* Run */}
          <button
            type="button"
            onClick={handleRun}
            disabled={busy}
            className="rounded-lg bg-green-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            {running ? "Running..." : "Run"}
          </button>

          {/* Submit */}
          {user ? (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={busy}
              className="rounded-lg border border-zinc-600 px-4 py-1.5 text-sm font-medium text-zinc-300 hover:bg-zinc-800 disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit"}
            </button>
          ) : (
            <span className="text-xs text-zinc-600">Sign in to submit</span>
          )}

          {/* Inline summary for Run */}
          {lastAction === "run" && runResult && !running && (
            <span
              className={`text-sm font-medium ${
                runResult.allPassed ? "text-green-400" : "text-red-400"
              }`}
            >
              {runResult.testsPassed} / {runResult.testsTotal} tests passed
            </span>
          )}

          {lastAction === "run" && runError && !running && (
            <span className="text-sm text-red-400">{runError}</span>
          )}
        </div>

        {/* Submit result banner */}
        {lastAction === "submit" && !submitting && submitResult && (
          <div
            className={`flex items-center gap-3 border-b border-zinc-800 px-4 py-3 ${
              submitResult.accepted
                ? "bg-green-900/20"
                : "bg-red-900/20"
            }`}
          >
            <span
              className={`text-sm font-semibold ${
                submitResult.accepted ? "text-green-400" : "text-red-400"
              }`}
            >
              {submitResult.accepted ? "✓ Accepted" : "✗ Wrong Answer"}
            </span>
            <span className="text-sm text-zinc-400">
              {submitResult.testsPassed} / {submitResult.testsTotal} tests passed
            </span>
            {submitResult.submissionId && (
              <span className="ml-auto text-xs text-zinc-600">
                Saved · {submitResult.submissionId.slice(0, 8)}
              </span>
            )}
          </div>
        )}

        {lastAction === "submit" && !submitting && submitError && (
          <div className="border-b border-zinc-800 px-4 py-3">
            <span className="text-sm text-red-400">{submitError}</span>
          </div>
        )}

        {/* Loading states */}
        {busy && (
          <div className="min-h-[60px] px-4 py-3">
            <p className="text-sm text-zinc-400">
              {running ? "Running tests..." : "Submitting..."}
            </p>
          </div>
        )}

        {/* Empty state */}
        {!busy && !activeResult && !activeError && (
          <div className="min-h-[60px] px-4 py-3">
            <p className="text-sm text-zinc-600">Run your code to see test results</p>
          </div>
        )}

        {/* Test result rows */}
        {!busy && activeResult && (
          <div className="max-h-[260px] overflow-y-auto">
            {activeResult.testResults.map((tr, i) => (
              <div key={i} className="border-b border-zinc-800/50 last:border-0">
                <button
                  type="button"
                  onClick={() => toggleRow(i)}
                  className="flex w-full items-center justify-between px-4 py-2 text-left transition-colors hover:bg-zinc-800/40"
                >
                  <span className="text-sm text-zinc-300">{tr.name}</span>
                  <div className="flex items-center gap-2">
                    {tr.executionTimeMs !== undefined && (
                      <span className="text-xs text-zinc-600">{tr.executionTimeMs}ms</span>
                    )}
                    <span
                      className={`text-xs font-semibold ${STATUS_STYLE[tr.status] ?? "text-zinc-400"}`}
                    >
                      {STATUS_LABEL[tr.status] ?? tr.status}
                    </span>
                    <span className="text-xs text-zinc-600">
                      {expanded.has(i) ? "▲" : "▼"}
                    </span>
                  </div>
                </button>

                {expanded.has(i) && (
                  <div className="border-t border-zinc-800/50 bg-zinc-900/60 px-4 py-3 font-mono text-xs">
                    {tr.status !== "pass" && (
                      <>
                        <div className="mb-1">
                          <span className="text-zinc-500">Expected: </span>
                          <span className="text-green-300">{JSON.stringify(tr.expected)}</span>
                        </div>
                        <div className="mb-1">
                          <span className="text-zinc-500">Actual:   </span>
                          <span className="text-red-300">{JSON.stringify(tr.actual)}</span>
                        </div>
                      </>
                    )}
                    {tr.errorMessage && (
                      <div>
                        <span className="text-zinc-500">Error: </span>
                        <span className="text-orange-300">{tr.errorMessage}</span>
                      </div>
                    )}
                    {tr.status === "pass" && !tr.errorMessage && (
                      <span className="text-green-400">✓ Test passed</span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
