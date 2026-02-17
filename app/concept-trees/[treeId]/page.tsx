import Link from "next/link";
import { notFound } from "next/navigation";
import { getConceptTree } from "@/lib/concept-trees/data";
import { ConceptTreeNode } from "@/components/concept-trees/ConceptTreeNode";

type Props = { params: Promise<{ treeId: string }> };

export async function generateMetadata({ params }: Props) {
  const { treeId } = await params;
  const tree = getConceptTree(treeId);
  if (!tree) return { title: "Concept Tree — Verified" };
  return { title: `${tree.title} — Concept Tree — Verified` };
}

export default async function ConceptTreePage({ params }: Props) {
  const { treeId } = await params;
  const tree = getConceptTree(treeId);
  if (!tree) notFound();

  return (
    <div className="min-h-screen bg-black">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <Link
          href="/concept-trees"
          className="mb-6 inline-block text-sm text-amber-200/80 hover:text-amber-100"
        >
          ← Concept Trees
        </Link>
        <h1 className="text-2xl font-bold text-amber-100">{tree.title}</h1>
        <p className="mt-1 text-zinc-500">{tree.description}</p>
        <div className="mt-10 flex justify-center">
          <ConceptTreeNode node={tree.root} treeId={tree.id} depth={0} />
        </div>
      </div>
    </div>
  );
}
