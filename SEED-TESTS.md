# Seeding tests and questions

This project stores **questions** and **tests** in Firestore. Questions have a unique `questionId`, optional `imageUrl` (Firebase Storage), and **severity** (basic / medium / hard / very_hard / expert). Tests group 5 questions by **focus area** (Java, Python) and level.

## Schema

- **`questions`** collection: each document id = `questionId`. Fields: `questionId`, `question`, `imageUrl` (null or Storage URL), `severity`, `focusArea`, `options` (array of `{ text, correct }`), `explanation`.
- **`tests`** collection: each document has `focusArea`, `level`, `title`, `questionIds` (array of 5 question ids), `createdAt`, `updatedAt`.

## Seed data

- **`data/questions.ts`**: 50 questions (25 Java, 25 Python) across basic → expert. No images; add `imageUrl` later by uploading to Storage and updating the document.
- **`scripts/seed-tests.ts`**: Uploads all questions to `questions` and creates 10 tests (one per focus + level) in `tests`.

## Run the seed

1. **Service account key**: In [Firebase Console](https://console.firebase.google.com) → Project settings → Service accounts → **Generate new private key**. Save the JSON file.
2. **Set credentials** (one of):
   - Put the file in the project root as `service-account-key.json` (already in `.gitignore`), or
   - Set env: `export GOOGLE_APPLICATION_CREDENTIALS=/path/to/key.json` or `FIREBASE_SERVICE_ACCOUNT_PATH=/path/to/key.json`.
3. **Install deps and run**:
   ```bash
   npm install
   npm run seed:tests
   ```
4. **Publish Firestore rules** so the app can read `questions` and `tests` (see `firestore.rules`).

After seeding, the **Tests** page and focus-area links (Java, Python) will list tests from Firestore.
