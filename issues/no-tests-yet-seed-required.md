# No tests yet — seed script required

## Summary

The Tests tab shows **"No tests yet"** and instructs users to run a seed script to add Java and Python tests. This describes the issue, how to reproduce it, and the fix.

## Problem

When a user opens the Tests section (dashboard → Tests, or `/tests`), the UI displays:

- **Message:** "No tests yet"
- **Instruction:** "Run the seed script to add Java and Python tests: `npm run seed:tests`"
- **Action:** A "Back to home" button

No tests are listed until the seed script has been run and Firestore has been populated.

## How to reproduce

1. Use a fresh project or a Firestore database with no `questions` or `tests` documents.
2. Log in and go to the dashboard.
3. Open the **Tests** tab (or navigate to `/tests`).
4. Observe the "No tests yet" state with the seed command and "Back to home" button.

## Expected behavior

- Either tests are shown (after seeding), or the same empty state is shown with clear setup instructions.
- After running `npm run seed:tests`, the Tests tab should list Java and Python tests.

## Solution / Setup step

Run the seed script so Firestore has test data:

```bash
npm run seed:tests
```

**Prerequisites:**

- Firebase service account key at `private/service-account-key.json` (or set `GOOGLE_APPLICATION_CREDENTIALS` / `FIREBASE_SERVICE_ACCOUNT_PATH`).
- Firestore rules deployed so the app can read `questions` and `tests`.

After seeding, refresh the Tests tab to see the tests.

## Labels (suggested)

`documentation` `setup` `tests` `good first issue`

## Related

- Seed script: `scripts/seed-tests.ts`
- Tests data: `data/questions.ts`
- Firestore collections: `questions`, `tests`

<!-- issue: https://github.com/ilakkmanoharan/verified-next/issues/1 -->
