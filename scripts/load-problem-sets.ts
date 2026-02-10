/**
 * Load problem sets from a GitHub repo into Firestore.
 *
 * Env:
 *   GITHUB_REPO          — e.g. "ilakkmanoharan/patterns-and-algorithms"
 *   PROBLEM_SET_PATH     — e.g. "problems/problem-sets1"
 *   GITHUB_TOKEN          — optional; for higher rate limit / private repos
 *
 * Run: npx tsx scripts/load-problem-sets.ts
 */

import * as admin from "firebase-admin";
import * as fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── GitHub API types ────────────────────────────────────────

interface GitHubContentEntry {
  name: string;
  path: string;
  type: "file" | "dir" | "symlink" | "submodule";
  download_url: string | null;
  sha: string;
  size: number;
}

// ── Env ─────────────────────────────────────────────────────

function readEnv() {
  const repo = process.env.GITHUB_REPO;
  const problemSetPath = process.env.PROBLEM_SET_PATH;
  const token = process.env.GITHUB_TOKEN || undefined;

  if (!repo) {
    console.error("Missing env GITHUB_REPO (e.g. ilakkmanoharan/patterns-and-algorithms)");
    process.exit(1);
  }
  if (!problemSetPath) {
    console.error("Missing env PROBLEM_SET_PATH (e.g. problems/problem-sets1)");
    process.exit(1);
  }

  return { repo, problemSetPath, token };
}

// ── Firebase init (reuses pattern from seed-problems.ts) ────

function getCredPath(): string {
  if (
    process.env.GOOGLE_APPLICATION_CREDENTIALS &&
    fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS)
  )
    return process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH &&
    fs.existsSync(process.env.FIREBASE_SERVICE_ACCOUNT_PATH)
  )
    return process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  const root = path.join(__dirname, "..");
  const inPrivate = path.join(root, "private", "service-account-key.json");
  if (fs.existsSync(inPrivate)) return inPrivate;
  return path.join(root, "service-account-key.json");
}

function initFirebase(): admin.firestore.Firestore {
  if (admin.apps.length === 0) {
    const credPath = getCredPath();
    if (!fs.existsSync(credPath)) {
      console.error("Firebase credentials not found. Checked:");
      console.error("  - GOOGLE_APPLICATION_CREDENTIALS / FIREBASE_SERVICE_ACCOUNT_PATH");
      console.error("  - private/service-account-key.json");
      console.error("  - service-account-key.json in project root");
      process.exit(1);
    }
    const key = JSON.parse(fs.readFileSync(credPath, "utf8"));
    admin.initializeApp({ credential: admin.credential.cert(key) });
  }
  return admin.firestore();
}

// ── GitHub API helpers ──────────────────────────────────────

function githubHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "load-problem-sets-script",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

/**
 * Fetch contents listing from GitHub API.
 * GET /repos/{owner}/{repo}/contents/{path}
 */
export async function fetchRepoContents(
  repo: string,
  contentPath: string,
  token?: string
): Promise<GitHubContentEntry[]> {
  const url = `https://api.github.com/repos/${repo}/contents/${contentPath}`;
  const res = await fetch(url, { headers: githubHeaders(token) });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub API ${res.status} for ${url}: ${body}`);
  }
  const data = await res.json();
  if (!Array.isArray(data)) {
    throw new Error(`Expected array from GitHub contents API for ${contentPath}, got ${typeof data}`);
  }
  return data as GitHubContentEntry[];
}

/**
 * Fetch raw file content from GitHub (using download_url or raw API).
 */
export async function fetchFileContent(
  repo: string,
  filePath: string,
  token?: string
): Promise<string> {
  const url = `https://raw.githubusercontent.com/${repo}/main/${filePath}`;
  const res = await fetch(url, { headers: githubHeaders(token) });
  if (!res.ok) {
    throw new Error(`GitHub raw ${res.status} for ${filePath}`);
  }
  return res.text();
}

// ── Metadata type (matches metadata.json in each task folder) ─

interface TaskMetadata {
  id?: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  category: string | string[];
  tags?: string[];
  resource_limits?: { time_ms?: number; memory_mb?: number };
  solution_language?: string;
}

/**
 * Fetch raw file content; return null (instead of throwing) if 404.
 */
