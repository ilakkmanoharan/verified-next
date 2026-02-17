"use client";

import Link from "next/link";

interface Props {
  frameworkId: string;
  /** Optional: "Write" or "Write a lesson" etc. */
  label?: string;
  /** Top of content vs bottom */
  position?: "top" | "bottom";
  className?: string;
}

/** Pencil + document icon (write action). */
function WriteIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {/* Page */}
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      {/* Pencil over corner */}
      <path d="M12 18l-3-3 8-8 3 3-8 8z" />
    </svg>
  );
}

export function WriteLessonButton({
  frameworkId,
  label = "Write",
  position = "top",
  className = "",
}: Props) {
  const href = `/cognitive-gym/lessons/new?framework=${encodeURIComponent(frameworkId)}`;

  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2 rounded-lg border border-zinc-600 bg-zinc-900/80 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:border-amber-700/60 hover:bg-zinc-800 hover:text-amber-100 ${className}`}
    >
      <WriteIcon className="h-5 w-5 shrink-0 text-zinc-400" />
      <span>{label}</span>
    </Link>
  );
}
