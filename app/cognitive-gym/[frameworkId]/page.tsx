import Link from "next/link";
import { notFound } from "next/navigation";
import { getFramework } from "@/lib/cognitive-gym/data";
import { MarkdownRenderer } from "@/components/problems-new/MarkdownRenderer";
import { WriteLessonButton } from "@/components/framework-lessons/WriteLessonButton";

type Props = { params: Promise<{ frameworkId: string }> };

export async function generateMetadata({ params }: Props) {
  const { frameworkId } = await params;
  const f = getFramework(frameworkId);
  if (!f) return { title: "Framework — Verified" };
  return { title: `${f.title} — Cognitive Gym — Verified` };
}

export default async function FrameworkDetailPage({ params }: Props) {
  const { frameworkId } = await params;
  const framework = getFramework(frameworkId);
  if (!framework) notFound();

  const hasPhases = framework.phases && framework.phases.length > 0;
  const hasTip = Boolean(framework.tip?.trim());
  const hasBody = Boolean(framework.body?.trim());
  const hasImages =
    framework.imageUrls && framework.imageUrls.length > 0;

  return (
    <div className="min-h-screen bg-black">
      <div className="mx-auto max-w-2xl px-4 py-10">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link
            href="/cognitive-gym"
            className="text-sm text-amber-200/80 hover:text-amber-100"
          >
            ← Cognitive Gym
          </Link>
          {hasPhases && (
            <WriteLessonButton frameworkId={frameworkId} label="Write" />
          )}
        </div>

        <h1 className="text-2xl font-bold text-amber-100">{framework.title}</h1>
        <p className="mt-2 text-zinc-400">{framework.description}</p>

        {hasPhases && (
          <section className="mt-6 rounded-xl border border-amber-900/40 bg-zinc-950/80 p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-amber-200/80">
              Phases / Steps
            </h2>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-zinc-300">
              {framework.phases!.map((phase, i) => (
                <li key={i}>{phase}</li>
              ))}
            </ol>
          </section>
        )}

        {hasBody && (
          <div className="prose prose-invert mt-8 max-w-none">
            <div className="rounded-xl border border-amber-900/40 bg-zinc-950/80 p-6">
              <MarkdownRenderer markdown={framework.body} />
            </div>
          </div>
        )}

        {hasTip && (
          <blockquote className="mt-6 border-l-2 border-amber-500/60 pl-4 text-sm text-amber-100/90">
            <strong>Tip:</strong> {framework.tip}
          </blockquote>
        )}

        {hasImages && (
          <section className="mt-8">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-amber-200/80">
              References
            </h2>
            <ul className="mt-3 space-y-2">
              {framework.imageUrls!.map((url, i) => (
                <li key={i}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="break-all text-sm text-amber-200/90 hover:underline"
                  >
                    Image {i + 1}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
