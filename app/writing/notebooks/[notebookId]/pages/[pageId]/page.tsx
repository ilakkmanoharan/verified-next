"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import {
  getNotebookPage,
  getNotebook,
  updateNotebookPage,
} from "@/lib/firebase/firestore-notebooks";
import type { NotebookPage as NotebookPageType, PaperType } from "@/types/notebook";

const PAPER_OPTIONS: { value: PaperType; label: string }[] = [
  { value: "ruled", label: "Ruled" },
  { value: "graph", label: "Graph" },
  { value: "math", label: "Math" },
];

export default function NotebookPageEditorPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const notebookId = typeof params.notebookId === "string" ? params.notebookId : "";
  const pageId = typeof params.pageId === "string" ? params.pageId : "";

  const [page, setPage] = useState<NotebookPageType | null>(null);
  const [notebookTitle, setNotebookTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [content, setContent] = useState("");
  const [paperType, setPaperType] = useState<PaperType>("ruled");
  const [isPublic, setIsPublic] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(false);

  const load = useCallback(async () => {
    if (!user || !pageId || !notebookId) return;
    const [pageDoc, notebookDoc] = await Promise.all([
      getNotebookPage(pageId),
      getNotebook(notebookId),
    ]);
    if (!pageDoc || pageDoc.userId !== user.uid) {
      setPage(null);
      setLoading(false);
      return;
    }
    setPage(pageDoc);
    setContent(pageDoc.content ?? "");
    setPaperType(pageDoc.paperType);
    setIsPublic(pageDoc.isPublic);
    setNotebookTitle(notebookDoc?.title ?? "Notebook");
    setLoading(false);
  }, [user, pageId, notebookId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async () => {
    if (!page) return;
    setSaving(true);
    try {
      await updateNotebookPage(page.id, { content, paperType, isPublic });
    } finally {
      setSaving(false);
    }
  };

  const publicPageUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/writing/p/${page?.id ?? ""}`
      : "";

  const handleCopyLink = async () => {
    if (!publicPageUrl) return;
    try {
      await navigator.clipboard.writeText(publicPageUrl);
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
      setShareOpen(false);
    } catch {
      // ignore
    }
  };

  const handleShareX = () => {
    const url = `https://twitter.com/intent/tweet?url=${encodeURIComponent(publicPageUrl)}&text=${encodeURIComponent(notebookTitle ? `Page from ${notebookTitle}` : "Notebook page")}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setShareOpen(false);
  };

  const handleShareLinkedIn = () => {
    const url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(publicPageUrl)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setShareOpen(false);
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="text-stone-600">Sign in to edit this page.</p>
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

  if (!page) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="text-stone-600">Page not found.</p>
        <Link
          href={`/writing/notebooks/${notebookId}`}
          className="mt-4 inline-block text-amber-600 hover:underline"
        >
          Back to notebook
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <div className="flex items-center gap-4">
          <Link
            href={`/writing/notebooks/${notebookId}`}
            className="text-sm text-stone-500 hover:text-stone-700"
          >
            ← {notebookTitle}
          </Link>
          <span className="text-sm font-medium text-stone-700">
            Page {page.pageNumber}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-stone-600">
            Paper:
            <select
              value={paperType}
              onChange={(e) => setPaperType(e.target.value as PaperType)}
              className="rounded border border-stone-300 px-2 py-1 text-stone-800"
            >
              {PAPER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm text-stone-600">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="rounded border-stone-300"
            />
            Public
          </label>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="rounded-lg bg-amber-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save"}
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShareOpen((o) => !o)}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100"
              aria-expanded={shareOpen}
              aria-haspopup="true"
            >
              Share
            </button>
            {shareOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  aria-hidden="true"
                  onClick={() => setShareOpen(false)}
                />
                <div className="absolute right-0 top-full z-20 mt-1 w-48 rounded-lg border border-stone-200 bg-white py-1 shadow-lg">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-stone-700 hover:bg-stone-50"
                  >
                    {copyFeedback ? "Link copied" : "Copy link"}
                  </button>
                  <button
                    type="button"
                    onClick={handleShareX}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-stone-700 hover:bg-stone-50"
                  >
                    Share on X
                  </button>
                  <button
                    type="button"
                    onClick={handleShareLinkedIn}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-stone-700 hover:bg-stone-50"
                  >
                    Share on LinkedIn
                  </button>
                  {!isPublic && (
                    <p className="border-t border-stone-100 px-3 py-2 text-xs text-amber-700">
                      Make this page public (toggle above) and save so others can view the link.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Paper + content */}
      <div
        className={`min-h-[500px] rounded-lg border border-stone-300 bg-white shadow-sm ${
          paperType === "ruled"
            ? "ruled-paper"
            : paperType === "graph"
              ? "graph-paper"
              : "math-paper"
        }`}
      >
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onBlur={handleSave}
          placeholder="Write here…"
          className="h-full min-h-[500px] w-full resize-none border-0 bg-transparent p-6 font-serif text-stone-800 focus:outline-none focus:ring-0"
          style={{ lineHeight: 1.8 }}
        />
      </div>

    </div>
  );
}
