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

// ── Main ────────────────────────────────────────────────────

async function main() {
  const { repo, problemSetPath, token } = readEnv();
  console.log(`Repo:  ${repo}`);
  console.log(`Path:  ${problemSetPath}`);
  console.log(`Token: ${token ? "provided" : "not set (public access)"}`);
  console.log();

  // Step 1: Fetch contents of the problem set path
  console.log(`Fetching contents of ${problemSetPath} ...`);
  const entries = await fetchRepoContents(repo, problemSetPath, token);

  console.log(`Found ${entries.length} entries:`);
  for (const entry of entries) {
    console.log(`  [${entry.type}] ${entry.name} (${entry.path})`);
  }

  // Step 2: Filter to directories only (task folders)
  const taskFolders = entries.filter((e) => e.type === "dir");
  console.log(`\nTask folders (dirs): ${taskFolders.length}`);
  for (const folder of taskFolders) {
    console.log(`  ${folder.name}`);
  }

  if (taskFolders.length === 0) {
    console.log("No task folders found. Nothing to load.");
    return;
  }

  // Phases 9-11 will add: parse metadata/problem/tests, upsert to Firestore
  console.log("\n(Phases 8-11 will implement per-folder parsing and Firestore upsert.)");

  // Initialize Firebase to validate credentials early
  const _db = initFirebase();
  console.log("Firebase initialized successfully.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
