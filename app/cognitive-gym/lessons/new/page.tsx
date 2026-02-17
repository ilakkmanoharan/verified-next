"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { createFrameworkLesson } from "@/lib/firebase/firestore-framework-lessons";
import { getFramework } from "@/lib/cognitive-gym/data";
import { createEmptyBlock, PROBLEM_DEFINITION_PHASE_KEY } from "@/types/framework-lesson";

function NewLessonContent() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const frameworkId = searchParams.get("framework");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!frameworkId) {
      router.replace("/cognitive-gym/lessons");
      return;
    }

    const framework = getFramework(frameworkId);
    if (!framework?.phases?.length) {
      router.replace("/cognitive-gym/lessons");
      return;
    }

    setCreating(true);
    setError(null);
    const phases: Record<string, { type: "markdown"; id: string; content: string }[]> = {};
    phases[PROBLEM_DEFINITION_PHASE_KEY] = [createEmptyBlock("markdown", { content: "" }) as { type: "markdown"; id: string; content: string }];
    framework.phases.forEach((_, i) => {
      phases[String(i)] = [createEmptyBlock("markdown", { content: "" }) as { type: "markdown"; id: string; content: string }];
    });
    createFrameworkLesson({
      userId: user.uid,
      frameworkId,
      title: `Untitled: ${framework.title}`,
      type: "framework_lesson",
      phases,
    })
      .then((id) => {
        router.replace(`/cognitive-gym/lessons/${id}`);
      })
      .catch((err) => {
        console.error("Failed to create lesson", err);
        setError("Could not create lesson. Try again.");
        setCreating(false);
      });
  }, [user, loading, frameworkId, router]);

  if (!user || !frameworkId) return null;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-black px-4">
      {creating && !error ? (
        <p className="text-zinc-400">Creating your lesson…</p>
      ) : error ? (
        <div className="text-center">
          <p className="text-red-400">{error}</p>
          <Link
            href="/cognitive-gym/lessons"
            className="mt-4 inline-block text-sm text-amber-200/80 hover:text-amber-100"
          >
            ← Back to My lessons
          </Link>
        </div>
      ) : (
        <p className="text-zinc-400">Redirecting…</p>
      )}
    </div>
  );
}

export default function NewLessonPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-black"><p className="text-zinc-400">Loading…</p></div>}>
      <NewLessonContent />
    </Suspense>
  );
}
