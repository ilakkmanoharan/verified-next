/**
 * Seed Firestore with LeetCode-style coding problems.
 * Run: npx tsx scripts/seed-problems.ts
 */
import * as admin from "firebase-admin";
import * as fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { PROBLEMS } from "../data/problems";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function getCredPath(): string {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS && fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS))
    return process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH && fs.existsSync(process.env.FIREBASE_SERVICE_ACCOUNT_PATH))
    return process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  const root = path.join(__dirname, "..");
  const inPrivate = path.join(root, "private", "service-account-key.json");
  if (fs.existsSync(inPrivate)) return inPrivate;
  return path.join(root, "service-account-key.json");
}

function initFirebase() {
  if (admin.apps.length > 0) return admin.app();
  const credPath = getCredPath();
  if (!fs.existsSync(credPath)) {
    console.error("Credentials not found. Checked:");
    console.error("  - GOOGLE_APPLICATION_CREDENTIALS / FIREBASE_SERVICE_ACCOUNT_PATH");
    console.error("  - private/service-account-key.json (recommended; folder is in .gitignore)");
    console.error("  - service-account-key.json in project root");
    console.error("");
    console.error("Get the key: Firebase Console → Project settings → Service accounts → Generate new private key");
    process.exit(1);
  }
  const key = JSON.parse(fs.readFileSync(credPath, "utf8"));
  return admin.initializeApp({ credential: admin.credential.cert(key) });
}

async function seed() {
  initFirebase();
  const db = admin.firestore();
  const ref = db.collection("problems");
  const now = admin.firestore.FieldValue.serverTimestamp();
  for (const p of PROBLEMS) {
    await ref.doc(p.problemId).set({ ...p, createdAt: now, updatedAt: now });
  }
  console.log(`Seeded ${PROBLEMS.length} coding problems.`);
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
