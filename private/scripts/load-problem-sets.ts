/**
 * Load problem sets from a GitHub repo into Firestore.
 *
 * Run:
 *   npx tsx private/scripts/load-problem-sets.ts
 *
 * Required env:
 *   GITHUB_REPO          e.g. "ilakkmanoharan/patterns-and-algorithms"
 *   PROBLEM_SET_PATH     e.g. "problems/problem-sets1"
 *
 * Optional env:
 *   GITHUB_TOKEN         Personal access token (higher rate limit; required for private repos)
 *   GOOGLE_APPLICATION_CREDENTIALS  Path to Firebase service account JSON
 *   FIREBASE_SERVICE_ACCOUNT_PATH   Alternative path to service account JSON
 *
 * Design: §4 Load script (private/model-eval/task_feb9/DESIGN-problems-new.md)
 */

import * as admin from "firebase-admin";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import type { TestsJson } from "../../types/evaluate";

// ─── Env ────────────────────────────────────────────────────────────────────

const GITHUB_REPO = process.env.GITHUB_REPO ?? "";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN ?? "";
const PROBLEM_SET_PATH = process.env.PROBLEM_SET_PATH ?? "";

function validateEnv(): void {
  const missing: string[] = [];
  if (!GITHUB_REPO) missing.push("GITHUB_REPO");
  if (!PROBLEM_SET_PATH) missing.push("PROBLEM_SET_PATH");
  if (missing.length > 0) {
    console.error(`Missing required env variable(s): ${missing.join(", ")}`);
    console.error(
      "Usage: GITHUB_REPO=owner/repo PROBLEM_SET_PATH=problems/problem-sets1 npx tsx private/scripts/load-problem-sets.ts"
    );
    process.exit(1);
  }
}

// ─── Firebase admin init ─────────────────────────────────────────────────────

const __dirname = path.dirname(fileURLToPath(import.meta.url));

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
  // Look for service-account-key.json up to two levels above this script
  const root = path.resolve(__dirname, "..", "..");
  const candidates = [
    path.join(root, "private", "service-account-key.json"),
    path.join(root, "service-account-key.json"),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return candidates[candidates.length - 1];
}

function initFirebase(): void {
  if (admin.apps.length > 0) return;
  const credPath = getCredPath();
  if (!fs.existsSync(credPath)) {
    console.error(
      `Firebase service account key not found at: ${credPath}\n` +
        "Set GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_SERVICE_ACCOUNT_PATH env var."
    );
    process.exit(1);
  }
  const key = JSON.parse(fs.readFileSync(credPath, "utf8")) as object;
  admin.initializeApp({ credential: admin.credential.cert(key as admin.ServiceAccount) });
  console.log("Firebase Admin initialised.");
}

// ─── GitHub API ──────────────────────────────────────────────────────────────

/** A single entry from the GitHub Contents API. */
export interface GitHubEntry {
  name: string;
  path: string;
  type: "file" | "dir" | "symlink" | "submodule";
  sha: string;
  size: number;
  url: string;
  html_url: string | null;
  git_url: string | null;
  download_url: string | null;
}

const GITHUB_API_BASE = "https://api.github.com";

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (GITHUB_TOKEN) {
    headers["Authorization"] = `Bearer ${GITHUB_TOKEN}`;
  }
  return headers;
}

/**
 * Fetch the contents of a path in a GitHub repo.
 * Returns an array of GitHubEntry objects (files and directories at that level).
 * Throws on non-200 responses.
 */
