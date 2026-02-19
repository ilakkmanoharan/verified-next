/**
 * POST /api/solve-with-ai
 *
 * Sends the problem statement and required format to the selected model (Grok or ChatGPT)
 * and returns generated Python code to populate the code editor.
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import { buildSolvePrompt } from "@/lib/ai/solve-prompt";
import type { ProblemSetProblem } from "@/types/problem-set";

type ModelId = "grok" | "chatgpt";

async function loadProblem(problemId: string): Promise<ProblemSetProblem | null> {
  const db = getAdminDb();
  if (!db) return null;
  const snap = await db.collection("problemSetProblems").doc(problemId).get();
  if (!snap.exists) return null;
  const data = snap.data() as ProblemSetProblem & { testsJson?: unknown };
  if (typeof data.testsJson === "string") {
    data.testsJson = JSON.parse(data.testsJson) as ProblemSetProblem["testsJson"];
  }
  return data as ProblemSetProblem;
}

/** Extract Python code from model response (strip markdown code fence if present). */
function extractCode(raw: string): string {
  const trimmed = raw.trim();
  const fence = "```";
  const pythonFence = "```python";
  if (trimmed.startsWith(pythonFence)) {
    const end = trimmed.indexOf(fence, pythonFence.length);
    if (end !== -1) {
      return trimmed.slice(pythonFence.length, end).trim();
    }
    return trimmed.slice(pythonFence.length).trim();
  }
  if (trimmed.startsWith(fence)) {
    const end = trimmed.indexOf(fence, fence.length);
    if (end !== -1) {
      return trimmed.slice(fence.length, end).trim();
    }
    return trimmed.slice(fence.length).trim();
  }
  return trimmed;
}

/** Call OpenAI (ChatGPT). */
async function chatOpenAI(prompt: string): Promise<string> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY is not set");

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "You output only Python code, no markdown or explanation unless it is code." },
        { role: "user", content: prompt },
      ],
      max_tokens: 4096,
      temperature: 0.2,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: { message?: string } };
    throw new Error(err.error?.message ?? `OpenAI API error ${res.status}`);
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty response from OpenAI");
  return content;
}

/** Call xAI (Grok) — OpenAI-compatible endpoint. */
async function chatGrok(prompt: string): Promise<string> {
  const key = process.env.XAI_API_KEY;
  if (!key) throw new Error("XAI_API_KEY is not set");

  const res = await fetch("https://api.x.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: "grok-3-latest",
      messages: [
        { role: "system", content: "You output only Python code, no markdown or explanation unless it is code." },
        { role: "user", content: prompt },
      ],
      max_tokens: 4096,
      temperature: 0.2,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: { message?: string } };
    throw new Error(err.error?.message ?? `xAI API error ${res.status}`);
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty response from Grok");
  return content;
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Body must be a JSON object." }, { status: 400 });
  }

  const { problemId, model } = body as { problemId?: string; model?: string };
  if (!problemId || typeof problemId !== "string") {
    return NextResponse.json({ error: 'Missing or invalid "problemId".' }, { status: 400 });
  }
  if (model !== "grok" && model !== "chatgpt") {
    return NextResponse.json({ error: 'Invalid "model". Use "grok" or "chatgpt".' }, { status: 400 });
  }

  if (!getAdminDb()) {
    return NextResponse.json(
      { error: "Server configuration error: Firebase not available." },
      { status: 503 }
    );
  }

  let problem: ProblemSetProblem | null;
  try {
    problem = await loadProblem(problemId);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed to load problem";
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  if (!problem) {
    return NextResponse.json({ error: "Problem not found." }, { status: 404 });
  }

  const prompt = buildSolvePrompt(problem.problemMarkdown, problem.title);

  let rawResponse: string;
  try {
    rawResponse = model === "grok" ? await chatGrok(prompt) : await chatOpenAI(prompt);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Model request failed";
    const isKeyMissing = /is not set|API key|401|403/i.test(msg);
    return NextResponse.json(
      { error: msg },
      { status: isKeyMissing ? 503 : 500 }
    );
  }

  let code = extractCode(rawResponse);
  if (!code.includes("def solve(data):")) {
    code = `def solve(data):\n    pass\n\n${code}`;
  }

  return NextResponse.json({ code }, { status: 200 });
}
