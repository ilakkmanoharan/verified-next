"use client";

export type DashboardTab = "home" | "overview" | "tests" | "profile" | "projects" | "labs" | "writing";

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
  { id: "labs", label: "Labs" },
  { id: "writing", label: "Writing" },
];

export function DashboardTabs({ active, onSelect }: DashboardTabsProps) {
  return (
    <div className="border-b border-stone-200">
      <nav className="flex gap-1" aria-label="Dashboard tabs">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            className={`border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
              active === id
                ? "border-amber-500 text-stone-800"
                : "border-transparent text-stone-500 hover:border-stone-300 hover:text-stone-700"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
