/**
 * GET /api/profile/all-work?userId=...
 *
 * Returns an aggregate list of all work items for a user:
 * - Design thinking tasks
 * - Coding problem submissions
 * - Articles (placeholder for future)
 * - Videos (placeholder for future)
 *
 * Each item has: id, type, title, date, link
 * Sorted by date descending (most recent first)
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";

interface WorkItem {
  id: string;
  type: "design-thinking" | "coding-problem" | "article" | "video";
  title: string;
  date: string; // ISO date string
  link: string;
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
    const workItems: WorkItem[] = [];

    // 1. Fetch design thinking tasks
    const designThinkingSnap = await db
      .collection("designThinkingTasks")
      .where("userId", "==", userId)
      .orderBy("updatedAt", "desc")
      .limit(50)
      .get();

    designThinkingSnap.docs.forEach((doc) => {
      const data = doc.data();
      workItems.push({
        id: doc.id,
        type: "design-thinking",
        title: data.title || "Untitled Design Thinking Task",
        date: data.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        link: `/design-thinking/${doc.id}`,
      });
    });

    // 2. Fetch coding problem submissions (accepted only, deduplicated by problemId)
    const submissionsSnap = await db
      .collection("problemSetSubmissions")
      .where("userId", "==", userId)
      .where("status", "==", "accepted")
      .orderBy("submittedAt", "desc")
      .limit(200)
      .get();

    // Deduplicate by problemId - keep most recent accepted per problem
    const seen = new Set<string>();
    const uniqueSubmissions = submissionsSnap.docs
      .map((doc) => doc.data())
      .filter((s) => {
        const pid = s.problemId as string;
        if (seen.has(pid)) return false;
        seen.add(pid);
        return true;
      });

    // Fetch problem details for each unique submission
    if (uniqueSubmissions.length > 0) {
      const problemSnaps = await Promise.all(
        uniqueSubmissions.map((s) =>
          db.collection("problemSetProblems").doc(s.problemId as string).get()
        )
      );

      for (let i = 0; i < uniqueSubmissions.length; i++) {
        const sub = uniqueSubmissions[i];
        const snap = problemSnaps[i];
        if (!snap.exists) continue;
        const p = snap.data()!;
        workItems.push({
          id: `${sub.problemSetId}_${sub.taskId}_${sub.problemId}`,
          type: "coding-problem",
          title: p.title as string,
          date: sub.submittedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
          link: `/problems-new/${sub.problemSetId}/${sub.taskId}`,
        });
      }
    }

    // 3. TODO: Fetch articles (when collection exists)
    // const articlesSnap = await db.collection("articles").where("userId", "==", userId).get();

    // 4. TODO: Fetch videos (when collection exists)
    // const videosSnap = await db.collection("videos").where("userId", "==", userId).get();

    // Sort all items by date descending (most recent first)
    workItems.sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return dateB - dateA;
    });

    return NextResponse.json(workItems);
  } catch (err) {
    console.error("[all-work]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
