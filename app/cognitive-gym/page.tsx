import Link from "next/link";
import {
  getDomainOrder,
  getDomainLabel,
  getFrameworksByDomain,
} from "@/lib/cognitive-gym/data";

export const metadata = {
  title: "Cognitive Gym — Verified",
  description:
    "Structured mental frameworks for system design, math, physics, chemistry, and deep learning.",
};

export default function CognitiveGymIndexPage() {
  const domainOrder = getDomainOrder();
  const byDomain = getFrameworksByDomain();

  return (
    <div className="min-h-screen bg-black">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Link
          href="/"
          className="mb-6 inline-block text-sm text-amber-200/80 hover:text-amber-100"
        >
          ← Dashboard
        </Link>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-amber-100">Cognitive Gym</h1>
            <p className="mt-2 text-zinc-400">
              Mental frameworks for thinking and learning: system design, mathematics,
              physics, chemistry, and universal deep-learning methods.
            </p>
          </div>
          <Link
            href="/cognitive-gym/lessons"
            className="shrink-0 rounded-lg border border-amber-700/60 bg-amber-950/30 px-4 py-2 text-sm font-medium text-amber-200 hover:bg-amber-900/40"
          >
            My lessons
          </Link>
        </div>

        <div className="mt-10 space-y-12">
          {domainOrder.map((domain) => {
            const frameworks = byDomain[domain];
            if (!frameworks.length) return null;
            return (
              <section key={domain}>
                <h2 className="text-lg font-semibold text-amber-100/90">
                  {getDomainLabel(domain)}
                </h2>
                <ul className="mt-4 space-y-4">
                  {frameworks.map((f) => (
                    <li key={f.id}>
                      <Link
                        href={`/cognitive-gym/${f.id}`}
                        className="block rounded-xl border border-amber-900/50 bg-zinc-950 p-5 transition-colors hover:border-amber-700/60 hover:bg-zinc-900/80"
                      >
                        <h3 className="font-semibold text-amber-100">
                          {f.title}
                        </h3>
                        <p className="mt-1 text-sm text-zinc-500">
                          {f.description}
                        </p>
                        <span className="mt-3 inline-block text-sm text-amber-200/80">
                          Read framework →
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
