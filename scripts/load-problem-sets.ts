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
  const _db = initFirebase();
  console.log("\nFirebase initialized successfully.");

  // Step 3: For each task folder, fetch metadata.json + problem.md
  console.log(`\nProcessing ${taskFolders.length} tasks for set "${problemSetId}"...\n`);

  const parsed: PartialTaskData[] = [];
  const skippedTasks: string[] = [];

  for (const folder of taskFolders) {
    console.log(`[${folder.taskId}]`);
    const data = await fetchTaskMetadataAndProblem(repo, folder, token);
    if (data) {
      parsed.push(data);
      console.log(`  OK: "${data.title}" (${data.difficulty}) [${data.category.join(", ")}]`);
    } else {
      skippedTasks.push(folder.taskId);
    }
  }

  console.log(`\nParsed: ${parsed.length}  Skipped: ${skippedTasks.length}`);
  if (skippedTasks.length > 0) {
    console.log(`Skipped tasks: ${skippedTasks.join(", ")}`);
  }

  // Phases 10-11: fetch tests.json/reference/tutorial, then upsert to Firestore
  console.log("\n(Phases 10-11 will add tests.json/reference/tutorial parsing and Firestore upsert.)");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
