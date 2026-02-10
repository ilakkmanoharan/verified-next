# Load Problem Sets Script

Syncs problem sets from a GitHub repository into Firestore so the app can list problems and evaluate user code against stored tests.

## Location

`scripts/load-problem-sets.ts`

## Prerequisites

- Node.js 18+
- A Firebase service account key file (JSON) for the target project
- The GitHub repo containing problem sets (e.g. `ilakkmanoharan/patterns-and-algorithms`)

## Environment Variables

| Variable | Required | Description | Example |
|---|---|---|---|
| `GITHUB_REPO` | Yes | GitHub `owner/repo` containing problems | `ilakkmanoharan/patterns-and-algorithms` |
| `PROBLEM_SET_PATH` | Yes | Path within repo to the problem set folder | `problems/problem-sets1` |
| `GITHUB_TOKEN` | No | GitHub personal access token (for private repos or higher rate limits) | `ghp_xxxx` |

The script also reads the Firebase service account from `serviceAccountKey.json` in the project root (or configure via `GOOGLE_APPLICATION_CREDENTIALS`).

## How to Run

```sh
# From the project root:
GITHUB_REPO=ilakkmanoharan/patterns-and-algorithms \
PROBLEM_SET_PATH=problems/problem-sets1 \
npx tsx scripts/load-problem-sets.ts
```

Or using the npm script:

```sh
GITHUB_REPO=ilakkmanoharan/patterns-and-algorithms \
PROBLEM_SET_PATH=problems/problem-sets1 \
npm run load:problem-sets
```

## What It Does

1. **Reads env** — validates `GITHUB_REPO` and `PROBLEM_SET_PATH` are set.
2. **Initializes Firebase Admin** — connects to Firestore using the service account.
3. **Lists task folders** — calls GitHub Contents API to list subdirectories under `PROBLEM_SET_PATH` (e.g. `two-sum`, `fast-slow-duplicate`).
4. **For each task folder**, fetches and parses:
   - `metadata.json` — title, difficulty, category, tags
   - `problem.md` — problem statement (Markdown)
   - `tests.json` — test cases, comparison mode, tolerances (required; validated)
   - `reference.py` — reference solution (optional)
   - `tutorial.md` — tutorial/walkthrough (optional)
5. **Upserts to Firestore**:
   - `problemSetProblems/{problemSetId}__{taskId}` — one document per problem with all parsed data.
   - `problemSets/{problemSetId}` — one document per problem set with metadata.
6. **Logs summary** — count of problems synced, any skipped folders.

## Idempotency

The script uses deterministic document IDs (`problemSetId__taskId`) and `setDoc` with `{ merge: true }`. Re-running the script safely updates existing documents without creating duplicates.

## Example Output

```
Reading env...
  GITHUB_REPO = ilakkmanoharan/patterns-and-algorithms
  PROBLEM_SET_PATH = problems/problem-sets1
Initializing Firebase Admin...
Listing task folders under problems/problem-sets1...
  Found 3 task folder(s): fast-slow-duplicate, two-sum, 3sum
Processing fast-slow-duplicate...
  Fetched metadata.json, problem.md, tests.json (5 tests), reference.py, tutorial.md
  Upserted problemSetProblems/problem-sets1__fast-slow-duplicate
Processing two-sum...
  ...
Upserted problemSets/problem-sets1
Done. 3 problem(s) synced.
```

## Repo Structure Expected

```
problems/
  problem-sets1/
    fast-slow-duplicate/
      metadata.json      # { title, difficulty, category, tags, ... }
      problem.md         # Problem statement (Markdown)
      tests.json         # { io_mode, comparison, tests: [...] }
      reference.py       # Reference solution (optional)
      tutorial.md        # Tutorial walkthrough (optional)
    two-sum/
      ...
```