export async function fetchRepoContents(
  repo: string,
  repoPath: string
): Promise<GitHubEntry[]> {
  const [owner, repoName] = repo.split("/");
  if (!owner || !repoName) {
    throw new Error(`Invalid GITHUB_REPO format: "${repo}". Expected "owner/repo".`);
  }
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repoName}/contents/${repoPath}`;
  console.log(`Fetching: ${url}`);

  const res = await fetch(url, { headers: buildHeaders() });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `GitHub API error ${res.status} ${res.statusText} for ${url}\n${body}`
    );
  }

  const data = (await res.json()) as GitHubEntry | GitHubEntry[];

  // The API returns an array for directories, a single object for files.
  if (!Array.isArray(data)) {
    throw new Error(
      `Expected a directory listing at "${repoPath}", but got a single file entry. ` +
        "Check that PROBLEM_SET_PATH points to a directory."
    );
  }

  return data;
}

// ─── File content fetch (Phase 9) ────────────────────────────────────────────

/**
 * Fetch a single file's raw text content from a GitHub repo via the Contents API.
 * Returns null if the file is not found (404); throws on other errors.
 * Uses base64 decoding for normal files; falls back to download_url for large files.
 */
export async function fetchFileContent(
  repo: string,
  filePath: string
): Promise<string | null> {
  const [owner, repoName] = repo.split("/");
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repoName}/contents/${filePath}`;

  const res = await fetch(url, { headers: buildHeaders() });
  if (res.status === 404) return null;
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`GitHub API error ${res.status} ${res.statusText} for ${url}\n${body}`);
  }

  const data = (await res.json()) as {
    content?: string;
    encoding?: string;
    download_url?: string | null;
  };

  if (data.encoding === "base64" && data.content) {
    return Buffer.from(data.content.replace(/\n/g, ""), "base64").toString("utf8");
  }

  // Large files: GitHub omits content and provides download_url instead
  if (data.download_url) {
    const rawRes = await fetch(data.download_url);
    if (!rawRes.ok) throw new Error(`Failed to fetch download_url: ${data.download_url}`);
    return rawRes.text();
  }

  return null;
}

// ─── metadata.json parsing (Phase 9) ─────────────────────────────────────────

/** Raw shape of metadata.json as it exists in the repo (snake_case, loose types). */
export interface RawMetadata {
  id?: string;
  title?: string;
  /** May be capitalised, e.g. "Easy" — normalised to lowercase on parse. */
  difficulty?: string;
  /** May be a string or array of strings. */
  category?: string | string[];
  tags?: string[];
  /** Top-level time limit (actual repo shape). */
  time_limit_ms?: number;
  /** Top-level memory limit (actual repo shape). */
  memory_limit_mb?: number;
  /** Language field (actual repo shape: "language" or "solution_language"). */
  language?: string;
  solution_language?: string;
  /** Alternative nested resource_limits (Design §2 shape). */
  resource_limits?: { time_ms?: number; memory_mb?: number };
  /** Ignored extra fields (e.g. cognitive_focus). */
  [key: string]: unknown;
}

/** Validated + normalised partial Firestore document built from metadata + problem.md. */
export interface PartialProblemDoc {
  taskId: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  category: string[];
  tags: string[];
  problemMarkdown: string;
  resourceLimits: { time_ms?: number; memory_mb?: number };
  solutionLanguage: string;
}

/**
 * Parse raw metadata.json content into a typed object.
 * Returns null and logs a warning when required fields (title) are missing.
 */
export function parseMetadata(
  raw: unknown,
  taskId: string
): RawMetadata | null {
  if (typeof raw !== "object" || raw === null) {
    console.warn(`  [skip] ${taskId}: metadata.json is not a JSON object`);
    return null;
  }
  const m = raw as RawMetadata;
  if (!m.title || typeof m.title !== "string") {
    console.warn(`  [skip] ${taskId}: metadata.json missing required field "title"`);
    return null;
  }
  return m;
}

/** Normalise difficulty to lowercase "easy" | "medium" | "hard", defaulting to "medium". */
function normaliseDifficulty(raw: string | undefined): "easy" | "medium" | "hard" {
  const lower = (raw ?? "").toLowerCase().trim();
  if (lower === "easy" || lower === "medium" || lower === "hard") return lower;
  console.warn(`  [warn] Unknown difficulty "${raw}", defaulting to "medium"`);
  return "medium";
}

