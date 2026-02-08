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
    console.error("\n❌ Firebase service account key not found!\n");
    console.error("Please set up your credentials using one of these methods:\n");
    console.error("  1. Place the key at: private/service-account-key.json");
    console.error("  2. Set environment variable: GOOGLE_APPLICATION_CREDENTIALS=/path/to/key.json");
    console.error("  3. Set environment variable: FIREBASE_SERVICE_ACCOUNT_PATH=/path/to/key.json\n");
    console.error("To get your service account key:");
    console.error("  → Go to https://console.firebase.google.com");
    console.error("  → Open your project → Project settings → Service accounts");
    console.error("  → Click 'Generate new private key'\n");
    process.exit(1);
  }
  try {
    const key = JSON.parse(fs.readFileSync(credPath, "utf8"));
    const credential = admin.credential.cert(key);
    console.log(`\n✓ Using service account key: ${credPath}\n`);
    return admin.initializeApp({ credential });
  } catch (error) {
    console.error("\n❌ Failed to parse service account key:");
    console.error(`   ${(error as Error).message}\n`);
    console.error("Make sure the file is a valid JSON file downloaded from Firebase Console.\n");
    process.exit(1);
  }
}

async function seed() {
  console.log("Starting seed process...\n");
  initFirebase();
  const db = admin.firestore();
  const batch = db.batch();
  const questionsRef = db.collection("questions");
  const testsRef = db.collection("tests");

  console.log(`Adding ${QUESTIONS.length} questions to Firestore...`);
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
  const createdTests: string[] = [];

  console.log("Creating tests from questions...\n");
  for (const focusArea of focusAreas) {
    for (const level of levels) {
      const questionIds = QUESTIONS.filter(
        (q) => q.focusArea === focusArea && q.severity === level
      )
        .slice(0, 5)
        .map((q) => q.questionId);
      if (questionIds.length < 5) {
        console.warn(
          `⚠️  Skipping ${focusArea}/${level}: only ${questionIds.length} questions available (need 5)`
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
      createdTests.push(title);
      testIndex++;
    }
  }

  console.log("Committing to Firestore...\n");
  await batch.commit();

  console.log("✅ Seed completed successfully!\n");
  console.log(`📝 Seeded ${QUESTIONS.length} questions`);
  console.log(`📋 Created ${testIndex} tests:\n`);
  createdTests.forEach((title, idx) => {
    console.log(`   ${idx + 1}. ${title}`);
  });
  console.log("\n🎉 Next steps:");
  console.log("   1. Deploy Firestore rules: firebase deploy --only firestore:rules");
  console.log("   2. Open the Tests page in your app");
  console.log("   3. Start taking assessments!\n");
}

seed().catch((e) => {
  console.error("\n❌ Seed failed with error:\n");
  console.error(`   ${e.message}\n`);
  if (e.code === "permission-denied" || e.message.includes("permission")) {
    console.error("This might be a permissions issue. Make sure:");
    console.error("  • Your service account has the required permissions");
    console.error("  • You're using the correct Firebase project\n");
  } else if (e.code === "unavailable") {
    console.error("Cannot connect to Firestore. Check your internet connection.\n");
  }
  console.error("For help, see SEED-TESTS.md or check the Firebase Console.\n");
  process.exit(1);
});
