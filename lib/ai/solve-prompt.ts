/**
 * Build the prompt sent to AI models (Grok, ChatGPT) for generating a solution.
 * Ensures the model returns code in the required format: def solve(data): ... returning list of integers.
 */

const STARTER_SNIPPET = `def solve(data):
    pass`;

export function buildSolvePrompt(problemMarkdown: string, title: string): string {
  return `You are a competitive programming assistant. Solve the following problem in Python.

## Problem: ${title}

${problemMarkdown}

## Required format

Your solution MUST define exactly one function with this exact signature:

\`\`\`python
${STARTER_SNIPPET}
\`\`\`

- The function takes a single argument \`data\`: a dict with keys as described in the problem (e.g. \`"arr"\`, \`"operations"\`).
- The function must RETURN a list of integers (the answers for each sum/query operation in order).
- Do NOT add \`if __name__ == "__main__"\` or any I/O code; the runner provides that.
- Begin your response with the exact two lines above, then replace \`pass\` with your implementation. Output only the Python code, no explanation.`;
}
