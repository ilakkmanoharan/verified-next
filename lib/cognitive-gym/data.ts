/**
 * Cognitive Gym: mental frameworks by domain.
 * Content aligned with private/specs/cognitive-gym/frameworks.md
 */

export type FrameworkDomain =
  | "system-design"
  | "mathematics"
  | "physics"
  | "chemistry"
  | "universal";

export interface CognitiveFramework {
  id: string;
  domain: FrameworkDomain;
  title: string;
  description: string;
  /** Markdown for detail page */
  body: string;
  /** Ordered steps/phases; shown as numbered list when present */
  phases?: string[];
  /** One-line takeaway */
  tip?: string;
  /** Optional external image URLs for detail page */
  imageUrls?: string[];
}

const DOMAIN_ORDER: FrameworkDomain[] = [
  "system-design",
  "mathematics",
  "physics",
  "chemistry",
  "universal",
];

const DOMAIN_LABELS: Record<FrameworkDomain, string> = {
  "system-design": "System Design",
  mathematics: "Mathematics",
  physics: "Physics",
  chemistry: "Chemistry",
  universal: "Universal (Deep Learning)",
};

export function getDomainLabel(domain: FrameworkDomain): string {
  return DOMAIN_LABELS[domain];
}

export function getDomainOrder(): FrameworkDomain[] {
  return [...DOMAIN_ORDER];
}

export function getFrameworksByDomain(): Record<FrameworkDomain, CognitiveFramework[]> {
  const byDomain: Record<FrameworkDomain, CognitiveFramework[]> = {
    "system-design": [],
    mathematics: [],
    physics: [],
    chemistry: [],
    universal: [],
  };
  FRAMEWORKS.forEach((f) => byDomain[f.domain].push(f));
  return byDomain;
}

export function getFramework(id: string): CognitiveFramework | undefined {
  return FRAMEWORKS.find((f) => f.id === id);
}

export function getAllFrameworkIds(): string[] {
  return FRAMEWORKS.map((f) => f.id);
}

/** Frameworks that have phases — use these for lesson creation (one tab per phase). */
export function getFrameworksWithPhases(): CognitiveFramework[] {
  return FRAMEWORKS.filter((f) => f.phases && f.phases.length > 0);
}