/** Normalise category to string[]; accepts string or array. */
function normaliseCategory(raw: string | string[] | undefined): string[] {
  if (!raw) return [];
  if (typeof raw === "string") return raw.trim() ? [raw.trim()] : [];
  return (raw as unknown[]).filter((c) => typeof c === "string" && c.trim()) as string[];
}

/**
 * Build the partial Firestore document from parsed metadata and problem.md content.
 */
export function buildPartialDoc(
  taskId: string,
  meta: RawMetadata,
  problemMarkdown: string
): PartialProblemDoc {
  const solutionLanguage =
    (meta.solution_language ?? meta.language ?? "python").toLowerCase();

  // Support both top-level fields (actual repo) and nested resource_limits (Design §2)
  const resourceLimits: { time_ms?: number; memory_mb?: number } = {};
  if (meta.time_limit_ms != null) resourceLimits.time_ms = meta.time_limit_ms;
  if (meta.memory_limit_mb != null) resourceLimits.memory_mb = meta.memory_limit_mb;
  if (meta.resource_limits?.time_ms != null)
    resourceLimits.time_ms ??= meta.resource_limits.time_ms;
  if (meta.resource_limits?.memory_mb != null)
    resourceLimits.memory_mb ??= meta.resource_limits.memory_mb;

  return {
    taskId,
    title: meta.title!,
    difficulty: normaliseDifficulty(meta.difficulty),
    category: normaliseCategory(meta.category),
    tags: Array.isArray(meta.tags)
      ? (meta.tags as unknown[]).filter((t) => typeof t === "string") as string[]
      : [],
    problemMarkdown,
    resourceLimits,
    solutionLanguage,
  };
}

// ─── tests.json parsing (Phase 10) ───────────────────────────────────────────

/**
 * Parse and validate raw tests.json content.
 * Required fields: io_mode, comparison (exact|float_tolerance|unordered), tests[].
 * Returns null and logs a warning when structure is invalid.
 */
export function parseTestsJson(raw: unknown, taskId: string): TestsJson | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    console.warn(`  [skip] ${taskId}: tests.json is not a JSON object`);
    return null;
  }
  const t = raw as Record<string, unknown>;

  if (!t.io_mode) {
    console.warn(`  [skip] ${taskId}: tests.json missing required field "io_mode"`);
    return null;
  }

  const validComparisons = ["exact", "float_tolerance", "unordered"];
  if (!t.comparison || !validComparisons.includes(t.comparison as string)) {
    console.warn(
      `  [skip] ${taskId}: tests.json "comparison" must be one of ${validComparisons.join(", ")}, got "${t.comparison}"`
    );
    return null;
  }

  if (!Array.isArray(t.tests) || t.tests.length === 0) {
    console.warn(`  [skip] ${taskId}: tests.json "tests" must be a non-empty array`);
    return null;
  }

  return t as unknown as TestsJson;
}

// ─── Full problem document (Phase 10) ────────────────────────────────────────

/** Complete Firestore document built from all task files. Used by Phase 11 upsert. */
export interface FullProblemDoc extends PartialProblemDoc {
  /** Parsed tests.json — required; task is skipped if absent or invalid. */
  testsJson: TestsJson;
  /** Content of reference.py — optional. */
  referenceSolution?: string;
  /** Content of tutorial.md — optional. */
  tutorialMarkdown?: string;
}

/**
 * For a single task folder, fetch all five files, parse/validate the required
 * ones, and return a FullProblemDoc.  Returns null if any required file is
 * missing or invalid (metadata.json, problem.md, tests.json).
 */
