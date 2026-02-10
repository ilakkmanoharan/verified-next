"use client";

import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import type { TestResult } from "@/types/problemSet";

interface EvaluateResult {
  allPassed: boolean;
  testsPassed: number;
  testsTotal: number;
  testResults: TestResult[];
  accepted?: boolean;
  submissionId?: string;
}

interface ProblemNewEditorPanelProps {
  problemId: string;
}

const STATUS_COLORS: Record<string, string> = {
  pass: "text-green-400",
  fail: "text-red-400",
  timeout: "text-yellow-400",
  runtime_error: "text-orange-400",
};

const STATUS_LABELS: Record<string, string> = {
  pass: "Pass",
  fail: "Fail",
  timeout: "Timeout",
  runtime_error: "Runtime Error",
};

export function ProblemNewEditorPanel({ problemId }: ProblemNewEditorPanelProps) {
  const { user } = useAuth();
  const [language, setLanguage] = useState<"python" | "java">("python");
  const [code, setCode] = useState("import json, sys\n\ndef solve(input_data):\n    # Your solution here\n    pass\n\nif __name__ == \"__main__\":\n    data = json.load(sys.stdin)\n    result = solve(data)\n    json.dump(result, sys.stdout)\n");
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<EvaluateResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expandedTests, setExpandedTests] = useState<Set<string>>(new Set());

  const busy = running || submitting;

  const callEvaluate = async (submit: boolean) => {
    if (submit) {
      setSubmitting(true);
    } else {
      setRunning(true);
    }
    setResult(null);
    setError(null);
    try {
      const body: Record<string, unknown> = { code, language, problemId };
      if (submit && user) {
        body.submit = true;
        body.userId = user.uid;
      }
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Evaluation failed");
        return;
      }
      setResult(data as EvaluateResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setRunning(false);
      setSubmitting(false);
    }
  };

  const handleRun = () => callEvaluate(false);
  const handleSubmit = () => callEvaluate(true);

  const toggleTest = (name: string) => {
    setExpandedTests((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-zinc-950">
      {/* Header: language selector */}
      <div className="flex shrink-0 items-center justify-between border-b border-zinc-800 px-4 py-2">
        <span className="text-sm font-medium text-zinc-300">Code</span>
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value as "python" | "java")}
          className="rounded border border-zinc-600 bg-zinc-800 px-2 py-1 text-sm text-white"
        >
          <option value="python">Python</option>
          <option value="java">Java</option>
        </select>
      </div>

      {/* Editor */}
      <div className="min-h-[200px] flex-1 overflow-hidden">
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          className="h-full min-h-[200px] w-full resize-none border-0 bg-zinc-900 p-4 font-mono text-sm leading-relaxed text-zinc-200 focus:outline-none focus:ring-0"
          placeholder="Write your solution here..."
        />
      </div>

      {/* Results panel */}
      <div className="shrink-0 border-t border-zinc-800">
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2">
          <span className="text-sm font-medium text-zinc-400">Test Results</span>
          {result && (
            <span className={`text-sm font-semibold ${result.allPassed ? "text-green-400" : "text-red-400"}`}>
              {result.testsPassed}/{result.testsTotal} passed
            </span>
          )}
        </div>

        {/* Accepted / Wrong Answer banner */}
        {result && result.accepted !== undefined && (
          <div
            className={`flex items-center justify-between px-4 py-2 text-sm font-medium ${
              result.accepted
                ? "bg-green-950/40 text-green-400"
                : "bg-red-950/40 text-red-400"
            }`}
          >
            <span>{result.accepted ? "Accepted" : "Wrong Answer"}</span>
            {result.submissionId && (
              <span className="text-xs text-zinc-500">Saved</span>
            )}
          </div>
        )}

        <div className="max-h-[250px] overflow-y-auto">
          {busy && (
            <div className="flex items-center gap-2 p-4">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
              <span className="text-sm text-zinc-400">
                {submitting ? "Submitting..." : "Running tests..."}
              </span>
            </div>
          )}

          {error && (
            <div className="p-4">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          {!busy && !error && !result && (
            <div className="p-4">
              <p className="text-sm text-zinc-500">Click Run to execute your code against the test suite.</p>
            </div>
          )}

          {result && (
            <div className="divide-y divide-zinc-800">
              {result.testResults.map((test) => (
                <div key={test.name}>
                  <button
                    type="button"
                    onClick={() => toggleTest(test.name)}
                    className="flex w-full items-center justify-between px-4 py-2 text-left text-sm hover:bg-zinc-900/50"
                  >
                    <span className="text-zinc-300">{test.name}</span>
                    <div className="flex items-center gap-2">
                      {test.executionTimeMs !== undefined && (
                        <span className="text-xs text-zinc-600">{test.executionTimeMs}ms</span>
                      )}
                      <span className={`font-medium ${STATUS_COLORS[test.status] ?? "text-zinc-400"}`}>
                        {STATUS_LABELS[test.status] ?? test.status}
                      </span>
                    </div>
                  </button>
                  {expandedTests.has(test.name) && (
                    <div className="border-t border-zinc-800/50 bg-zinc-900/30 px-4 py-3 text-xs">
                      {test.expected !== undefined && (
                        <div className="mb-1">
                          <span className="text-zinc-500">Expected: </span>
                          <code className="text-zinc-300">{JSON.stringify(test.expected)}</code>
                        </div>
                      )}
                      {test.actual !== undefined && (
                        <div className="mb-1">
                          <span className="text-zinc-500">Actual: </span>
                          <code className={test.status === "pass" ? "text-green-400" : "text-red-400"}>
                            {JSON.stringify(test.actual)}
                          </code>
                        </div>
                      )}
                      {test.errorMessage && (
                        <div>
                          <span className="text-zinc-500">Error: </span>
                          <code className="text-orange-400">{test.errorMessage}</code>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Run / Submit buttons */}
        <div className="flex items-center gap-2 border-t border-zinc-800 p-3">
          <button
            type="button"
            onClick={handleRun}
            disabled={busy}
            className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            {running ? "Running..." : "Run"}
          </button>
          {user ? (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={busy}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit"}
            </button>
          ) : (
            <span className="text-xs text-zinc-500">Sign in to submit</span>
          )}
        </div>
      </div>
    </div>
  );
}
