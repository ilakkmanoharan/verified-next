/**
 * Firebase Admin SDK singleton for Next.js API routes.
 *
 * Credential resolution order:
 *   1. FIREBASE_SERVICE_ACCOUNT env var — JSON string of service account key
 *      (preferred for Vercel / serverless; set the whole JSON as one env var)
 *   2. GOOGLE_APPLICATION_CREDENTIALS env var — path to service account key file
 *      (convenient for local dev; same var used by seed scripts)
 *   3. Application Default Credentials (ADC) — automatic in GCP-hosted environments
 *
 * The module is safe to import at build time: when no credentials are present,
 * getAdminDb() returns null and callers should return a 503/500 response.
 */

import * as admin from "firebase-admin";
import * as fs from "fs";

/** Project ID for Firestore; required when using ADC or when cert omits it. */
const PROJECT_ID =
  process.env.GOOGLE_CLOUD_PROJECT ||
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
  "verified-next";

function initAdmin(): admin.app.App | null {
  // Return existing app if already initialised (Next.js hot-reload guard)
  if (admin.apps.length > 0) return admin.app();

  const projectId = { projectId: PROJECT_ID };

  // Option 1: JSON string in env var (Vercel / serverless)
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (serviceAccountJson) {
    try {
      const key = JSON.parse(serviceAccountJson) as admin.ServiceAccount;
      return admin.initializeApp({ credential: admin.credential.cert(key), ...projectId });
    } catch {
      console.error("FIREBASE_SERVICE_ACCOUNT is set but contains invalid JSON.");
    }
  }

  // Option 2: Path to key file in env var (local dev / scripts)
  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (credPath && fs.existsSync(credPath)) {
    try {
      const key = JSON.parse(fs.readFileSync(credPath, "utf8")) as admin.ServiceAccount;
      return admin.initializeApp({ credential: admin.credential.cert(key), ...projectId });
    } catch {
      console.error(`Failed to read service account from: ${credPath}`);
    }
  }

  // Option 3: ADC — works automatically in GCP / Cloud Run / Firebase Hosting
  try {
    return admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      ...projectId,
    });
  } catch {
    // No credentials available (e.g. build environment with no GCP metadata server)
    return null;
  }
}

const adminApp = initAdmin();

/**
 * Returns the Admin Firestore instance, or null if no credentials were found.
 * Callers should return a 503 response when null is returned.
 */
export function getAdminDb(): admin.firestore.Firestore | null {
  if (!adminApp) return null;
  return admin.firestore(adminApp);
}

/**
 * Returns the Admin Auth instance for verifying ID tokens (e.g. in Stripe checkout).
 */
export function getAdminAuth(): admin.auth.Auth | null {
  if (!adminApp) return null;
  return admin.auth(adminApp);
}
