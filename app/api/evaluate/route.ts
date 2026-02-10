/**
 * POST /api/evaluate
 *
 * Evaluates user code against a problem's stored test suite.
 * Used for both Run (no persistence) and Submit (persists to Firestore).
 *
 * Design: §5.2 Test runner (private/model-eval/task_feb9/DESIGN-problems-new.md)
 *
 * Phase 12: load problem + validate testsJson. No execution yet.
 * Phase 13: run code per test via Piston.
 * Phase 14: compare output (exact / float_tolerance / unordered).
 * Phase 15: Submit flow — persist submission when submit === true.
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import type { EvaluateRequest, EvaluateResponse } from "@/types/evaluate";
import type { ProblemSetProblem } from "@/types/problem-set";

// ─── Request validation ───────────────────────────────────────────────────────

function validateBody(
  body: unknown
): { ok: true; data: EvaluateRequest } | { ok: false; error: string } {
  if (typeof body !== "object" || body === null) {
    return { ok: false, error: "Request body must be a JSON object." };
  }
  const b = body as Record<string, unknown>;

  if (!b.code || typeof b.code !== "string") {
    return { ok: false, error: 'Missing required field "code" (string).' };
  }
  if (!b.language || typeof b.language !== "string") {
    return { ok: false, error: 'Missing required field "language" (string).' };
  }
  if (!b.problemId || typeof b.problemId !== "string") {
    return { ok: false, error: 'Missing required field "problemId" (string).' };
  }

  return {
    ok: true,
    data: {
      code: b.code as string,
      language: (b.language as string).toLowerCase(),
      problemId: b.problemId as string,
      submit: typeof b.submit === "boolean" ? b.submit : false,
      userId: typeof b.userId === "string" ? b.userId : undefined,
    },
  };
}

// ─── Firestore problem loader ─────────────────────────────────────────────────

async function loadProblem(
  problemId: string
): Promise<ProblemSetProblem | null> {
  const db = getAdminDb();
  if (!db) return null;

  const snap = await db.collection("problemSetProblems").doc(problemId).get();
  if (!snap.exists) return null;
  return snap.data() as ProblemSetProblem;
}

// ─── POST handler ─────────────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  // 1. Parse + validate request body
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const validation = validateBody(rawBody);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }
  const { problemId, submit, userId } = validation.data;

  // Guard: Submit requires userId
  if (submit && !userId) {
    return NextResponse.json(
      { error: 'Field "userId" is required when submit is true.' },
      { status: 400 }
    );
  }

  // 2. Check Admin DB is available
  if (!getAdminDb()) {
    return NextResponse.json(
      { error: "Server configuration error: Firebase credentials not available." },
      { status: 503 }
    );
  }

  // 3. Load problem from Firestore
  let problem: ProblemSetProblem | null;
  try {
    problem = await loadProblem(problemId);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Firestore error";
    return NextResponse.json({ error: `Failed to load problem: ${msg}` }, { status: 500 });
  }

  if (!problem) {
    return NextResponse.json(
      { error: `Problem not found: "${problemId}"` },
      { status: 400 }
    );
  }

  // 4. Validate testsJson
  const { testsJson, resourceLimits } = problem;
  if (
    !testsJson ||
    !Array.isArray(testsJson.tests) ||
    testsJson.tests.length === 0 ||
    !testsJson.comparison
  ) {
    return NextResponse.json(
      { error: `Problem "${problemId}" has an invalid or empty testsJson.` },
      { status: 400 }
    );
  }

  // ── Phases 13–14 will replace this placeholder with actual test execution ──
  const placeholder: EvaluateResponse = {
    allPassed: false,
    testsPassed: 0,
    testsTotal: testsJson.tests.length,
    testResults: testsJson.tests.map((t) => ({
      name: t.name,
      status: "fail" as const,
      expected: t.expected_output,
      actual: null,
      errorMessage: "Execution not yet implemented (Phase 12 scaffold).",
    })),
  };

  return NextResponse.json(
    {
      ...placeholder,
      _debug: {
        problemId,
        title: problem.title,
        difficulty: problem.difficulty,
        comparison: testsJson.comparison,
        float_tolerance: testsJson.float_tolerance,
        testsTotal: testsJson.tests.length,
        resourceLimits: resourceLimits ?? null,
        submit,
      },
    },
    { status: 200 }
  );
}
