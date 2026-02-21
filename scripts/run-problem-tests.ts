/**
 * Run a problem's test suite locally using your machine's Python — no Piston API.
 *
 * Usage:
 *   npx tsx scripts/run-problem-tests.ts [problem-dir] [solution.py]
 *
 * Examples:
 *   npx tsx scripts/run-problem-tests.ts data/problem-sets2/robot-energy-strip
 *   npx tsx scripts/run-problem-tests.ts data/problem-sets2/robot-energy-strip my_solution.py
 *
 * Defaults: problem-dir = data/problem-sets2/robot-energy-strip, solution = reference.py
 */

import * as fs from "fs";
import * as path from "path";
import { spawnSync } from "child_process";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");

const RUNNER_SUFFIX = `
# Injected runner (JSON-stdio contract)
if __name__ == "__main__":
    import json, sys
    _input = json.load(sys.stdin)
    _result = solve(_input)
    json.dump(_result, sys.stdout)
`;

function prepareCode(code: string): string {
  if (
    code.includes("def solve(") &&
    !code.includes("if __name__")
  ) {
    return code.trimEnd() + RUNNER_SUFFIX;
  }
  return code;
}

function runPython(code: string, stdin: string, timeoutMs: number): { stdout: string; stderr: string; exitCode: number; timedOut: boolean } {
  const tmpFile = path.join(ROOT, ".run-problem-tests-tmp.py");
  fs.writeFileSync(tmpFile, code, "utf8");
  try {
    const result = spawnSync("python3", [tmpFile], {
      input: stdin,
      encoding: "utf8",
      timeout: timeoutMs,
      maxBuffer: 10 * 1024 * 1024,
    });
    const timedOut = result.signal === "SIGTERM" || result.signal === "SIGKILL" || (result.status === null && result.signal != null);
    return {
      stdout: result.stdout ?? "",
      stderr: result.stderr ?? "",
      exitCode: result.status ?? -1,
      timedOut,
    };
  } finally {
    try { fs.unlinkSync(tmpFile); } catch { /* ignore */ }
  }
}

function deepEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

interface TestCase {
  name: string;
  input: unknown;
  expected_output: unknown;
}

interface TestsJson {
  io_mode: string;
  comparison: string;
  tests: TestCase[];
}

function main() {
  const problemDir = path.resolve(ROOT, process.argv[2] || "data/problem-sets2/robot-energy-strip");
  const solutionFile = process.argv[3] ? path.resolve(ROOT, process.argv[3]) : path.join(problemDir, "reference.py");

  const testsPath = path.join(problemDir, "tests.json");
  if (!fs.existsSync(testsPath)) {
    console.error("Missing tests.json in", problemDir);
    process.exit(1);
  }
  if (!fs.existsSync(solutionFile)) {
    console.error("Solution file not found:", solutionFile);
    process.exit(1);
  }

  const testsJson = JSON.parse(fs.readFileSync(testsPath, "utf8")) as TestsJson;
  const code = fs.readFileSync(solutionFile, "utf8");
  const preparedCode = prepareCode(code);

  const timeoutMs = 15000;
  let passed = 0;
  const results: { name: string; ok: boolean; error?: string }[] = [];

  for (const test of testsJson.tests) {
    const stdin = JSON.stringify(test.input);
    const { stdout, stderr, exitCode, timedOut } = runPython(preparedCode, stdin, timeoutMs);

    if (timedOut) {
      results.push({ name: test.name, ok: false, error: "Timeout" });
      continue;
    }
    if (exitCode !== 0 || (stderr && !stdout.trim())) {
      results.push({ name: test.name, ok: false, error: stderr.trim() || `Exit code ${exitCode}` });
      continue;
    }
    let actual: unknown;
    try {
      actual = JSON.parse(stdout.trim());
    } catch {
      results.push({ name: test.name, ok: false, error: `Invalid JSON: ${stdout.trim().slice(0, 150)}` });
      continue;
    }
    const ok = testsJson.comparison === "exact" ? deepEqual(actual, test.expected_output) : JSON.stringify(actual) === JSON.stringify(test.expected_output);
    if (ok) passed++;
    results.push({
      name: test.name,
      ok,
      error: ok ? undefined : `Expected ${JSON.stringify(test.expected_output)}, got ${JSON.stringify(actual)}`,
    });
  }

  for (const r of results) {
    console.log(r.ok ? `  ✓ ${r.name}` : `  ✗ ${r.name}`);
    if (r.error) console.log(`    ${r.error}`);
  }
  console.log("\n" + passed + " / " + testsJson.tests.length + " tests passed");
  process.exit(passed === testsJson.tests.length ? 0 : 1);
}

main();