async function fetchFileContentOptional(
  repo: string,
  filePath: string,
  token?: string
): Promise<string | null> {
  const url = `https://raw.githubusercontent.com/${repo}/main/${filePath}`;
  const res = await fetch(url, { headers: githubHeaders(token) });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`GitHub raw ${res.status} for ${filePath}`);
  }
  return res.text();
}

// ── Per-task parsing ────────────────────────────────────────

/** Partial document built from metadata.json + problem.md (Phase 9). */
interface PartialTaskData {
  taskId: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  category: string[];
  tags: string[];
  problemMarkdown: string;
  resourceLimits?: { time_ms?: number; memory_mb?: number };
  solutionLanguage: string;
}

/** Full task data after adding tests.json, reference.py, tutorial.md (Phase 10). */
interface FullTaskData extends PartialTaskData {
  testsJson: ParsedTestsJson;
  referenceSolution?: string;
  tutorialMarkdown?: string;
}

/** Parsed tests.json shape (matches Design §2 / types/problemSet.ts TestsJson). */
interface ParsedTestsJson {
  io_mode: string;
  comparison: string;
  float_tolerance?: number;
  tests: { name: string; input: unknown; expected_output: unknown; description?: string }[];
}

/**
 * Fetch and parse metadata.json + problem.md for a single task folder.
 * Returns null if either required file is missing (logs a warning).
 */
async function fetchTaskMetadataAndProblem(
  repo: string,
  folder: TaskFolder,
  token?: string
): Promise<PartialTaskData | null> {
  const metaPath = `${folder.path}/metadata.json`;
  const problemPath = `${folder.path}/problem.md`;

  const [metaRaw, problemMd] = await Promise.all([
    fetchFileContentOptional(repo, metaPath, token),
    fetchFileContentOptional(repo, problemPath, token),
  ]);

  if (!metaRaw) {
    console.warn(`  SKIP ${folder.taskId}: metadata.json not found`);
    return null;
  }
  if (!problemMd) {
    console.warn(`  SKIP ${folder.taskId}: problem.md not found`);
    return null;
  }

  let meta: TaskMetadata;
  try {
    meta = JSON.parse(metaRaw) as TaskMetadata;
  } catch {
    console.warn(`  SKIP ${folder.taskId}: metadata.json is not valid JSON`);
    return null;
  }

  if (!meta.title || !meta.difficulty) {
    console.warn(`  SKIP ${folder.taskId}: metadata.json missing title or difficulty`);
    return null;
  }

  const category = Array.isArray(meta.category) ? meta.category : [meta.category];

  return {
    taskId: folder.taskId,
    title: meta.title,
    difficulty: meta.difficulty,
    category,
    tags: meta.tags ?? [],
    problemMarkdown: problemMd,
    resourceLimits: meta.resource_limits,
    solutionLanguage: meta.solution_language ?? "python",
  };
}

/**
 * Validate parsed tests.json has the required structure.
 */
function validateTestsJson(raw: unknown, taskId: string): ParsedTestsJson | null {
  if (typeof raw !== "object" || raw === null) {
    console.warn(`  SKIP ${taskId}: tests.json is not an object`);
    return null;
  }
  const obj = raw as Record<string, unknown>;

  if (typeof obj.io_mode !== "string") {
    console.warn(`  SKIP ${taskId}: tests.json missing io_mode`);
    return null;
  }
  if (typeof obj.comparison !== "string") {
    console.warn(`  SKIP ${taskId}: tests.json missing comparison`);
    return null;
  }
  if (!Array.isArray(obj.tests) || obj.tests.length === 0) {
    console.warn(`  SKIP ${taskId}: tests.json has no tests array or is empty`);
    return null;
  }

  for (let i = 0; i < obj.tests.length; i++) {
    const t = obj.tests[i] as Record<string, unknown>;
    if (typeof t.name !== "string" || t.input === undefined || t.expected_output === undefined) {
      console.warn(`  SKIP ${taskId}: tests.json test[${i}] missing name, input, or expected_output`);
      return null;
    }
  }

  return {
    io_mode: obj.io_mode,
    comparison: obj.comparison,
    float_tolerance: typeof obj.float_tolerance === "number" ? obj.float_tolerance : undefined,
    tests: obj.tests as ParsedTestsJson["tests"],
  };
}

