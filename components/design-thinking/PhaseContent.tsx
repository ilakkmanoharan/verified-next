import type { PhaseId } from "@/types/design-thinking";

interface PhaseContentProps {
  phaseId: PhaseId;
}

const PHASE_CONTENT: Record<
  PhaseId,
  {
    heading: string;
    bullets: string[];
    goal: string;
  }
> = {
  empathize: {
    heading: "Empathize",
    bullets: [
      "Understand the people you're designing for.",
      "Observe users in real contexts.",
      "Listen deeply (interviews, shadowing).",
      "Focus on emotions, pain points, motivations.",
    ],
    goal: "Build genuine human understanding.",
  },
  define: {
    heading: "Define",
    bullets: [
      "Clearly frame the problem.",
      "Synthesize insights from empathy work.",
      "Articulate a sharp problem statement (often as a \"How might we…?\").",
      "Narrow from symptoms to root causes.",
    ],
    goal: "Solve the right problem, not just a visible one.",
  },
  ideate: {
    heading: "Ideate",
    bullets: [
      "Generate possibilities—lots of them.",
      "Brainstorm without judgment.",
      "Explore wild, safe, cheap, risky ideas.",
      "Combine and remix concepts.",
    ],
    goal: "Expand the solution space.",
  },
  prototype: {
    heading: "Prototype",
    bullets: [
      "Make ideas tangible.",
      "Build quick, low-fidelity versions (sketches, mockups, demos).",
      "Focus on learning, not perfection.",
      "Fail fast, learn faster.",
    ],
    goal: "Turn ideas into something you can test.",
  },
  test: {
    heading: "Test",
    bullets: [
      "Learn from real feedback.",
      "Put prototypes in users' hands.",
      "Observe what works and what breaks.",
      "Refine, redefine, or restart.",
    ],
    goal: "Validate assumptions and improve.",
  },
};

export function PhaseContent({ phaseId }: PhaseContentProps) {
  const phase = PHASE_CONTENT[phaseId];

  return (
    <div className="mb-6 rounded-lg border border-zinc-700 bg-zinc-800/50 p-6">
      <h2 className="mb-4 text-2xl font-bold text-white">{phase.heading}</h2>
      <ul className="mb-4 space-y-2">
        {phase.bullets.map((bullet, index) => (
          <li key={index} className="flex items-start gap-2 text-zinc-300">
            <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-blue-500" />
            <span className="text-sm">{bullet}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 border-t border-zinc-700 pt-4">
        <p className="text-sm font-semibold text-blue-400">
          <span className="text-zinc-500">Goal:</span> {phase.goal}
        </p>
      </div>
    </div>
  );
}
