# Implement Take-test flow (questions, timer, submit, review)

## Summary

The test detail page at `/tests/[testId]` (e.g. "Java basic – Test 1") currently shows a placeholder: **"Take-test flow (questions, timer, submit, review) is coming next."** Users cannot take the test. This issue tracks implementing the full take-test experience: display questions, optional timer, submit answers, and review results.

## Problem

When a user clicks a test from the tests list (e.g. at `/tests`), they land on `/tests/[testId]`. The page shows:

- Test title and metadata (e.g. "5 questions · Basic · Java").
- A placeholder message: "Take-test flow (questions, timer, submit, review) is coming next."
- A "Back to tests" link.

There is no way to answer questions, no timer, no submission, and no review of correct/incorrect answers.

## How to reproduce

1. Ensure tests exist (run `npm run seed:tests` if needed).
2. Log in and go to `/tests`.
3. Click any test (e.g. "Java basic – Test 1").
4. Observe the placeholder and the absence of questions or submit flow.

## Expected behavior

- **Questions:** Load the test’s questions from Firestore (using `questionIds` on the test doc and the `questions` collection). Display one question at a time or a list with one active; show question text, multiple-choice options, and allow selecting an answer.
- **Timer (optional):** Optionally show a countdown or elapsed time for the test.
- **Submit:** A "Submit" or "Finish" action that finalizes the user’s answers and computes a score (e.g. correct / total).
- **Review:** After submit, show which answers were correct/incorrect, correct answers where relevant, and a summary score. Optionally persist the attempt (e.g. in Firestore or local state) for "Tests taken" on the dashboard.

## Scope / deliverables

- Implement the take-test UI on `/tests/[testId]`: fetch test + questions, render questions and choices, capture selections, submit, and show review.
- Use existing Firestore helpers (`getTestDoc`, `getQuestionDoc` or batch fetch by `questionIds`); extend or add types in `types/test.ts` as needed.
- Optional: timer component; optional: save attempt to Firestore (e.g. `test_attempts` or user subcollection).

## Technical notes

- Test document has `questionIds: string[]`; each question is in the `questions` collection.
- Question shape: see `types/test.ts` (e.g. `Question` with `options`, `correctIndex` or similar).
- Current page: `app/tests/[testId]/page.tsx` — replace or extend the placeholder block with the real flow.

## Labels (suggested)

`enhancement` `tests` `feature`

## Related

- Test list: `app/tests/page.tsx`
- Test detail (placeholder): `app/tests/[testId]/page.tsx`
- Firestore: `getTestDoc`, questions collection; types in `types/test.ts`
- Seed data: `scripts/seed-tests.ts`, `data/questions.ts`

<!-- issue: https://github.com/ilakkmanoharan/verified-next/issues/4 -->