export async function fetchTaskFiles(
  repo: string,
  taskFolder: GitHubEntry
): Promise<FullProblemDoc | null> {
  const taskId = taskFolder.name;
  const base = taskFolder.path; // e.g. "problems/problem-sets1/fast-slow-duplicate"

  console.log(`\n  → ${taskId}`);

  // Fetch metadata.json (required)
  const metaRaw = await fetchFileContent(repo, `${base}/metadata.json`);
  if (metaRaw === null) {
    console.warn(`  [skip] ${taskId}: metadata.json not found`);
    return null;
  }
  let metaParsed: unknown;
  try {
    metaParsed = JSON.parse(metaRaw);
  } catch {
    console.warn(`  [skip] ${taskId}: metadata.json is not valid JSON`);
    return null;
  }
  const meta = parseMetadata(metaParsed, taskId);
  if (!meta) return null;

  // Fetch problem.md (required)
  const problemMarkdown = await fetchFileContent(repo, `${base}/problem.md`);
  if (problemMarkdown === null) {
    console.warn(`  [skip] ${taskId}: problem.md not found`);
    return null;
  }

  // Fetch tests.json (required)
  const testsRaw = await fetchFileContent(repo, `${base}/tests.json`);
  if (testsRaw === null) {
    console.warn(`  [skip] ${taskId}: tests.json not found`);
    return null;
  }
  let testsParsed: unknown;
  try {
    testsParsed = JSON.parse(testsRaw);
  } catch {
    console.warn(`  [skip] ${taskId}: tests.json is not valid JSON`);
    return null;
  }
  const testsJson = parseTestsJson(testsParsed, taskId);
  if (!testsJson) return null;

  // Fetch reference.py (optional)
  const referenceSolution =
    (await fetchFileContent(repo, `${base}/reference.py`)) ?? undefined;

  // Fetch tutorial.md (optional)
  const tutorialMarkdown =
    (await fetchFileContent(repo, `${base}/tutorial.md`)) ?? undefined;

  const partial = buildPartialDoc(taskId, meta, problemMarkdown);
  const doc: FullProblemDoc = {
    ...partial,
    testsJson,
    ...(referenceSolution !== undefined && { referenceSolution }),
    ...(tutorialMarkdown !== undefined && { tutorialMarkdown }),
  };

  console.log(
    `  [ok]   ${taskId}: "${doc.title}" | ${doc.difficulty} | ` +
      `${doc.category.join(", ") || "(no category)"} | ` +
      `${testsJson.tests.length} test(s) | ` +
      `ref: ${referenceSolution ? "yes" : "no"} | tutorial: ${tutorialMarkdown ? "yes" : "no"}`
  );
  return doc;
}

// ─── Firestore upsert (Phase 11) ─────────────────────────────────────────────

/**
 * Derive the problem set id from the PROBLEM_SET_PATH env var.
 * e.g. "problems/problem-sets1" → "problem-sets1"
 */
export function deriveProblemSetId(problemSetPath: string): string {
  const segment = problemSetPath.split("/").filter(Boolean).pop();
  if (!segment) throw new Error(`Cannot derive problemSetId from path: "${problemSetPath}"`);
  return segment;
}

/** Deterministic document id for a problem: "<problemSetId>__<taskId>" */
export function buildProblemDocId(problemSetId: string, taskId: string): string {
  return `${problemSetId}__${taskId}`;
}

/**
 * Upsert all problem documents into the `problemSetProblems` collection.
 * Uses setDoc with merge so re-runs are idempotent (deterministic ids, updatedAt refresh).
 * Returns the count of documents written.
 */
