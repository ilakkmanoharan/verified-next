"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { getNotebooksByUser } from "@/lib/firebase/firestore-notebooks";
import type { Notebook } from "@/types/notebook";

export default function NotebooksListPage() {
  const { user } = useAuth();
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    getNotebooksByUser(user.uid)
      .then((list) => {
        if (!cancelled) setNotebooks(list);
      })
      .catch(() => {
        if (!cancelled) setNotebooks([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="text-stone-600">Sign in to view your notebooks.</p>
        <Link href="/login" className="mt-4 inline-block text-amber-600 hover:underline">
          Log in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-stone-800">Notebooks</h1>
        <Link
          href="/writing/notebooks/new"
          className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
        >
          Create new notebook
        </Link>
      </div>

      {loading ? (
        <div className="mt-8 flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
        </div>
      ) : notebooks.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-stone-300 bg-white p-8 text-center">
          <p className="text-stone-600">No notebooks yet.</p>
          <Link
            href="/writing/notebooks/new"
            className="mt-4 inline-block text-amber-600 hover:underline"
          >
            Create your first notebook
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-2">
          {notebooks.map((nb) => (
            <li key={nb.id}>
              <Link
                href={`/writing/notebooks/${nb.id}`}
                className="block rounded-lg border border-stone-200 bg-white px-4 py-3 text-stone-800 shadow-sm transition-colors hover:border-amber-300 hover:bg-amber-50/50"
              >
                <span className="font-medium">{nb.title || "Untitled"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-6">
        <Link href="/" className="text-sm text-stone-500 hover:text-stone-700">
          ← Back to dashboard
        </Link>
      </p>
    </div>
  );
}
