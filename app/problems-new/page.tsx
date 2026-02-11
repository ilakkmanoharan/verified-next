"use client";

import Link from "next/link";
import { ProblemsNewTabContent } from "@/components/dashboard/ProblemsNewTabContent";

/**
 * Standalone Problems (new) list page.
 * Same content as the dashboard "Problems (new)" tab — used when opening
 * "Problems" in the navbar or "Problem List" on the home card.
 */
export default function ProblemsNewListPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Problems</h1>
        <Link href="/" className="text-sm text-zinc-400 hover:text-white">
          ← Dashboard
        </Link>
      </div>
      <div className="mt-6">
        <ProblemsNewTabContent />
      </div>
    </div>
  );
}