export async function upsertProblems(
  db: admin.firestore.Firestore,
  problemSetId: string,
  docs: FullProblemDoc[]
): Promise<number> {
  let count = 0;
  for (const doc of docs) {
    const docId = buildProblemDocId(problemSetId, doc.taskId);
    const ref = db.collection("problemSetProblems").doc(docId);

    // Build payload — only include optional fields when present (merge won't delete absent fields)
    const payload: Record<string, unknown> = {
      id: docId,
      problemSetId,
      taskId: doc.taskId,
      title: doc.title,
      difficulty: doc.difficulty,
      category: doc.category,
      tags: doc.tags,
      problemMarkdown: doc.problemMarkdown,
      testsJson: doc.testsJson,
      resourceLimits: doc.resourceLimits,
      solutionLanguage: doc.solutionLanguage,
      sourceRepo: GITHUB_REPO,
      sourcePath: `${PROBLEM_SET_PATH}/${doc.taskId}`,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    if (doc.referenceSolution !== undefined) payload.referenceSolution = doc.referenceSolution;
    if (doc.tutorialMarkdown !== undefined) payload.tutorialMarkdown = doc.tutorialMarkdown;

    await ref.set(payload, { merge: true });
    console.log(`  [upsert] problemSetProblems/${docId}`);
    count++;
  }
  return count;
}

/**
 * Upsert the parent problemSets document.
 */
export async function upsertProblemSet(
  db: admin.firestore.Firestore,
  problemSetId: string
): Promise<void> {
  const ref = db.collection("problemSets").doc(problemSetId);
  // Derive a human-readable title: "problem-sets1" → "Problem Sets 1"
  const title = problemSetId
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  await ref.set(
    {
      id: problemSetId,
      title,
      sourceRepo: GITHUB_REPO,
      sourcePath: PROBLEM_SET_PATH,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
  console.log(`  [upsert] problemSets/${problemSetId}`);
}

// ─── Task folder listing (Phase 8) ───────────────────────────────────────────

/**
 * From the top-level listing of a problem set path, return only the
 * subdirectory entries (type === "dir"). Each directory name is the taskId.
 * Files at the set root (e.g. README.md) are silently skipped.
 */
export function listTaskFolders(entries: GitHubEntry[]): GitHubEntry[] {
  return entries.filter((e) => e.type === "dir");
}

// ─── Entry point ─────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  validateEnv();
  initFirebase();

  const problemSetId = deriveProblemSetId(PROBLEM_SET_PATH);
  const db = admin.firestore();

  console.log(`\nRepo:         ${GITHUB_REPO}`);
  console.log(`Path:         ${PROBLEM_SET_PATH}`);
  console.log(`ProblemSetId: ${problemSetId}`);
  console.log(`Token:        ${GITHUB_TOKEN ? "set" : "not set (public rate limit)"}\n`);

  // ── Step 1: list task folders ────────────────────────────────────────────
  const entries = await fetchRepoContents(GITHUB_REPO, PROBLEM_SET_PATH);
  const taskFolders = listTaskFolders(entries);

  const skippedDirs = entries.length - taskFolders.length;
  console.log(
    `Found ${taskFolders.length} task folder(s) in ${PROBLEM_SET_PATH}` +
      (skippedDirs > 0 ? ` (skipped ${skippedDirs} non-directory file(s))` : "") +
      ":"
  );

  // ── Step 2: fetch & parse all task files ─────────────────────────────────
  const fullDocs: FullProblemDoc[] = [];
  for (const folder of taskFolders) {
    const doc = await fetchTaskFiles(GITHUB_REPO, folder);
    if (doc) fullDocs.push(doc);
  }

  const skippedTasks = taskFolders.length - fullDocs.length;
  console.log(
    `\nParsed ${fullDocs.length}/${taskFolders.length} task(s)` +
      (skippedTasks > 0 ? ` (${skippedTasks} skipped due to missing/invalid files)` : "") +
      "."
  );

  if (fullDocs.length === 0) {
    console.log("Nothing to write. Exiting.");
    return;
  }

  // ── Step 3: upsert to Firestore ──────────────────────────────────────────
  console.log("\nWriting to Firestore...");
  const written = await upsertProblems(db, problemSetId, fullDocs);
  await upsertProblemSet(db, problemSetId);

  console.log(
    `\nDone. Upserted ${written} problem(s) and 1 problem set (${problemSetId}).` +
      (skippedTasks > 0 ? ` Skipped: ${skippedTasks} task(s).` : "")
  );
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
