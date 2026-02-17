"use client";

import Link from "next/link";
import type { ConceptNode } from "@/lib/concept-trees/data";

const GOLD = {
  border: "border-amber-800",
  bg: "bg-amber-950/40",
  text: "text-amber-100",
  hoverBorder: "hover:border-amber-600",
  hoverBg: "hover:bg-amber-900/30",
};

type Props = {
  node: ConceptNode;
  treeId: string;
  depth: number;
};

export function ConceptTreeNode({ node, treeId, depth }: Props) {
  const href = `/concept-trees/${treeId}/${node.id}`;
  const isCircle = node.shape === "circle";
  const children = node.children ?? [];
  const isPath = children.length === 1;
  const isFan = children.length > 1;

  return (
    <div className="flex flex-col items-center">
      <Link
        href={href}
        className={`
          flex items-center justify-center border-2 text-center font-medium transition-colors
          ${GOLD.border} ${GOLD.bg} ${GOLD.text} ${GOLD.hoverBorder} ${GOLD.hoverBg}
          ${isCircle ? "rounded-full px-5 py-4" : "rounded-2xl px-4 py-3"}
          ${depth === 0 ? "min-w-[10rem] text-base" : "min-w-[8rem] text-sm"}
        `}
        title={node.description}
      >
        <span className="leading-tight">{node.label}</span>
      </Link>

      {isPath && (
        <>
          <div className="my-1 h-4 w-0.5 shrink-0 bg-amber-700/60" aria-hidden />
          <ConceptTreeNode
            node={children[0]}
            treeId={treeId}
            depth={depth + 1}
          />
        </>
      )}

      {isFan && (
        <>
          <div className="my-1 h-4 w-0.5 shrink-0 bg-amber-700/60" aria-hidden />
          <div className="flex flex-wrap items-start justify-center gap-4 pt-2">
            {children.map((child) => (
              <ConceptTreeNode
                key={child.id}
                node={child}
                treeId={treeId}
                depth={depth + 1}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