/**
 * Fetch tests.json (required), reference.py (optional), tutorial.md (optional)
 * for a single task folder. Returns extras or null if tests.json is missing/invalid.
 */
async function fetchTaskExtras(
  repo: string,
  folder: TaskFolder,
  token?: string
): Promise<{ testsJson: ParsedTestsJson; referenceSolution?: string; tutorialMarkdown?: string } | null> {
  const testsPath = `${folder.path}/tests.json`;
  const refPath = `${folder.path}/reference.py`;
  const tutorialPath = `${folder.path}/tutorial.md`;

  const [testsRaw, referenceSolution, tutorialMarkdown] = await Promise.all([
    fetchFileContentOptional(repo, testsPath, token),
    fetchFileContentOptional(repo, refPath, token),
    fetchFileContentOptional(repo, tutorialPath, token),
  ]);

  if (!testsRaw) {
    console.warn(`  SKIP ${folder.taskId}: tests.json not found`);
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(testsRaw);
  } catch {
    console.warn(`  SKIP ${folder.taskId}: tests.json is not valid JSON`);
    return null;
  }

  const testsJson = validateTestsJson(parsed, folder.taskId);
  if (!testsJson) return null;

  console.log(`  tests.json: ${testsJson.tests.length} tests, comparison=${testsJson.comparison}`);
  if (referenceSolution) console.log(`  reference.py: found`);
  if (tutorialMarkdown) console.log(`  tutorial.md: found`);

  return {
    testsJson,
    referenceSolution: referenceSolution ?? undefined,
    tutorialMarkdown: tutorialMarkdown ?? undefined,
  };
}

// ── Task folder discovery ───────────────────────────────────

interface TaskFolder {
  /** Folder name = taskId (e.g. "fast-slow-duplicate") */
  taskId: string;
  /** Full path in repo (e.g. "problems/problem-sets1/fast-slow-duplicate") */
  path: string;
}

/**
 * Derive the problemSetId from a PROBLEM_SET_PATH.
 * e.g. "problems/problem-sets1" → "problem-sets1"
 */
function deriveProblemSetId(problemSetPath: string): string {
  const segments = problemSetPath.replace(/\/+$/, "").split("/");
  return segments[segments.length - 1];
}

/**
 * List task folders (subdirectories only) under the problem set path.
 * Each directory name becomes the taskId.
 */
async function listTaskFolders(
  repo: string,
  problemSetPath: string,
  token?: string
): Promise<TaskFolder[]> {
  const entries = await fetchRepoContents(repo, problemSetPath, token);

  console.log(`Found ${entries.length} entries in ${problemSetPath}:`);
  for (const entry of entries) {
    console.log(`  [${entry.type}] ${entry.name}`);
  }

  const folders = entries
    .filter((e) => e.type === "dir")
    .map((e) => ({ taskId: e.name, path: e.path }));

  const skipped = entries.length - folders.length;
  console.log(`\nTask folders: ${folders.length}` + (skipped > 0 ? ` (skipped ${skipped} files)` : ""));
  for (const f of folders) {
    console.log(`  ${f.taskId}`);
  }

  return folders;
}

// ── Firestore upsert ────────────────────────────────────────

/**
 * Build deterministic document ID: "problemSetId__taskId"
 * e.g. "problem-sets1__fast-slow-duplicate"
 */
function buildDocId(problemSetId: string, taskId: string): string {
  return `${problemSetId}__${taskId}`;
}

/**
 * Upsert a single problemSetProblem document into Firestore.
 * Uses setDoc with merge for idempotency.
 */
async function upsertProblemSetProblem(
  db: admin.firestore.Firestore,
  problemSetId: string,
  task: FullTaskData,
  repo: string,
  problemSetPath: string
): Promise<void> {
  const docId = buildDocId(problemSetId, task.taskId);
  const ref = db.collection("problemSetProblems").doc(docId);

  const doc: Record<string, unknown> = {
    id: docId,
    problemSetId,
    taskId: task.taskId,
    title: task.title,
    difficulty: task.difficulty,
    category: task.category,
    tags: task.tags,
    problemMarkdown: task.problemMarkdown,
    testsJson: task.testsJson,
    solutionLanguage: task.solutionLanguage,
    sourceRepo: repo,
    sourcePath: `${problemSetPath}/${task.taskId}`,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };

  if (task.referenceSolution !== undefined) doc.referenceSolution = task.referenceSolution;
  if (task.tutorialMarkdown !== undefined) doc.tutorialMarkdown = task.tutorialMarkdown;
  if (task.resourceLimits !== undefined) doc.resourceLimits = task.resourceLimits;

  await ref.set(doc, { merge: true });
}

