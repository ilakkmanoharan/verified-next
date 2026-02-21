"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getNotebookPage } from "@/lib/firebase/firestore-notebooks";
import type { NotebookPage as NotebookPageType } from "@/types/notebook";

export default function PublicNotebookPageView() {
  const params = useParams();
  const pageId = typeof params.pageId === "string" ? params.pageId : "";
  const [page, setPage] = useState<NotebookPageType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!pageId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    getNotebookPage(pageId)
      .then((doc) => {
        if (cancelled) return;
        if (doc && doc.isPublic) {
          setPage(doc);
        } else {
          setPage(null);
        }
      })
      .catch(() => {
        if (!cancelled) setPage(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pageId]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
      </div>
    );
  }

  if (!page) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-stone-500">This page is private or does not exist.</p>
        <Link href="/" className="mt-4 inline-block text-amber-600 hover:underline">
          Go home
        </Link>
      </div>
    );
  }

  const paperClass =
    page.paperType === "ruled"
      ? "ruled-paper"
      : page.paperType === "graph"
        ? "graph-paper"
        : "math-paper";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-4 text-center text-sm text-stone-500">
        Shared page · Page {page.pageNumber}
      </div>
      <div
        className={`min-h-[400px] rounded-lg border border-stone-300 bg-white shadow-sm ${paperClass}`}
      >
        <div
          className="min-h-[400px] whitespace-pre-wrap p-6 font-serif text-stone-800"
          style={{ lineHeight: 1.8 }}
        >
          {page.content || "\u00A0"}
        </div>
      </div>
      <p className="mt-6 text-center">
        <Link href="/" className="text-sm text-amber-600 hover:underline">
          Verified
        </Link>
      </p>
    </div>
  );
}
