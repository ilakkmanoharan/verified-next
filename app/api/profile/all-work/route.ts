/**
 * GET /api/profile/all-work?userId=...
 *
 * Returns a unified, date-sorted list of all work items for a user:
 *   - Design thinking workspaces (designThinkingTasks collection)
 *   - Solved coding problems (problemSetSubmissions, accepted, deduplicated)
 *
 * Uses the Admin SDK so Firestore read-own-only rules do not block
 * cross-user access on the public profile page.
 * Visibility checks are the caller's responsibility.
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";

export type WorkItemType = "design_thinking" | "coding_problem";

export interface WorkItem {
  /** Unique stable ID (Firestore doc ID or problemId). */
  id: string;
  title: string;
  type: WorkItemType;
  /** ISO-8601 timestamp string used for display and sorting; null when unavailable. */
  date: string | null;
  href: string;
  /** Coding problems only. */
  difficulty?: "easy" | "medium" | "hard";
}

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
    // Fetch design thinking tasks and accepted submissions in parallel.
    const [dtSnap, subsSnap] = await Promise.all([
      db
        .collection("designThinkingTasks")
        .where("userId", "==", userId)
        .orderBy("updatedAt", "desc")
        .limit(100)
        .get(),
      db
        .collection("problemSetSubmissions")
        .where("userId", "==", userId)
        .where("status", "==", "accepted")
        .orderBy("submittedAt", "desc")
        .limit(200)
        .get(),
    ]);

    // ---------------------------------------------------------------------------
    // Design thinking tasks
    // ---------------------------------------------------------------------------
    const dtItems: WorkItem[] = dtSnap.docs.map((d) => {
      const data = d.data();
      const updatedAt = (data.updatedAt as { toDate?: () => Date } | null)?.toDate?.();
      return {
        id: d.id,
        title: (data.title as string) || "Untitled design",
        type: "design_thinking",
        date: updatedAt ? updatedAt.toISOString() : null,
        href: `/design-thinking/${d.id}`,
      };
    });

    // ---------------------------------------------------------------------------
    // Solved coding problems — deduplicated by problemId (keep most recent)
    // ---------------------------------------------------------------------------
    const subs = subsSnap.docs.map((d) => d.data());
    const seen = new Set<string>();
    const uniqueSubs = subs.filter((s) => {
      const pid = s.problemId as string;
      if (seen.has(pid)) return false;
      seen.add(pid);
      return true;
    });

    let codingItems: WorkItem[] = [];
    if (uniqueSubs.length > 0) {
      const problemSnaps = await Promise.all(
        uniqueSubs.map((s) =>
          db.collection("problemSetProblems").doc(s.problemId as string).get()
        )
      );
      for (let i = 0; i < uniqueSubs.length; i++) {
        const sub = uniqueSubs[i];
        const snap = problemSnaps[i];
        if (!snap.exists) continue;
        const p = snap.data()!;
        const submittedAt = (sub.submittedAt as { toDate?: () => Date } | null)?.toDate?.();
        codingItems.push({
          id: sub.problemId as string,
          title: p.title as string,
          type: "coding_problem",
          date: submittedAt ? submittedAt.toISOString() : null,
          href: `/problems-new/${sub.problemSetId as string}/${sub.taskId as string}`,
          difficulty: p.difficulty as WorkItem["difficulty"],
        });
      }
    }

    // ---------------------------------------------------------------------------
    // Merge and sort by date desc (null dates go to the end)
    // ---------------------------------------------------------------------------
    const all: WorkItem[] = [...dtItems, ...codingItems];
    all.sort((a, b) => {
      if (!a.date && !b.date) return 0;
      if (!a.date) return 1;
      if (!b.date) return -1;
      return b.date.localeCompare(a.date);
    });

    return NextResponse.json(all);
  } catch (err) {
    console.error("[all-work]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
