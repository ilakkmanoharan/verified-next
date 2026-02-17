/**
 * Seed Firestore with one Segment Tree (Lazy Propagation) problem:
 * "Range Add and Range Sum" — data/segment-tree-problems/range-add-lazy/
 *
 * Run: npx tsx scripts/seed-segment-tree-problem.ts
 *
 * Requires: GOOGLE_APPLICATION_CREDENTIALS or private/service-account-key.json
 */
import * as admin from "firebase-admin";
import * as fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PROBLEM_SET_ID = "problem-sets1";
const TASK_ID = "range-add-lazy";
const PROBLEM_ID = `${PROBLEM_SET_ID}__${TASK_ID}`;

const DATA_DIR = path.join(__dirname, "..", "data", "segment-tree-problems", TASK_ID);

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

function initFirebase(): void {
  if (admin.apps.length > 0) return;
  const credPath = getCredPath();
  if (!fs.existsSync(credPath)) {
    console.error("Credentials not found. Set GOOGLE_APPLICATION_CREDENTIALS or add private/service-account-key.json");
    process.exit(1);
  }
  const key = JSON.parse(fs.readFileSync(credPath, "utf8"));
  admin.initializeApp({ credential: admin.credential.cert(key) });
}

async function seed(): Promise<void> {
  initFirebase();
  const db = admin.firestore();
  const now = admin.firestore.FieldValue.serverTimestamp();

  const problemMdPath = path.join(DATA_DIR, "problem.md");
  const testsJsonPath = path.join(DATA_DIR, "tests.json");
  const referencePath = path.join(DATA_DIR, "reference.py");

  if (!fs.existsSync(problemMdPath) || !fs.existsSync(testsJsonPath)) {
    console.error("Missing problem.md or tests.json in", DATA_DIR);
    process.exit(1);
  }

  const problemMarkdown = fs.readFileSync(problemMdPath, "utf8");
  const testsJson = JSON.parse(fs.readFileSync(testsJsonPath, "utf8"));
  const referenceSolution = fs.existsSync(referencePath)
    ? fs.readFileSync(referencePath, "utf8")
    : undefined;

  // Firestore rejects nested arrays (e.g. input.operations). Store testsJson as JSON string.
  const testsJsonString = JSON.stringify(testsJson);

  // Ensure problem set exists (merge so we don't overwrite if already present)
  await db.collection("problemSets").doc(PROBLEM_SET_ID).set(
    {
      title: "Patterns & Algorithms",
      sourceRepo: "verified-next",
      sourcePath: "data/segment-tree-problems",
      updatedAt: now,
    },
    { merge: true }
  );

  const problemData = {
    problemSetId: PROBLEM_SET_ID,
    taskId: TASK_ID,
    title: "Range Add and Range Sum (Lazy Segment Tree)",
    difficulty: "medium",
    category: ["Segment Tree"],
    tags: ["segment-tree", "lazy-propagation", "range-query"],
    problemMarkdown,
    testsJson: testsJsonString,
    referenceSolution,
    solutionLanguage: "python",
    sourceRepo: "verified-next",
    sourcePath: `data/segment-tree-problems/${TASK_ID}`,
    updatedAt: now,
  };

  await db.collection("problemSetProblems").doc(PROBLEM_ID).set(problemData, { merge: true });

  console.log("Seeded problem:", PROBLEM_ID);
  console.log("  Title:", problemData.title);
  console.log("  Category:", problemData.category.join(", "));
  console.log("  URL: /problems-new/" + PROBLEM_SET_ID + "/" + TASK_ID);
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
