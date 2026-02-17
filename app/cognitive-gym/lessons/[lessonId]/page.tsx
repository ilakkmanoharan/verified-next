"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { getFrameworkLesson } from "@/lib/firebase/firestore-framework-lessons";
import { getFramework } from "@/lib/cognitive-gym/data";
import { LessonEditor } from "@/components/framework-lessons/LessonEditor";
import type { FrameworkLesson } from "@/types/framework-lesson";
import type { CognitiveFramework } from "@/lib/cognitive-gym/data";

export default function FrameworkLessonEditorPage() {
  const { user, loading: authLoading } = useAuth();
  const { lessonId } = useParams<{ lessonId: string }>();
  const router = useRouter();
  const [lesson, setLesson] = useState<FrameworkLesson | null>(null);
  const [fetching, setFetching] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [fetchAttempt, setFetchAttempt] = useState(0);
  const redirectingRef = useRef(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!lessonId) return;
    setFetching(true);
    setNotFound(false);
    setFetchError(null);
    redirectingRef.current = false;

    getFrameworkLesson(lessonId)
      .then((l) => {
        if (!l) setNotFound(true);
        else if (l.userId !== user.uid) {
          redirectingRef.current = true;
          router.replace("/cognitive-gym/lessons");
        } else setLesson(l);
      })
      .catch((err: unknown) => {
        console.error("Failed to load lesson", err);
        setFetchError("Could not load this lesson.");
      })
      .finally(() => {
        if (!redirectingRef.current) setFetching(false);
      });
  }, [user, authLoading, lessonId, router, fetchAttempt]);

  if (authLoading || fetching) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <p className="text-zinc-400">Loading…</p>
      </div>
    );
  }

  if (notFound || fetchError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black px-4">
        <div className="w-full max-w-sm rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
          <h2 className="text-base font-semibold text-white">
            {notFound ? "Lesson not found" : "Could not load lesson"}
          </h2>
          <p className="mt-2 text-sm text-zinc-400">{fetchError ?? ""}</p>
          <button
            type="button"
            onClick={() => router.push("/cognitive-gym/lessons")}
            className="mt-6 rounded-lg border border-zinc-600 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
          >
            Back to My lessons
          </button>
        </div>
      </div>
    );
  }

  if (!lesson) return null;

  const framework: CognitiveFramework | undefined = getFramework(lesson.frameworkId);
  if (!framework?.phases?.length) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black px-4">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
          <p className="text-zinc-400">This framework has no phases.</p>
          <button
            type="button"
            onClick={() => router.push("/cognitive-gym/lessons")}
            className="mt-4 rounded-lg border border-zinc-600 px-4 py-2 text-sm text-zinc-300"
          >
            Back to My lessons
          </button>
        </div>
      </div>
    );
  }

  return (
    <LessonEditor
      lesson={lesson}
      framework={framework}
      onBack={() => router.push("/cognitive-gym/lessons")}
    />
  );
}
