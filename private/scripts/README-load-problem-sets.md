# load-problem-sets.ts

Syncs problem sets from a GitHub repository into Firestore.
Reads `metadata.json`, `problem.md`, `reference.py`, `tests.json`, and `tutorial.md`
from each task folder and upserts the documents into the `problemSets` and
`problemSetProblems` collections.

---

## Quick start

```bash
GITHUB_REPO=ilakkmanoharan/patterns-and-algorithms \
PROBLEM_SET_PATH=problems/problem-sets1 \
GOOGLE_APPLICATION_CREDENTIALS=./service-account-key.json \
npx tsx private/scripts/load-problem-sets.ts
```

---

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GITHUB_REPO` | **Yes** | `owner/repo` — the GitHub repository containing the problem sets. Example: `ilakkmanoharan/patterns-and-algorithms` |
| `PROBLEM_SET_PATH` | **Yes** | Path inside the repo to the problem set folder. Example: `problems/problem-sets1` |
| `GITHUB_TOKEN` | No | Personal access token. Required for private repos; raises the API rate limit from 60 to 5 000 requests/hour for public repos. |
| `GOOGLE_APPLICATION_CREDENTIALS` | No* | Absolute or relative path to a Firebase service account JSON key file. |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | No* | Alternative path to a service account JSON key file. |

\* At least one credential source must resolve. The script also looks for
`private/service-account-key.json` and `service-account-key.json` in the
project root automatically. Fails with a clear error if none is found.

---

## Credential resolution order

1. `GOOGLE_APPLICATION_CREDENTIALS` env var — path to service account JSON
2. `FIREBASE_SERVICE_ACCOUNT_PATH` env var — alternative path
3. `private/service-account-key.json` (relative to project root)
4. `service-account-key.json` (project root)

---

## What the script does

1. **Validates** required env vars; exits with a usage message if any are missing.
2. **Initialises** Firebase Admin SDK with the resolved service account key.
3. **Lists** the top-level entries of `PROBLEM_SET_PATH` in the GitHub repo
   (via `GET /repos/{owner}/{repo}/contents/{path}`).
4. **Filters** to directories — each directory is treated as one task (problem).
5. For each task folder, **fetches** up to five files:
   - `metadata.json` — title, difficulty, category, tags, resource limits, solution language
   - `problem.md` — problem statement Markdown
   - `reference.py` — reference solution (optional)
   - `tests.json` — test suite (io_mode, comparison, float_tolerance, tests[])
   - `tutorial.md` — solution tutorial (optional)
6. **Upserts** a `problemSetProblems` document with `setDoc(..., { merge: true })`
   using id `{problemSetId}__{taskId}` (e.g. `problem-sets1__fast-slow-duplicate`).
7. **Upserts** the parent `problemSets` document.
8. Prints a summary: `Upserted N problems into problem-sets1`.

---

## Expected repository layout

```
problems/
  problem-sets1/              ← PROBLEM_SET_PATH
    fast-slow-duplicate/      ← one task folder per problem
      metadata.json
      problem.md
      reference.py
      tests.json
      tutorial.md
    two-sum/
      ...
```

### metadata.json shape

```json
{
  "id": "fast-slow-duplicate",
  "title": "Fast & Slow Pointers — Find Duplicate",
  "difficulty": "Easy",
  "category": "Linked List",
  "tags": ["two-pointers"],
  "time_limit_ms": 3000,
  "memory_limit_mb": 128,
  "language": "python"
}
```

Fields are normalised by the script:
- `difficulty` is lowercased (`"Easy"` → `"easy"`)
- `category` string is wrapped in an array if not already an array
- `language` / `solution_language` are both accepted

### tests.json shape

```json
{
  "io_mode": "json-stdio",
  "comparison": "exact",
  "tests": [
    {
      "name": "basic duplicate",
      "input": { "nums": [1, 3, 4, 2, 2] },
      "expected_output": 2
    }
  ]
}
```

`comparison` values: `"exact"` | `"float_tolerance"` | `"unordered"`.
Add `"float_tolerance": 1e-6` when using `"float_tolerance"`.

### reference.py contract

```python
def solve(data):
    # data is the parsed JSON input
    nums = data["nums"]
    ...
    return result
```

The solve function must read from `data` (the parsed JSON input) and return
the result. The evaluate API wraps the function in a JSON-stdio runner
automatically.

---

## Running against a different problem set

```bash
GITHUB_REPO=ilakkmanoharan/patterns-and-algorithms \
PROBLEM_SET_PATH=problems/problem-sets2 \
GOOGLE_APPLICATION_CREDENTIALS=./service-account-key.json \
npx tsx private/scripts/load-problem-sets.ts
```

Each distinct `PROBLEM_SET_PATH` creates a separate `problemSets` document
(id derived from the last path segment, e.g. `problem-sets2`).

---

## After running

- Open the **Problems (new)** tab on the dashboard to confirm the list appears.
- Click a problem title to reach the detail page.
- Confirm the problem statement renders and the Run / Submit buttons work.
