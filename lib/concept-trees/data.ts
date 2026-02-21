/**
 * Concept tree data: nodes with id, label, description, shape, and optional children.
 * Used for the Labs → Concept Trees feature.
 */

export type NodeShape = "circle" | "rounded";

export interface ConceptNode {
  id: string;
  label: string;
  description: string;
  shape: NodeShape;
  /** Optional rich content for the concept detail page (markdown or plain text). */
  content?: string;
  /** Optional: problem slugs or IDs to show "Problems based on this concept". Placeholder if empty. */
  problemSlugs?: string[];
  /** Optional: problems from any problem set (taskId, problemSetId, title). When set, used instead of problemSlugs for the Problems list. */
  problemRefs?: { taskId: string; problemSetId: string; title: string }[];
  children?: ConceptNode[];
}

export interface ConceptTreeMeta {
  id: string;
  title: string;
  description: string;
  root: ConceptNode;
  /** If set, concept problem links use /problems-new/{problemSetId}/{taskId} for each problemSlugs entry. */
  problemSetId?: string;
}

/** Flatten tree to a map id -> node for lookup. */
export function flattenTree(root: ConceptNode): Map<string, ConceptNode> {
  const map = new Map<string, ConceptNode>();
  function visit(node: ConceptNode) {
    map.set(node.id, node);
    node.children?.forEach(visit);
  }
  visit(root);
  return map;
}

