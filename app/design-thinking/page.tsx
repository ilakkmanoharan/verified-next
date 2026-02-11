"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/firebase/auth";
import { createDesignThinkingTask } from "@/lib/firebase/firestore";

export default function DesignThinkingPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    async function createAndRedirect() {
      if (loading) return;
      if (!user) {
        router.push("/login");
        return;
      }

      try {
        // Create a new design thinking task
        const taskId = await createDesignThinkingTask({
          userId: user.uid,
          title: "Untitled Design Thinking Task",
        });

        // Redirect to the task workspace
        router.push(`/design-thinking/${taskId}`);
      } catch (error) {
        console.error("Failed to create design thinking task:", error);
      }
    }

    createAndRedirect();
  }, [user, loading, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950">
      <div className="text-zinc-400">Creating new design thinking workspace...</div>
    </div>
  );
}
