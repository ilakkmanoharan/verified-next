"use client";

import { useEffect, useState, useMemo } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { getProfileDoc, getUserDoc } from "@/lib/firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import type { Profile } from "@/types/profile";
import type { WorkItem, WorkItemType } from "@/app/api/profile/all-work/route";

const DIFFICULTY_BADGE: Record<string, string> = {
  easy: "text-green-400 bg-green-400/10",
  medium: "text-yellow-400 bg-yellow-400/10",
  hard: "text-red-400 bg-red-400/10",
};

const TYPE_LABEL: Record<WorkItem["type"], string> = {
  design_thinking: "Design Thinking",
  coding_problem: "Coding Problem",
};

const TYPE_COLOR: Record<WorkItem["type"], string> = {
  design_thinking: "text-purple-400 bg-purple-400/10",
  coding_problem: "text-blue-400 bg-blue-400/10",
};

// Type filter chips
const TYPE_CHIPS: Array<{ value: WorkItemType | "all"; label: string }> = [
  { value: "all",             label: "All types"       },
  { value: "design_thinking", label: "Design Thinking" },
  { value: "coding_problem",  label: "Coding Problem"  },
];

// Date filter presets
type DateFilter = "all" | "7d" | "30d" | "90d";
const DATE_CHIPS: Array<{ value: DateFilter; label: string; days: number | null }> = [
  { value: "all", label: "All time",    days: null },
  { value: "7d",  label: "Last 7 days", days: 7    },
  { value: "30d", label: "Last 30 days",days: 30   },
  { value: "90d", label: "Last 90 days",days: 90   },
];

