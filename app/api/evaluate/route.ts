import { NextRequest, NextResponse } from "next/server";
import { getProblemSetProblemDoc } from "@/lib/firebase/firestore";
import type { ProblemSetProblem } from "@/types/problemSet";

interface EvaluateBody {
  code: string;
  language: string;
  problemId: string;
  submit?: boolean;
  userId?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as EvaluateBody;
    const { code, language, problemId } = body;

    if (!code || !language || !problemId) {
      return NextResponse.json(
        { error: "Missing required fields: code, language, problemId" },
        { status: 400 }
      );
    }

    // Load problem from Firestore
    const problem = (await getProblemSetProblemDoc(problemId)) as ProblemSetProblem | null;
    if (!problem) {
      return NextResponse.json(
        { error: `Problem not found: ${problemId}` },
        { status: 400 }
      );
    }

    const { testsJson } = problem;
    if (
      !testsJson ||
      !Array.isArray(testsJson.tests) ||
      testsJson.tests.length === 0
    ) {
      return NextResponse.json(
        { error: "Problem has no valid test suite" },
        { status: 400 }
      );
    }

    const { comparison, float_tolerance, tests } = testsJson;
    const resourceLimits = problem.resourceLimits;

    // Phases 13-15 will add: execution, comparison, and submit persistence
    return NextResponse.json({
      problemId,
      language,
      comparison,
      float_tolerance: float_tolerance ?? null,
      resourceLimits: resourceLimits ?? null,
      testsCount: tests.length,
      message: "Problem loaded successfully. Execution not yet implemented.",
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Evaluate failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
