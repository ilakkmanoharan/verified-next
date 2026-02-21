import Link from "next/link";
import { notFound } from "next/navigation";
import { getConcept } from "@/lib/concept-trees/data";
import { MarkdownRenderer } from "@/components/problems-new/MarkdownRenderer";

type Props = { params: Promise<{ treeId: string; conceptId: string }> };

export async function generateMetadata({ params }: Props) {
  const { treeId, conceptId } = await params;
  const result = getConcept(treeId, conceptId);
  if (!result) return { title: "Concept — Verified" };
  return { title: `${result.node.label} — Verified` };
}

export default async function ConceptDetailPage({ params }: Props) {
  const { treeId, conceptId } = await params;
  const result = getConcept(treeId, conceptId);
  if (!result) notFound();

  const { tree, node } = result;
  const hasContent = Boolean(node.content?.trim());
  const problemRefs = node.problemRefs ?? [];
  const problemSlugs = node.problemSlugs ?? [];
  const hasProblems = problemRefs.length > 0 || problemSlugs.length > 0;

  return (
    <div className="min-h-screen bg-black">
      <div className="mx-auto max-w-2xl px-4 py-10">
        <Link
          href={`/concept-trees/${treeId}`}
          className="mb-6 inline-block text-sm text-amber-200/80 hover:text-amber-100"
        >
          ← {tree.title}
        </Link>
        <h1 className="text-2xl font-bold text-amber-100">{node.label}</h1>
        <p className="mt-2 text-zinc-400">{node.description}</p>

        {hasContent && (
          <div className="prose prose-invert mt-8 max-w-none">
            <div className="rounded-xl border border-amber-900/40 bg-zinc-950/80 p-6">
              <MarkdownRenderer markdown={node.content!} />
            </div>
          </div>
        )}

        <section className="mt-10">
          <h2 className="text-lg font-semibold text-amber-100">Problems</h2>
          {hasProblems ? (
            <ul className="mt-3 space-y-2">
              {problemRefs.length > 0
                ? problemRefs.map((ref) => (
                    <li key={`${ref.problemSetId}/${ref.taskId}`}>
                      <Link
                        href={`/problems-new/${ref.problemSetId}/${ref.taskId}`}
                        className="text-amber-200/90 hover:text-amber-100 hover:underline"
                      >
                        {ref.title}
                      </Link>
                    </li>
                  ))
                : problemSlugs.map((slug) => {
                    const href = tree.problemSetId
                      ? `/problems-new/${tree.problemSetId}/${slug}`
                      : `/problems/${slug}`;
                    const label =
                      slug === "range-add-lazy"
                        ? "Range Add and Range Sum (Lazy Segment Tree)"
                        : slug.replace(/-/g, " ");
                    return (
                      <li key={slug}>
                        <Link
                          href={href}
                          className="text-amber-200/90 hover:text-amber-100 hover:underline"
                        >
                          {label}
                        </Link>
                      </li>
                    );
                  })}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-zinc-500">
              Problems for this concept will be listed here. (Coming soon.)
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