const FRAMEWORKS: CognitiveFramework[] = [
  // ---- System Design ----
  {
    id: "double-diamond",
    domain: "system-design",
    title: "Double Diamond Model",
    description: "Problem and solution exploration in four phases: Discover, Define, Develop, Deliver.",
    phases: [
      "Discover (explore the problem space)",
      "Define (narrow to core problem)",
      "Develop (generate solutions)",
      "Deliver (refine & implement)",
    ],
    body: `The Double Diamond structures innovation: first diverge then converge on the **problem**, then diverge then converge on the **solution**. Convergent and divergent thinking alternate to avoid solving the wrong problem or jumping to a single idea too early.

Very powerful for system design interviews: it gives you a clear narrative (explore problem → define scope → explore solutions → narrow to an approach).`,
    tip: "Very powerful for system design interviews.",
  },
  {
    id: "c4-model",
    domain: "system-design",
    title: "C4 Model",
    description: "Architecture visualization at four levels: Context, Containers, Components, Code.",
    phases: ["Context", "Containers", "Components", "Code"],
    body: `Used to structure architecture discussion so you don't mix zoom levels. Start with **Context** (system and users), then **Containers** (applications/services), then **Components** (major building blocks inside a container), then **Code** (modules/classes) only when needed.

Keeps backend and distributed system explanations clear and scannable.`,
    tip: "Excellent for explaining backend systems clearly.",
  },
  {
    id: "first-principles",
    domain: "system-design",
    title: "First Principles Thinking",
    description: "Break problems into fundamental truths, remove assumptions, rebuild from scratch.",
    body: `* Break problem into physics-level truths  
* Remove assumptions  
* Rebuild from scratch  

Used heavily in performance optimization, distributed systems, and algorithmic design. Avoids "we've always done it this way" and leads to simpler or cheaper solutions.`,
    tip: "Use for performance optimization, distributed systems, and algorithmic design.",
  },
  {
    id: "ooda-loop",
    domain: "system-design",
    title: "OODA Loop",
    description: "Fast decision cycle: Observe, Orient, Decide, Act. Repeat.",
    phases: ["Observe", "Orient", "Decide", "Act"],
    body: `A loop for fast, adaptive decision-making (Col. John Boyd). You **Observe** the situation, **Orient** (update your mental model), **Decide**, and **Act**, then repeat. Speed and accuracy of orientation often matter more than raw speed of action.

Very useful for iterative product and system design, and for explaining how you'd evolve a design with new information.`,
    tip: "Very useful for iterative product/system design.",
  },
  // ---- Mathematics ----
  {
    id: "polya",
    domain: "mathematics",
    title: "Polya's Problem Solving Framework",
    description: "Four steps: Understand, Devise a plan, Carry out the plan, Look back. From George Polya.",
    phases: [
      "Understand the problem",
      "Devise a plan",
      "Carry out the plan",
      "Look back",
    ],
    body: `Classic heuristic for solving math (and many other) problems. Don't jump to formulas—understand the problem first, then plan, execute, then reflect on why it worked and whether there's a simpler or more general approach.

This is like design thinking for math: structure your thinking instead of trial-and-error.`,
    tip: "This is like “design thinking for math.”",
  },
  {
    id: "multi-representation",
    domain: "mathematics",
    title: "Conceptual → Algebraic → Geometric → Numeric",
    description: "Study any topic in four views: conceptual meaning, algebraic formula, geometric visualization, numerical example.",
    body: `When studying any math topic, hit all four:

* **Conceptual meaning** — what is this really saying?  
* **Algebraic formula** — the formal expression  
* **Geometric visualization** — picture or graph  
* **Numerical example** — concrete numbers  

This multi-representation method builds deep understanding and reduces "formula without intuition" or "intuition without rigor."`,
    tip: "This multi-representation method builds deep understanding.",
  },
  {
    id: "abstraction-ladder",
    domain: "mathematics",
    title: "Abstraction Ladder",
    description: "Climb from concrete example → pattern → general formula → proof → meta-structure.",
    body: `* Concrete example  
* Pattern recognition  
* General formula  
* Proof  
* Meta-structure  

This is how mathematicians really think: start with a specific case, spot the pattern, generalize, prove, then see how it fits into a bigger structure. Use it when learning or explaining a new concept.`,
    tip: "This is how mathematicians really think.",
  },
  // ---- Physics ----
  {
    id: "physics-modeling",
    domain: "physics",
    title: "Modeling Framework (Physics)",
    description: "Observe → Build model → Represent mathematically → Predict → Validate.",
    phases: [
      "Observe phenomenon",
      "Build model",
      "Represent mathematically",
      "Predict",
      "Validate",
    ],
    body: `Physics is not memorizing formulas—it is building and refining models. Observe the phenomenon, build a simplified model, represent it mathematically, make predictions, then validate (or refine the model). Repeat.

Use this cycle when studying or explaining any physics topic so the math is clearly tied to the real world.`,
    tip: "Physics is not memorizing formulas. It is building and refining models.",
  },
  {
    id: "dimensional-analysis",
    domain: "physics",
    title: "Dimensional Analysis Framework",
    description: "Identify units, match dimensions, derive equation structure. Prevents many physics mistakes.",
    body: `* Identify units in the problem  
* Match dimensions on both sides of equations  
* Derive equation structure from dimensions alone  

This prevents a large fraction of physics mistakes (wrong powers, missing factors) and often lets you guess the form of an equation before solving.`,
    tip: "This prevents 80% of physics mistakes.",
  },
  {
    id: "energy-force-motion",
    domain: "physics",
    title: "Energy → Force → Motion Hierarchy",
    description: "When stuck: try energy first, then forces, then kinematics.",
    body: `When stuck on a mechanics problem, try in order:

1. **Can I solve using energy?** (conservation, work-energy)  
2. **If not, forces?** (F = ma, free-body diagrams)  
3. **If not, kinematics?** (equations of motion)  

Energy is often simpler when it applies; forces when you need detail (e.g. tension); kinematics when motion is constrained in a standard way.`,
    tip: "Use this order when stuck: energy → forces → kinematics.",
  },
  // ---- Chemistry ----
  {
    id: "structure-properties-function",
    domain: "chemistry",
    title: "Structure → Properties → Function",
    description: "For any compound: What is its structure? What properties emerge? What function does it perform?",
    phases: [
      "What is its structure?",
      "What properties emerge?",
      "What function does it perform?",
    ],
    body: `For any compound or material:

1. **Structure** — molecular/atomic arrangement, bonding  
2. **Properties** — what emerges (reactivity, solubility, strength, etc.)  
3. **Function** — what we use it for (drug, catalyst, material)  

Used heavily in drug discovery, materials science, and organic chemistry. Keeps "why does it do that?" tied to structure.`,
    tip: "Used heavily in drug discovery, materials science, and organic chemistry.",
  },
  {
    id: "reaction-thinking",
    domain: "chemistry",
    title: "Reaction Thinking Framework",
    description: "For any reaction: reactants, driving force, mechanism, intermediates, rate law.",
    body: `When studying a reaction, structure your thinking:

* What are the **reactants** and conditions?  
* What is the **driving force** (e.g. stability, entropy)?  
* What is the **mechanism** (steps)?  
* What are **intermediates**?  
* What is the **rate law**?  

This builds mechanistic thinking instead of memorizing reactions.`,
    tip: "This builds mechanistic thinking.",
  },
  // ---- Universal ----
  {
    id: "feynman-technique",
    domain: "universal",
    title: "Feynman Technique",
    description: "Explain simply → Identify gaps → Refine → Simplify again. From Richard Feynman.",
    phases: [
      "Explain it simply",
      "Identify gaps",
      "Refine",
      "Simplify again",
    ],
    body: `1. Explain the concept in simple terms (as if teaching a beginner).  
2. Identify where you get stuck or hand-wave—those are gaps in your understanding.  
3. Go back to the material and refine.  
4. Simplify your explanation again.  

If you cannot teach it clearly, you don't understand it. Use this for any concept you want to deeply internalize.`,
    tip: "If you cannot teach it clearly, you don't understand it.",
  },
  {
    id: "blooms-taxonomy",
    domain: "universal",
    title: "Bloom's Taxonomy",
    description: "Six levels of mastery: Remember, Understand, Apply, Analyze, Evaluate, Create.",
    phases: [
      "Remember",
      "Understand",
      "Apply",
      "Analyze",
      "Evaluate",
      "Create",
    ],
    body: `Levels of cognitive demand (from basic to highest):

1. **Remember** — recall facts  
2. **Understand** — explain, interpret  
3. **Apply** — use in new situations  
4. **Analyze** — break down, relate parts  
5. **Evaluate** — judge, critique  
6. **Create** — produce something new  

Most students stop at Level 2. True mastery shows at Level 5–6. Tag your practice and goals by level.`,
    tip: "Most students stop at Level 2. True mastery is Level 5–6.",
  },
  {
    id: "systems-thinking",
    domain: "universal",
    title: "Systems Thinking",
    description: "Identify components, feedback loops, constraints, and emergent behavior.",
    body: `* **Identify components** — what are the parts and how do they connect?  
* **Identify feedback loops** — reinforcing or balancing  
* **Identify constraints** — limits, bottlenecks  
* **Identify emergent behavior** — system-level effects that aren't obvious from parts  

Works for distributed systems, thermodynamics, chemical equilibria, game theory, and any domain where "the whole is more than the sum of parts."`,
    tip: "Works for distributed systems, thermodynamics, chemical equilibria, and game theory.",
  },
];