function formatWorkDate(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return "just now";
  const mins = Math.floor(diffSeconds / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
}

export default function PublicProfilePage() {
  const params = useParams();
  const userId = typeof params.userId === "string" ? params.userId : "";
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState<Profile | null | "private">(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [photoURL, setPhotoURL] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const isOwnProfile = currentUser?.uid === userId;
  const [allWork, setAllWork] = useState<WorkItem[]>([]);
  const [allWorkLoading, setAllWorkLoading] = useState(true);

  // Filter state — client-side, applied to the already-fetched allWork array.
  const [filterType, setFilterType] = useState<WorkItemType | "all">("all");
  const [filterDate, setFilterDate] = useState<DateFilter>("all");

  const filteredWork = useMemo(() => {
    let items = allWork;
    if (filterType !== "all") {
      items = items.filter((item) => item.type === filterType);
    }
    if (filterDate !== "all") {
      const preset = DATE_CHIPS.find((c) => c.value === filterDate);
      if (preset?.days != null) {
        const cutoff = new Date(Date.now() - preset.days * 24 * 60 * 60 * 1000);
        items = items.filter((item) => item.date != null && new Date(item.date) >= cutoff);
      }
    }
    return items;
  }, [allWork, filterType, filterDate]);

  const hasActiveFilter = filterType !== "all" || filterDate !== "all";

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const [profileDoc, userDoc] = await Promise.all([
          getProfileDoc(userId),
          getUserDoc(userId),
        ]);
        if (cancelled) return;
        if (!profileDoc) {
          setProfile(isOwnProfile ? null : "private");
          setDisplayName(userDoc?.displayName ?? null);
          setPhotoURL(userDoc?.photoURL ?? null);
          setLoading(false);
          return;
        }
        if (profileDoc.visibility === "private" && !isOwnProfile) {
          setProfile("private");
        } else {
          setProfile(profileDoc);
          setDisplayName(userDoc?.displayName ?? null);
          setPhotoURL(userDoc?.photoURL ?? null);
        }
      } catch {
        setProfile("private");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, isOwnProfile]);

  // Fetch all work items once the profile is confirmed visible.
  useEffect(() => {
    if (!userId || !profile || profile === "private") {
      setAllWorkLoading(false);
      return;
    }
    let cancelled = false;
    fetch(`/api/profile/all-work?userId=${encodeURIComponent(userId)}`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setAllWork(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setAllWork([]);
      })
      .finally(() => {
        if (!cancelled) setAllWorkLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, profile]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  if (profile === "private" || !profile) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-xl font-semibold text-white">
          {profile === "private" ? "This profile is private" : "Profile not found"}
        </h1>
        <p className="mt-2 text-zinc-400">
          {profile === "private"
            ? "The owner has set their profile to private."
            : "This profile does not exist or has not been set up yet."}
        </p>
      </div>
    );
  }

  const avatarUrl = photoURL ?? null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-zinc-700 bg-zinc-800">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt="Profile"
              fill
              className="object-cover"
              sizes="96px"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-zinc-500">
              {displayName?.[0] ?? "?"}
            </div>
          )}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">{displayName ?? "Anonymous"}</h1>
          {profile.headline && (
            <p className="mt-1 text-zinc-300">{profile.headline}</p>
          )}
        </div>
      </div>

      {profile.bio && (
        <section className="mt-8">
          <h2 className="mb-2 text-lg font-semibold text-white">About</h2>
          <p className="text-zinc-400 whitespace-pre-wrap">{profile.bio}</p>
        </section>
      )}

      {profile.experience && profile.experience.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold text-white">Experience</h2>
          <ul className="space-y-4">
            {profile.experience.map((exp, i) => (
              <li key={i} className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
                <p className="font-medium text-white">{exp.role}</p>
                <p className="text-sm text-zinc-400">{exp.company}</p>
                <p className="text-xs text-zinc-500">
                  {exp.startDate}
                  {exp.current ? " – Present" : exp.endDate ? ` – ${exp.endDate}` : ""}
                </p>
                {exp.description && (
                  <p className="mt-2 text-sm text-zinc-400">{exp.description}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {profile.education && profile.education.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold text-white">Education</h2>
          <ul className="space-y-4">
            {profile.education.map((ed, i) => (
              <li key={i} className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
                <p className="font-medium text-white">{ed.degree}</p>
                <p className="text-sm text-zinc-400">{ed.school}</p>
                {ed.field && <p className="text-sm text-zinc-500">{ed.field}</p>}
                <p className="text-xs text-zinc-500">{ed.startDate}{ed.endDate ? ` – ${ed.endDate}` : ""}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {profile.projects && profile.projects.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold text-white">Projects</h2>
          <ul className="space-y-4">
            {profile.projects.map((proj, i) => (
              <li key={i} className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
                <p className="font-medium text-white">{proj.name}</p>
                {proj.description && <p className="mt-1 text-sm text-zinc-400">{proj.description}</p>}
                {proj.link && (
                  <a href={proj.link} target="_blank" rel="noopener noreferrer" className="mt-1 block text-sm text-blue-400 hover:underline">
                    {proj.link}
                  </a>
                )}
                {proj.techStack && proj.techStack.length > 0 && (
                  <p className="mt-1 text-xs text-zinc-500">{proj.techStack.join(", ")}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {profile.certifications && profile.certifications.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold text-white">Certifications</h2>
          <ul className="space-y-3">
            {profile.certifications.map((cert, i) => (
              <li key={i} className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
                <p className="font-medium text-white">{cert.name}</p>
                <p className="text-sm text-zinc-400">{cert.issuer}</p>
                <p className="text-xs text-zinc-500">{cert.date}</p>
                {cert.link && (
                  <a href={cert.link} target="_blank" rel="noopener noreferrer" className="mt-1 block text-sm text-blue-400 hover:underline">
                    View
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {profile.skills && profile.skills.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold text-white">Skills</h2>
          <div className="flex flex-wrap gap-2">
            {profile.skills.map((s, i) => (
              <span key={i} className="rounded-full bg-zinc-700 px-3 py-1 text-sm text-zinc-200">
                {s}
              </span>
            ))}
          </div>
        </section>
      )}

      {(profile.links?.github || profile.links?.linkedin || profile.links?.portfolio) && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold text-white">Links</h2>
          <div className="flex flex-wrap gap-4">
            {profile.links.github && (
              <a href={profile.links.github} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                GitHub
              </a>
            )}
            {profile.links.linkedin && (
              <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                LinkedIn
              </a>
            )}
            {profile.links.portfolio && (
              <a href={profile.links.portfolio} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                Portfolio
              </a>
            )}
          </div>
        </section>
      )}

      {/* All my work */}
      {!allWorkLoading && allWork.length > 0 && (
        <section className="mt-8">
          {/* Header */}
          <div className="mb-3 flex items-baseline gap-2">
            <h2 className="text-lg font-semibold text-white">All my work</h2>
            <span className="text-sm text-zinc-500">
              {hasActiveFilter
                ? `${filteredWork.length} of ${allWork.length}`
                : allWork.length}
            </span>
            {hasActiveFilter && (
              <button
                onClick={() => { setFilterType("all"); setFilterDate("all"); }}
                className="ml-auto text-xs text-zinc-500 hover:text-zinc-300"
              >
                Clear filters ×
              </button>
            )}
          </div>

          {/* Type chips */}
          <div className="mb-2 flex flex-wrap gap-1.5">
            {TYPE_CHIPS.map((chip) => (
              <button
                key={chip.value}
                onClick={() => setFilterType(chip.value)}
                className={[
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  filterType === chip.value
                    ? "bg-blue-600 text-white"
                    : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200",
                ].join(" ")}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Date chips */}
          <div className="mb-4 flex flex-wrap gap-1.5">
            {DATE_CHIPS.map((chip) => (
              <button
                key={chip.value}
                onClick={() => setFilterDate(chip.value)}
                className={[
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  filterDate === chip.value
                    ? "bg-zinc-600 text-white"
                    : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200",
                ].join(" ")}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* List or empty-filter state */}
          {filteredWork.length === 0 ? (
            <p className="rounded-xl border border-zinc-800 py-8 text-center text-sm text-zinc-500">
              No items match these filters.
            </p>
          ) : (
            <div className="overflow-hidden rounded-xl border border-zinc-800">
              {filteredWork.map((item) => (
                <div
                  key={`${item.type}-${item.id}`}
                  className="flex items-center justify-between border-b border-zinc-800/50 px-4 py-3 last:border-0 hover:bg-zinc-800/30"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Link
                        href={item.href}
                        className="truncate text-sm font-medium text-white hover:text-blue-300 hover:underline"
                      >
                        {item.title}
                      </Link>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${TYPE_COLOR[item.type]}`}
                      >
                        {TYPE_LABEL[item.type]}
                      </span>
                    </div>
                    {item.date && (
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {formatWorkDate(item.date)}
                      </p>
                    )}
                  </div>
                  {item.difficulty && (
                    <span
                      className={`ml-4 shrink-0 rounded px-2 py-0.5 text-xs font-medium capitalize ${
                        DIFFICULTY_BADGE[item.difficulty] ?? "text-zinc-400 bg-zinc-400/10"
                      }`}
                    >
                      {item.difficulty}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
