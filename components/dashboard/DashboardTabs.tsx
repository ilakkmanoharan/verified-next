"use client";

export type DashboardTab = "home" | "overview" | "tests" | "profile" | "projects" | "problems-new";

interface DashboardTabsProps {
  active: DashboardTab;
  onSelect: (tab: DashboardTab) => void;
}

const TABS: { id: DashboardTab; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "overview", label: "Overview" },
  { id: "tests", label: "Tests" },
  { id: "profile", label: "Profile" },
  { id: "projects", label: "Projects" },
  { id: "problems-new", label: "Problems (new)" },
];

export function DashboardTabs({ active, onSelect }: DashboardTabsProps) {
  return (
    <div className="border-b border-zinc-800">
      <nav className="flex gap-1" aria-label="Dashboard tabs">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            className={`border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
              active === id
                ? "border-blue-500 text-white"
                : "border-transparent text-zinc-400 hover:border-zinc-600 hover:text-zinc-300"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
