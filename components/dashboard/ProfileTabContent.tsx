"use client";

import Link from "next/link";

export function ProfileTabContent() {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
      <h2 className="text-lg font-semibold text-white">Your profile</h2>
      <p className="mt-2 text-sm text-zinc-400">
        View and edit your headline, bio, experience, projects, certifications, and skills.
      </p>
      <Link
        href="/profile"
        className="mt-6 inline-flex rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
      >
        Go to profile
      </Link>
    </div>
  );
}
