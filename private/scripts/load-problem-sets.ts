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

  console.log(`\nRepo:      ${GITHUB_REPO}`);
  console.log(`Path:      ${PROBLEM_SET_PATH}`);
  console.log(`Token:     ${GITHUB_TOKEN ? "set" : "not set (public rate limit)"}\n`);

  const entries = await fetchRepoContents(GITHUB_REPO, PROBLEM_SET_PATH);
  const taskFolders = listTaskFolders(entries);

  const skipped = entries.length - taskFolders.length;
  console.log(
    `Found ${taskFolders.length} task folder(s) in ${PROBLEM_SET_PATH}` +
      (skipped > 0 ? ` (skipped ${skipped} non-directory file(s))` : "") +
      ":\n"
  );
  for (const folder of taskFolders) {
    console.log(`  taskId: ${folder.name}`);
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