/** All trees keyed by tree id. Order here determines order on the index page. */
export const conceptTrees: Record<string, ConceptTreeMeta> = {
  /** Original Segment Tree: root = Segment Tree, children = Core Idea, Basic ST, variants. */
  "segment-tree": {
    id: "segment-tree",
    title: "Segment Tree",
    description: "Concepts and variants for range queries and updates.",
    problemSetId: "problem-sets1",
    root: {
      id: "segment-tree",
      label: "Segment Tree",
      description:
        "A binary tree for range queries and point/range updates. Divide the array into segments, store aggregates, combine in O(log n).",
      shape: "circle",
      children: [
        {
          id: "core-idea",
          label: "Core Idea",
          description:
            "Range queries, point/range updates, divide segments → aggregate → combine in O(log n).",
          shape: "rounded",
          children: [
            {
              id: "tree-structure",
              label: "Tree Structure",
              description:
                "Root = full range [0, n-1]; left/right children = halves; leaves = elements.",
              shape: "rounded",
            },
            {
              id: "merge-function",
              label: "Merge Function",
              description:
                "Associative combine: sum, min, max, GCD. Defines how children aggregate.",
              shape: "rounded",
            },
          ],
        },
        {
          id: "basic-segment-tree",
          label: "Basic Segment Tree",
          description: "Point update, range query. Fixed array. Range sum/min/max/XOR.",
          shape: "rounded",
        },
        {
          id: "lazy-propagation",
          label: "Lazy Propagation",
          description:
            "Range updates via lazy array. Range add/assign/flip without touching every element.",
          shape: "rounded",
        },
        {
          id: "persistent-segment-tree",
          label: "Persistent Segment Tree",
          description:
            "Every update creates a new version. Time-travel queries, K-th smallest in range.",
          shape: "rounded",
        },
        {
          id: "dynamic-segment-tree",
          label: "Dynamic Segment Tree",
          description:
            "Huge or sparse coordinates; nodes created on demand. Geometry, line sweep.",
          shape: "rounded",
        },
      ],
    },
  },
  /** New: dependency path Arrays → Recursion → … → Segment Tree → variants. */
  "segment-tree-path": {
    id: "segment-tree-path",
    title: "Segment Tree (Dependency Path)",
    description:
      "From Arrays → Recursion → Divide & Conquer → Binary Tree → Segment Tree and its variants.",
    problemSetId: "problem-sets1",
    root: {
      id: "arrays",
      label: "Arrays",
      description: "Linear indexed collection. Foundation for range-based data structures.",
      shape: "circle",
      content: `**Arrays** are the fundamental linear structure: contiguous indices, random access in O(1). They are the basis for representing sequences and ranges, which segment trees build on.`,
      problemSlugs: [],
      children: [
        {
          id: "recursion",
          label: "Recursion",
          description: "A function that calls itself to solve smaller subproblems.",
          shape: "rounded",
          content: `**Recursion** is the technique of a function calling itself. Segment tree operations (build, query, update) are naturally expressed recursively: process a range by splitting it and combining results from left and right halves.`,
          problemSlugs: [],
          children: [
            {
              id: "divide",
              label: "Divide",
              description: "Split the problem into smaller subproblems.",
              shape: "rounded",
              content: `**Divide** is the first step: break the problem into smaller subproblems. In a segment tree, we divide the current range into left and right halves.`,
              problemSlugs: [],
              children: [
                {
                  id: "conquer",
                  label: "Conquer",
                  description: "Solve each subproblem (often recursively).",
                  shape: "rounded",
                  content: `**Conquer** means solving each subproblem. In segment trees we recursively query or update the left and right halves until we hit a base case (e.g. leaf or exact range match).`,
                  problemSlugs: [],
                  children: [
                    {
                      id: "combine",
                      label: "Combine",
                      description: "Merge subproblem results into the final result.",
                      shape: "rounded",
                      content: `**Combine** is the third step: merge results from the subproblems using an associative function (sum, min, max, GCD, etc.). In a segment tree, the value at a node = combine(left child, right child).`,
                      problemSlugs: [],
                      children: [
                        {
                          id: "binary-tree",
                  label: "Binary Tree",
                  description: "A tree with at most two children per node.",
                  shape: "rounded",
                  content: `A **binary tree** has at most two children per node. Segment trees use this: the root represents the full range [0, n-1]; left child = left half, right child = right half; leaves = single elements. Height is O(log n).`,
                  problemSlugs: [],
                  children: [
                    {
                      id: "segment-tree",
                      label: "Segment Tree",
                      description:
                        "Binary tree storing range aggregates. Build O(n), query/update O(log n).",
                      shape: "circle",
                      content: `**Segment Tree** is a binary tree where each node stores an aggregate (sum, min, max, GCD, etc.) over a range of the array.

- **Structure:** Root = [0, n-1]; left/right children = halves; leaves = single elements. Often implemented in an array of size ~4N.
- **Operations:** Build O(n), range query O(log n), point update O(log n).
- **Query types:** Sum, min/max, GCD, XOR, or any associative function.
- **Mental model:** A programmable interval calculator — turns O(n) per query into O(log n).`,
                      problemRefs: [
                        { taskId: "robot-energy-strip", problemSetId: "problem-sets2", title: "Robot Energy Strip" },
                      ],
                      children: [
                        {
                          id: "lazy-propagation",
                          label: "Lazy Propagation",
                          description:
                            "Store pending range updates; push only when needed. Supports range add/assign/multiply.",
                          shape: "rounded",
                          content: `**Lazy Propagation** avoids updating every leaf when doing a range update.

- **Why:** Range updates are expensive in a naive tree; we store pending updates in a \`lazy[]\` array and push them down only when we need to query or update a subtree.
- **Supports:** Range add, range assign, range multiply, and mixed operations (advanced).`,
                          problemSlugs: ["range-add-lazy"],
                          children: [
                            {
                              id: "lazy-pending-updates",
                              label: "Pending Updates",
                              description: "Store updates in a lazy array without applying to all leaves yet.",
                              shape: "rounded",
                              content: `**Pending updates** are stored in a \`lazy[]\` array (or similar). When we do a range update, we mark the affected nodes with the pending value instead of recursing to every leaf.`,
                              problemSlugs: [],
                            },
                            {
                              id: "lazy-push-on-demand",
                              label: "Push on Demand",
                              description: "Propagate pending updates only when querying or updating a subtree.",
                              shape: "rounded",
                              content: `**Push on demand** means we only propagate (push) the lazy value to children when we need to read or update that subtree. This keeps range updates O(log n) instead of O(n).`,
                              problemSlugs: [],
                            },
                          ],
                        },
                        {
                          id: "persistent-st",
                          label: "Persistent ST",
                          description:
                            "Versioned structure: each update creates a new version. For time-travel and offline queries.",
                          shape: "rounded",
                          content: `**Persistent Segment Tree** keeps every version after an update.

- Each update creates a new version; old versions remain unchanged (structural sharing).
- **Use cases:** K-th smallest in range, offline range queries, historical data queries.`,
                          problemSlugs: [],
                          children: [
                            {
                              id: "persistent-versioned-updates",
                              label: "Versioned Updates",
                              description: "Each update creates a new version; old versions stay immutable.",
                              shape: "rounded",
                              content: `**Versioned updates** mean every update returns a new root; the old tree is never modified. We can query any past version by keeping a pointer to its root.`,
                              problemSlugs: [],
                            },
                            {
                              id: "persistent-structural-sharing",
                              label: "Structural Sharing",
                              description: "Reuse unchanged nodes across versions to save memory.",
                              shape: "rounded",
                              content: `**Structural sharing** means new versions reuse nodes that were not on the update path. Only O(log n) new nodes are created per update, so total space is O(n + m log n) for m updates.`,
                              problemSlugs: [],
                            },
                            {
                              id: "persistent-historical-queries",
                              label: "Historical Queries",
                              description: "Query past states: K-th in range, offline range queries.",
                              shape: "rounded",
                              content: `**Historical queries** use the version history: e.g. "K-th smallest in range [l, r] at time t", or offline processing of range queries in a given order.`,
                              problemSlugs: [],
                            },
                          ],
                        },
                        {
                          id: "dynamic-st",
                          label: "Dynamic ST",
                          description:
                            "Nodes created on demand. For huge or sparse coordinate ranges (e.g. 10^18).",
                          shape: "rounded",
                          content: `**Dynamic Segment Tree** creates nodes only when needed.

- No fixed array size; works for very large or sparse coordinate ranges (e.g. 10^18).
- Used in geometry, line sweep, and sparse event simulation.`,
                          problemSlugs: [],
                          children: [
                            {
                              id: "dynamic-on-demand-nodes",
                              label: "On-Demand Nodes",
                              description: "Create tree nodes only when a range is first queried or updated.",
                              shape: "rounded",
                              content: `**On-demand nodes** mean we do not allocate the full 4N array. We create a node (often with left/right pointers) only when that segment is touched. Memory is proportional to active ranges.`,
                              problemSlugs: [],
                            },
                            {
                              id: "dynamic-large-coordinates",
                              label: "Large / Sparse Coordinates",
                              description: "When to use: coordinate range is huge (e.g. 10^9 or 10^18) or sparse.",
                              shape: "rounded",
                              content: `**Large or sparse coordinates** are the typical use case: indices might be in [0, 10^18] but we only have O(n) or O(q) updates/queries. A dynamic segment tree (or coordinate compression) avoids allocating the full range.`,
                              problemSlugs: [],
                            },
                          ],
                        },
                        {
                          id: "2d-st",
                          label: "2D ST",
                          description:
                            "Segment tree of segment trees. 2D range queries in O(log² n).",
                          shape: "rounded",
                          content: `**2D Segment Tree** is a segment tree where each node contains another segment tree.

- Handles 2D range queries (rectangle sum, min, max).
- Build and query in O(log² n). Used in computational geometry and image processing.`,
                          problemSlugs: [],
                          children: [
                            {
                              id: "2d-nested-structure",
                              label: "Nested Structure",
                              description: "Outer segment tree over rows; each node holds an inner segment tree over columns.",
                              shape: "rounded",
                              content: `**Nested structure:** The outer segment tree splits the rows; each node stores an entire segment tree over the columns for its row range. So we have "segment tree of segment trees".`,
                              problemSlugs: [],
                            },
                            {
                              id: "2d-rectangle-queries",
                              label: "Rectangle Queries",
                              description: "Query sum, min, or max over any axis-aligned rectangle.",
                              shape: "rounded",
                              content: `**Rectangle queries** ask for aggregate (sum, min, max) over [r1..r2] × [c1..c2]. We combine results from the outer tree (rows) and inner trees (columns) in O(log² n).`,
                              problemSlugs: [],
                            },
                          ],
                        },
                        {
                          id: "segment-tree-beats",
                          label: "Segment Tree Beats",
                          description:
                            "Complex range operations (e.g. range chmin/chmax) using max, second max, and count.",
                          shape: "rounded",
                          content: `**Segment Tree Beats** handles complex range operations.

- **When:** Range chmin, range chmax, or range sum combined with these.
- **Idea:** Maintain max, second max, and count of max in each node; propagate constraints carefully to get correct amortized complexity.`,
                          problemSlugs: [],
                          children: [
                            {
                              id: "beats-range-chmin-chmax",
                              label: "Range Chmin / Chmax",
                              description: "The operations: set a range to min or max with a value.",
                              shape: "rounded",
                              content: `**Range chmin/chmax** are the operations: for each element in a range, set it to min or max of current value and a given value. These are not supported by a standard lazy segment tree and need extra structure.`,
                              problemSlugs: [],
                            },
                            {
                              id: "beats-max-secondmax-count",
                              label: "Max, Second Max, Count",
                              description: "Node metadata needed for correct propagation.",
                              shape: "rounded",
                              content: `Each node stores **max**, **second max**, and **count of max** in its range. This allows deciding when to recurse and how to apply chmin/chmax without touching every leaf.`,
                              problemSlugs: [],
                            },
                            {
                              id: "beats-amortized-propagation",
                              label: "Amortized Propagation",
                              description: "Propagate constraints carefully for correct complexity.",
                              shape: "rounded",
                              content: `**Amortized propagation** means we only push updates when necessary; the analysis shows that over many operations the total work stays bounded (e.g. O((n + q) log n)).`,
                              problemSlugs: [],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
      ],
    },
      ],
    },
  },
  "two-pointers": {
    id: "two-pointers",
    title: "Two Pointers",
    description: "Patterns and techniques using two indices over linear data.",
    root: {
      id: "two-pointers",
      label: "Two Pointers",
      description:
        "Use two indices (pointers) that move over an array or string, often to achieve O(n) with sorted data or invariants.",
      shape: "circle",
      children: [
        {
          id: "left-right-converging",
          label: "Left–Right (Converging)",
          description: "One pointer at start, one at end; move inward. Pair finding, palindrome, sorted arrays.",
          shape: "rounded",
          children: [
            {
              id: "fast-slow",
              label: "Fast–Slow Pointer",
              description: "Different speeds; cycle detection, middle of list, convergence.",
              shape: "rounded",
            },
            {
              id: "same-direction",
              label: "Same-Direction",
              description: "Both move forward; sliding window, invariant maintenance.",
              shape: "rounded",
            },
          ],
        },
        {
          id: "sliding-window",
          label: "Sliding Window",
          description: "Fixed or variable window; one pointer expands, the other restores validity.",
          shape: "rounded",
        },
        {
          id: "partitioning",
          label: "Partitioning",
          description: "Dutch National Flag, in-place partition, pivot-based rearrangement.",
          shape: "rounded",
        },
        {
          id: "invariants",
          label: "Invariants & Recognition",
          description: "Monotonic or window-validity invariant; mental checklist for when two pointers applies.",
          shape: "rounded",
        },
      ],
    },
  },
};

/** Get tree by id; returns undefined if not found. */
export function getConceptTree(treeId: string): ConceptTreeMeta | undefined {
  return conceptTrees[treeId];
}

/** Get a single concept by tree id and concept id. */
export function getConcept(
  treeId: string,
  conceptId: string
): { tree: ConceptTreeMeta; node: ConceptNode } | undefined {
  const tree = conceptTrees[treeId];
  if (!tree) return undefined;
  const map = flattenTree(tree.root);
  const node = map.get(conceptId);
  if (!node) return undefined;
  return { tree, node };
}

/** All tree ids for the index page. */
export const conceptTreeIds = Object.keys(conceptTrees);
