"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { getProblemBySlug, createSubmission } from "@/lib/firebase/firestore";
import { ProblemDescription } from "@/components/problems/ProblemDescription";
import { CodeEditorPanel } from "@/components/problems/CodeEditorPanel";
import type { CodingProblem } from "@/types/problem";

export default function ProblemDetailPage() {
  const params = useParams();
  const slug = typeof params.slug === "string" ? params.slug : "";
  const [problem, setProblem] = useState<(CodingProblem & { id: string }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [runResult, setRunResult] = useState<"idle" | "running" | "success" | "fail">("idle");
  const [testOutput, setTestOutput] = useState<string | null>(null);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "submitting" | "accepted" | "rejected">("idle");
  const { user } = useAuth();

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    getProblemBySlug(slug)
      .then((p) => {
        if (!cancelled) setProblem(p);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [slug]);

  const handleRun = async (code: string, language: string) => {
    setRunResult("running");
    setTestOutput(null);
    try {
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          language,
          solutionMethod: problem?.solutionMethod,
          firstExampleArgs: problem?.firstExampleArgs,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRunResult("fail");
        setTestOutput(data.error ?? "Run failed");
        return;
      }
      setRunResult(data.success ? "success" : "fail");
      setTestOutput(data.runOutput ?? data.stdout ?? data.stderr ?? "(no output)");
    } catch (e) {
      setRunResult("fail");
      setTestOutput(e instanceof Error ? e.message : "Request failed");
    }
  };

  const handleSubmit = async (code: string, language: string) => {
    if (!user || !problem) return;
    setSubmitStatus("submitting");
    try {
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          language,
          solutionMethod: problem.solutionMethod,
          firstExampleArgs: problem.firstExampleArgs,
        }),
      });
      const data = await res.json();
      const success = res.ok && data.success;
      await createSubmission(
        user.uid,
        problem.id,
        code,
        language,
        success ? "accepted" : "wrong_answer",
        data.runOutput,
        data.error ?? data.stderr
      );
      setSubmitStatus(success ? "accepted" : "rejected");
      if (!success) setTestOutput(data.runOutput ?? data.error ?? "Wrong answer");
    } catch (e) {
      setSubmitStatus("rejected");
      setTestOutput(e instanceof Error ? e.message : "Submit failed");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <h1 className="text-xl font-semibold text-white">Problem not found</h1>
        <Link href="/problems-new" className="mt-4 inline-block text-blue-400 hover:underline">
          Back to Problem List
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col bg-zinc-950 lg:flex-row">
      <div className="flex-1 overflow-y-auto lg:max-w-[50%]">
        <ProblemDescription problem={problem} userId={user?.uid} />
      </div>
      <div className="flex-1 border-t border-zinc-800 lg:max-w-[50%] lg:border-l lg:border-t-0">
        <CodeEditorPanel
          problem={problem}
          onRun={handleRun}
          onSubmit={user ? handleSubmit : undefined}
          runResult={runResult}
          testOutput={testOutput}
          submitStatus={submitStatus}
        />
      </div>
    </div>
  );
}
