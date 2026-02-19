"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import {
  getNotebook,
  getPagesByNotebook,
  createNotebookPage,
} from "@/lib/firebase/firestore-notebooks";
import type { Notebook, NotebookPage } from "@/types/notebook";

export default function NotebookDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const notebookId = typeof params.notebookId === "string" ? params.notebookId : "";

  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [pages, setPages] = useState<NotebookPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingPage, setAddingPage] = useState(false);

  useEffect(() => {
    if (!user || !notebookId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    Promise.all([getNotebook(notebookId), getPagesByNotebook(notebookId)])
      .then(([nb, pgs]) => {
        if (cancelled) return;
        if (!nb || nb.userId !== user.uid) {
          setNotebook(null);
          setPages([]);
          return;
        }
        setNotebook(nb);
        setPages(pgs);
      })
      .catch(() => {
        if (!cancelled) setNotebook(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, notebookId]);

  const handleAddPage = async () => {
    if (!user || !notebookId) return;
    setAddingPage(true);
    try {
      const nextNum = pages.length + 1;
      const pageId = await createNotebookPage({
        notebookId,
        userId: user.uid,
        pageNumber: nextNum,
        paperType: "ruled",
        isPublic: false,
      });
      router.push(`/writing/notebooks/${notebookId}/pages/${pageId}`);
    } catch {
      // ignore
    } finally {
      setAddingPage(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="text-stone-600">Sign in to view this notebook.</p>
        <Link href="/login" className="mt-4 inline-block text-amber-600 hover:underline">
          Log in
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
      </div>
    );
  }

  if (!notebook) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="text-stone-600">Notebook not found.</p>
        <Link href="/writing/notebooks" className="mt-4 inline-block text-amber-600 hover:underline">
          Back to notebooks
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link
            href="/writing/notebooks"
            className="text-sm text-stone-500 hover:text-stone-700"
          >
            ← Notebooks
          </Link>
          <h1 className="mt-1 text-xl font-semibold text-stone-800">
            {notebook.title || "Untitled"}
          </h1>
        </div>
        <button
          type="button"
          onClick={handleAddPage}
          disabled={addingPage}
          className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
        >
          {addingPage ? "Adding…" : "Add page"}
        </button>
      </div>

      {pages.length === 0 ? (
        <div className="rounded-lg border border-dashed border-stone-300 bg-white p-8 text-center">
          <p className="text-stone-600">No pages yet.</p>
          <button
            type="button"
            onClick={handleAddPage}
            disabled={addingPage}
            className="mt-4 text-amber-600 hover:underline disabled:opacity-50"
          >
            Add first page
          </button>
        </div>
      ) : (
        <ul className="space-y-2">
          {pages.map((p) => (
            <li key={p.id}>
              <Link
                href={`/writing/notebooks/${notebookId}/pages/${p.id}`}
                className="flex items-center justify-between rounded-lg border border-stone-200 bg-white px-4 py-3 shadow-sm transition-colors hover:border-amber-300 hover:bg-amber-50/50"
              >
                <span className="font-medium text-stone-800">Page {p.pageNumber}</span>
                <span className="text-xs capitalize text-stone-500">
                  {p.paperType}
                  {p.isPublic ? " · Public" : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
