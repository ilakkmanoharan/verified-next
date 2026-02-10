/**
 * GET /api/profile/solved-problems?userId=...
 *
 * Returns the deduplicated list of problems a user has solved (accepted
 * submissions), enriched with title, difficulty, and category from
 * problemSetProblems.
 *
 * Uses the Admin SDK so the Firestore read-own-only rule on
 * problemSetSubmissions does not block cross-user access.
 * No server-side visibility check — the caller (public profile page) is
 * responsible for respecting profile.visibility before rendering.
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import type { SolvedProblem } from "@/lib/firebase/firestore-problem-sets";

export async function GET(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get("userId");
  if (!userId) {
    return NextResponse.json({ error: "userId is required" }, { status: 400 });
  }

  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  try {
    // 1. Fetch accepted submissions for this user (newest first)
    const subsSnap = await db
      .collection("problemSetSubmissions")
      .where("userId", "==", userId)
      .where("status", "==", "accepted")
      .orderBy("submittedAt", "desc")
      .limit(200)
      .get();

    const submissions = subsSnap.docs.map((d) => d.data());

    // 2. Dedupe by problemId — keep most recent accepted per problem
    const seen = new Set<string>();
    const unique = submissions.filter((s) => {
      const pid = s.problemId as string;
      if (seen.has(pid)) return false;
      seen.add(pid);
      return true;
    });

    if (unique.length === 0) {
      return NextResponse.json([]);
    }

    // 3. Fetch problem docs in parallel
    const problemSnaps = await Promise.all(
      unique.map((s) =>
        db.collection("problemSetProblems").doc(s.problemId as string).get()
      )
    );

    // 4. Join and build result
    const result: SolvedProblem[] = [];
    for (let i = 0; i < unique.length; i++) {
      const sub = unique[i];
      const snap = problemSnaps[i];
      if (!snap.exists) continue;
      const p = snap.data()!;
      result.push({
        problemId: sub.problemId as string,
        problemSetId: sub.problemSetId as string,
        taskId: sub.taskId as string,
        title: p.title as string,
        difficulty: p.difficulty as SolvedProblem["difficulty"],
        category: (p.category as string[]) ?? [],
        href: `/problems-new/${sub.problemSetId}/${sub.taskId}`,
      });
    }

    result.sort((a, b) => a.title.localeCompare(b.title));
    return NextResponse.json(result);
  } catch (err) {
    console.error("[solved-problems]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
