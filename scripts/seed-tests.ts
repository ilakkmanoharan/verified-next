/**
 * Seed Firestore with questions and tests.
 * Run: npx tsx scripts/seed-tests.ts
 * Requires: GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_SERVICE_ACCOUNT_PATH
 * pointing to your Firebase service account JSON (download from Firebase Console).
 */
import * as admin from "firebase-admin";
import * as fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { QUESTIONS } from "../data/questions";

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
    console.error(
      "Credentials not found. Check GOOGLE_APPLICATION_CREDENTIALS, FIREBASE_SERVICE_ACCOUNT_PATH, or add private/service-account-key.json"
    );
    process.exit(1);
  }
  const key = JSON.parse(fs.readFileSync(credPath, "utf8"));
  const credential = admin.credential.cert(key);
  return admin.initializeApp({ credential });
}

async function seed() {
  initFirebase();
  const db = admin.firestore();
  const batch = db.batch();
  const questionsRef = db.collection("questions");
  const testsRef = db.collection("tests");

  for (const q of QUESTIONS) {
    const ref = questionsRef.doc(q.questionId);
    batch.set(ref, {
      questionId: q.questionId,
      question: q.question,
      imageUrl: q.imageUrl ?? null,
      severity: q.severity,
      focusArea: q.focusArea,
      options: q.options,
      explanation: q.explanation ?? null,
    });
  }

  const focusAreas = ["java", "python"] as const;
  const levels = ["basic", "medium", "hard", "very_hard", "expert"] as const;
  let testIndex = 0;
  for (const focusArea of focusAreas) {
    for (const level of levels) {
      const questionIds = QUESTIONS.filter(
        (q) => q.focusArea === focusArea && q.severity === level
      )
        .slice(0, 5)
        .map((q) => q.questionId);
      if (questionIds.length < 5) {
        console.warn(
          `Not enough questions for ${focusArea}/${level}, got ${questionIds.length}`
        );
        continue;
      }
      const title = `${focusArea === "java" ? "Java" : "Python"} ${level.replace("_", " ")} – Test 1`;
      const testId = `test-${focusArea}-${level}-1`;
      const ref = testsRef.doc(testId);
      batch.set(ref, {
        focusArea,
        level,
        title,
        questionIds,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      testIndex++;
    }
  }

  await batch.commit();
  console.log(`Seeded ${QUESTIONS.length} questions and ${testIndex} tests.`);
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
