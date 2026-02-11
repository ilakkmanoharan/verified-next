# Problems (new) — where the link lives

## Why you don’t see the "Problems (new)" link on main

The **"Problems (new)"** tab and the new problem list (Firestore-synced, Run/Submit, etc.) were built on the **Issue 9** branch (`issue9-model_a`), not on `main`. They were never merged into `main`.

- On **main**: There is no "Problems (new)" tab and no new list. The dashboard only has: Home, Overview, Tests, Profile, Projects.
- On **issue9-model_a**: The dashboard has an extra tab **"Problems (new)"** after "Projects". That tab shows the new list (from Firestore). There is no separate navbar link for it—it’s only visible when you open the **Dashboard** and click that tab.

So the "problems_new" link is the **dashboard tab** "Problems (new)" on the Issue 9 branch. To see it:

1. `git checkout issue9-model_a`
2. Run the app, log in, go to the dashboard (home).
3. Click the last tab: **"Problems (new)"**.

## What we changed on main

- Every **"Problems"** / **"Problem List"** link now points to **`/problems-new`** (navbar, home card, back link from problem detail).
- **`/problems-new`** is a new route. On main it **redirects** to the legacy list (`/problems`, the 3Sum list) so nothing 404s.
- After you **merge Issue 9** into main, replace the redirect in `app/problems-new/page.tsx` with the real new list (e.g. render `ProblemsNewTabContent` or the same list UI) so that "Problems" shows the new list instead of the old one.

## Summary

| Where            | Link / behavior |
|------------------|------------------|
| **Navbar**       | "Problems" → `/problems-new` |
| **Home card**    | "Problem List" → `/problems-new` |
| **Problem detail** | "Back to Problem List" → `/problems-new` |
| **`/problems-new` (main)** | Redirects to `/problems` (legacy list) until Issue 9 is merged. |
| **"Problems (new)" tab**   | Exists only on **issue9-model_a**: Dashboard → last tab. |
