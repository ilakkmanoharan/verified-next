"use client";

import Image from "next/image";
import Link from "next/link";
import type { User } from "firebase/auth";
import type { Profile } from "@/types/profile";

function getHandle(user: User): string {
  if (user.displayName && /^[a-zA-Z0-9_-]+$/.test(user.displayName)) {
    return user.displayName;
  }
  if (user.email) {
    return user.email.split("@")[0];
  }
  return "user";
}

function getDisplayName(user: User, profile: Profile | null): string {
  if (user.displayName?.trim()) return user.displayName.trim();
  if (profile?.headline?.trim()) return profile.headline.trim();
  if (user.email) return user.email.split("@")[0];
  return "Anonymous";
}

interface ProfileSidebarProps {
  user: User;
  profile: Profile | null;
  photoURL: string | null;
}

export function ProfileSidebar({ user, profile, photoURL }: ProfileSidebarProps) {
  const displayName = getDisplayName(user, profile);
  const handle = getHandle(user);
  const links = profile?.links ?? {};
  const hasLinks = links.github || links.linkedin || links.portfolio;
  const certCount = profile?.certifications?.length ?? 0;

  return (
    <aside className="w-full shrink-0 md:w-64 lg:w-72">
      <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-4 md:sticky md:top-6 shadow-sm">
        <div className="flex flex-col items-center text-center md:items-start md:text-left">
          <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-full border-2 border-amber-200 bg-white">
            {photoURL ? (
              <Image
                src={photoURL}
                alt="Profile"
                fill
                className="object-cover"
                sizes="128px"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-3xl font-semibold text-amber-700/70">
                {displayName[0]?.toUpperCase() ?? "?"}
              </div>
            )}
          </div>
          <h1 className="mt-3 text-base font-bold text-stone-800">{displayName}</h1>
          <p className="text-xs text-stone-500">@{handle}</p>
          <Link
            href="/profile"
            className="mt-2 w-full rounded-lg border border-amber-300/80 bg-white px-3 py-1.5 text-center text-xs font-medium text-stone-600 hover:bg-amber-100/80"
          >
            Edit profile
          </Link>
          <p className="mt-2 text-xs text-stone-500">
            {certCount > 0
              ? `${certCount} certification${certCount !== 1 ? "s" : ""} · `
              : ""}
            Tests coming soon
          </p>
          {hasLinks && (
            <div className="mt-3 flex w-full flex-col gap-2 border-t border-amber-200/80 pt-3">
              {links.github && (
                <a
                  href={links.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-xs text-stone-600 hover:text-stone-900"
                >
                  <span className="text-stone-500">GitHub</span>
                  <span className="truncate">{links.github.replace(/^https?:\/\//, "")}</span>
                </a>
              )}
              {links.linkedin && (
                <a
                  href={links.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-xs text-stone-600 hover:text-stone-900"
                >
                  <span className="text-stone-500">LinkedIn</span>
                  <span className="truncate">{links.linkedin.replace(/^https?:\/\//, "")}</span>
                </a>
              )}
              {links.portfolio && (
                <a
                  href={links.portfolio}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-xs text-stone-600 hover:text-stone-900"
                >
                  <span className="text-stone-500">Portfolio</span>
                  <span className="truncate">{links.portfolio.replace(/^https?:\/\//, "")}</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
