# [Feature] Problems (new) tab: GitHub-synced problem sets & LeetCode-style evaluation

**Labels:** `enhancement`, `ui`, `backend`, `firebase`  
**Design doc:** `private/model-eval/task_feb9/DESIGN-problems-new.md`

---

## Description

Add a new dashboard tab **"Problems (new)"** (`problems-new`) after the **Projects** tab. Problem content is synced from a GitHub repo ([ilakkmanoharan/patterns-and-algorithms](https://github.com/ilakkmanoharan/patterns-and-algorithms)). Each problem is a folder with a fixed structure (see below). Users write code in a LeetCode-style UI; **Run** executes their solution against the stored test suite and shows per-test results; **Submit** persists the solution and outcome. The user's profile shows **problems solved**: count, category, and link to each problem.

### Problem folder structure (source repo)

**Example:** `problems/problem-sets1/fast-slow-duplicate/` contains:

| File | Purpose |
|------|---------|
| **metadata.json** | Task metadata: id, title, difficulty, category, tags, resource_limits, solution_language. |
| **problem.md** | Problem statement (Markdown). Shown in UI. |
| **reference.py** | Correct/reference solution. Must pass all tests in tests.json. |
| **tests.json** | Test suite: input (JSON), expected_output, comparison rules (io_mode, comparison, float_tolerance). |
| **tutorial.md** | Solution tutorial. Shown in UI (e.g. Tutorial tab). |

### Goals

- **UI:** LeetCode-style problem list and detail (statement from `problem.md`, code editor, Run / Submit, test results).
- **Evaluation:** Correctness = running user code against `tests.json` (JSON-stdio: stdin = test input, stdout = result; compare to `expected_output` with configurable comparison).
- **Content:** Sync from GitHub via a script in `private/` (ad-hoc or periodic); store in Firebase.
- **Profile:** Show problems solved (count, category, link) on own dashboard Profile tab and on public profile.

---

## Acceptance criteria

- [ ] New dashboard tab **"Problems (new)"** appears after **Projects** and shows a list of problems (title, difficulty, category, link to detail).
- [ ] Problem detail page renders `problem.md` (Markdown), provides a code editor and **Run** / **Submit** buttons.
- [ ] **Run** executes the user's code against all tests from Firestore and displays "X/Y tests passed" with per-test pass/fail and expected vs actual.
- [ ] **Submit** runs the same evaluation; if all tests pass, submission is stored with `status: "accepted"`; otherwise `"wrong_answer"`. User sees success/failure and test results.
- [ ] A script in `private/` can load problem sets from the GitHub repo (e.g. `problems/problem-sets1`) into Firestore (problemSets + problemSetProblems). Script is runnable ad-hoc (e.g. `npx tsx private/scripts/load-problem-sets.ts`) with env for repo and path.
- [ ] Firebase schema includes `problemSets` and `problemSetProblems` (and optionally `problemSetSubmissions`). Security rules: read for authenticated users; write for backend/script on problem data; user can create/read own submissions.
- [ ] Profile (dashboard Profile tab and public `/profile/[userId]`) has a **"Problems solved"** section: count of accepted problems and list with category, title, and link to the problem.

---

## Tasks

### Firebase & script

- [ ] Define Firestore collections and types: `problemSets`, `problemSetProblems`, and either extend `submissions` or add `problemSetSubmissions`.
- [ ] Add/update Firestore security rules for new collections.
- [ ] Add Firestore indexes as needed (e.g. problemSetProblems by `problemSetId`; submissions by `userId` + `problemId`).
- [ ] Implement `private/scripts/load-problem-sets.ts`: fetch repo contents (GitHub API or clone), parse each task folder (`metadata.json`, `problem.md`, `reference.py`, `tests.json`, `tutorial.md` — e.g. `problems/problem-sets1/fast-slow-duplicate/`), upsert into `problemSets` and `problemSetProblems`. Env: `GITHUB_REPO`, optional `GITHUB_TOKEN`, `PROBLEM_SET_PATH`.

### Backend (evaluation)

- [ ] Add types for `testsJson` (io_mode, comparison, float_tolerance, tests[]) and test result shape (name, status, expected, actual, executionTimeMs, errorMessage?).
- [ ] Implement evaluation API (e.g. `POST /api/evaluate`): load problem's `testsJson` from Firestore; for each test run user code with stdin = test input (via Piston or sandbox); parse stdout as JSON; compare to expected_output (exact / float_tolerance / unordered); return `allPassed`, `testsPassed`, `testsTotal`, `testResults`.
- [ ] Support **Submit** flow: same evaluation; if all pass write submission (userId, problemId, code, language, status, testResults/testsPassed/testsTotal); return accepted + submissionId or wrong_answer + test results.

### UI

- [ ] Add `problems-new` to `DashboardTabs` and render `ProblemsNewTabContent` in `DashboardLayout` when active.
- [ ] Implement `ProblemsNewTabContent`: fetch problem set(s) and problemSetProblems; show table/cards (title, difficulty, category, link). Optional filters (difficulty, category).
- [ ] Add route for problem detail: e.g. `app/problems-new/[problemSetId]/[taskId]/page.tsx` (or single slug). Left: Markdown from `problemMarkdown`; optional "Tutorial" tab from `tutorialMarkdown`. Right: code editor, language selector, Run, Submit. Display evaluate API response (X/Y passed, per-test expandable).
- [ ] Add **"Problems solved"** section to dashboard Profile tab and to public profile page: query accepted submissions (or problemSetSubmissions), join with problemSetProblems; show count and list (category, title, link to problem).

---

## References

- **Design (full):** `private/model-eval/task_feb9/DESIGN-problems-new.md`
- **Spec (task layout, tests.json, evaluation):** `private/general-prep/prep.md`
- **Source repo:** https://github.com/ilakkmanoharan/patterns-and-algorithms (e.g. `problems/problem-sets1/fast-slow-duplicate/`)
- **Existing:** `DashboardTabs.tsx`, `DashboardLayout.tsx`, `app/profile/[userId]/page.tsx`, `lib/firebase/firestore.ts`, `app/api/run/route.ts`

<!-- issue: https://github.com/ilakkmanoharan/verified-next/issues/9 -->