/**
 * Upsert the problemSet document for the set itself.
 */
async function upsertProblemSet(
  db: admin.firestore.Firestore,
  problemSetId: string,
  repo: string,
  problemSetPath: string
): Promise<void> {
  const ref = db.collection("problemSets").doc(problemSetId);
  await ref.set(
    {
      id: problemSetId,
      title: problemSetId, // default title from id; can be overridden later
      sourceRepo: repo,
      sourcePath: problemSetPath,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}

// ── Main ────────────────────────────────────────────────────

async function main() {
  const { repo, problemSetPath, token } = readEnv();
  const problemSetId = deriveProblemSetId(problemSetPath);

  console.log(`Repo:           ${repo}`);
  console.log(`Path:           ${problemSetPath}`);
  console.log(`Problem set ID: ${problemSetId}`);
  console.log(`Token:          ${token ? "provided" : "not set (public access)"}`);
  console.log();

  // Step 1+2: Fetch contents and list task folders
  const taskFolders = await listTaskFolders(repo, problemSetPath, token);

  if (taskFolders.length === 0) {
    console.log("No task folders found. Nothing to load.");
    return;
  }

  // Initialize Firebase
  const db = initFirebase();
  console.log("\nFirebase initialized successfully.");

  // Step 3: For each task folder, fetch all files and build full task data
  console.log(`\nProcessing ${taskFolders.length} tasks for set "${problemSetId}"...\n`);

  const tasks: FullTaskData[] = [];
  const skippedTasks: string[] = [];

  for (const folder of taskFolders) {
    console.log(`[${folder.taskId}]`);

    // Phase 9: metadata.json + problem.md
    const partial = await fetchTaskMetadataAndProblem(repo, folder, token);
    if (!partial) {
      skippedTasks.push(folder.taskId);
      continue;
    }
    console.log(`  metadata: "${partial.title}" (${partial.difficulty}) [${partial.category.join(", ")}]`);

    // Phase 10: tests.json + reference.py + tutorial.md
    const extras = await fetchTaskExtras(repo, folder, token);
    if (!extras) {
      skippedTasks.push(folder.taskId);
      continue;
    }

    tasks.push({ ...partial, ...extras });
    console.log(`  OK`);
  }

  console.log(`\nParsed: ${tasks.length}  Skipped: ${skippedTasks.length}`);
  if (skippedTasks.length > 0) {
    console.log(`Skipped tasks: ${skippedTasks.join(", ")}`);
  }

  if (tasks.length === 0) {
    console.log("No valid tasks to upsert.");
    return;
  }

  // Step 4: Upsert problemSet document
  console.log(`\nUpserting problemSet "${problemSetId}"...`);
  await upsertProblemSet(db, problemSetId, repo, problemSetPath);
  console.log("  OK");

  // Step 5: Upsert each problemSetProblem document
  console.log(`\nUpserting ${tasks.length} problemSetProblem documents...\n`);
  let upserted = 0;
  for (const task of tasks) {
    const docId = buildDocId(problemSetId, task.taskId);
    await upsertProblemSetProblem(db, problemSetId, task, repo, problemSetPath);
    upserted++;
    console.log(`  [${upserted}/${tasks.length}] ${docId} — "${task.title}"`);
  }

  // Summary
  console.log("\n" + "=".repeat(50));
  console.log("Load complete.");
  console.log(`  Problem set:  ${problemSetId}`);
  console.log(`  Upserted:     ${upserted} problems`);
  console.log(`  Skipped:      ${skippedTasks.length} folders`);
  if (skippedTasks.length > 0) {
    console.log(`  Skipped list: ${skippedTasks.join(", ")}`);
  }
  console.log("=".repeat(50));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
