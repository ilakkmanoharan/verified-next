# [Feature] Design Thinking: five-phase canvas (Canva-like) under Labs → Patterns & Algorithms

**Labels:** `enhancement`, `ui`, `backend`, `firebase`  
**Design doc / full spec:** `private/model-eval/task-sprint12-2/SPEC-design-thinking.md`

---

## Description

Add a **Design Thinking** workspace where users work through five phases (Empathize, Define, Ideate, Prototype, Test), create visual artifacts per phase (flowcharts, shapes, text, uploaded images), and save everything to the database. The feature is **under the Labs tab, under "Patterns & Algorithms"** (e.g. a second card "Design Thinking" in Labs alongside the existing Patterns & Algorithms card).

**Placement:** Dashboard → **Labs** tab → **Patterns & Algorithms** (section) → **Design Thinking** (card/link into the workspace).

UI is Canva-like: top bar (task title, save, undo/redo, file), left sidebar (Elements/shapes, Text, Uploads, Tools), and a central canvas per phase. Images are stored in Cloud Storage with URLs in Firestore. Tasks are tied to the author; profile shows "All my work" with filter by date and task type (design thinking, coding problem, article, videos).

---

## Five phases (exact copy in UI)

Each phase is a **tab** in the Design Thinking workspace. Show the heading, body, and goal below.

### 1. Empathize
- Understand the people you're designing for.
- Observe users in real contexts.
- Listen deeply (interviews, shadowing).
- Focus on emotions, pain points, motivations.
- **Goal:** Build genuine human understanding.

### 2. Define
- Clearly frame the problem.
- Synthesize insights from empathy work.
- Articulate a sharp problem statement (often as a "How might we…?").
- Narrow from symptoms to root causes.
- **Goal:** Solve the right problem, not just a visible one.

### 3. Ideate
- Generate possibilities—lots of them.
- Brainstorm without judgment.
- Explore wild, safe, cheap, risky ideas.
- Combine and remix concepts.
- **Goal:** Expand the solution space.

### 4. Prototype
- Make ideas tangible.
- Build quick, low-fidelity versions (sketches, mockups, demos).
- Focus on learning, not perfection.
- Fail fast, learn faster.
- **Goal:** Turn ideas into something you can test.

### 5. Test
- Learn from real feedback.
- Put prototypes in users' hands.
- Observe what works and what breaks.
- Refine, redefine, or restart.
- **Goal:** Validate assumptions and improve.

---

## Acceptance criteria

- [ ] **Placement:** Design Thinking is reachable from the **Labs** tab, under **Patterns & Algorithms** (e.g. "Design Thinking" card/link in Labs content alongside Patterns & Algorithms).
- [ ] **Phases:** Five tabs (Empathize, Define, Ideate, Prototype, Test) with the exact phase copy and goal text above; under each tab, a canvas for that phase.
- [ ] **Canvas:** User can add/edit/delete elements (shapes, text, images) per phase; state persisted to Firestore.
- [ ] **Task title:** User can set and edit task title; stored in DB.
- [ ] **Shapes:** Basic shapes (rectangle, line, square, circle) in sidebar; place on canvas.
- [ ] **Text:** Text boxes with fonts, styles, colors.
- [ ] **Images:** Upload images → Cloud Storage; link stored in Firestore; place/move on canvas; cut/copy/paste as specified.
- [ ] **Save:** All changes saved to Firestore (auto-save and/or explicit Save); save status in top bar.
- [ ] **Author:** Every task has `userId`; only author can read/write; Firestore and Storage rules enforce this.
- [ ] **Profile:** Under user profile, list all their work (design thinking + coding + article + video); filter by **date** and **task type**.
- [ ] **Top bar:** Task title (editable), save status, undo/redo, File (new/save).
- [ ] **Left sidebar:** Elements (shapes), Text, Uploads, Tools; collapsible.

---

## Tasks

### Placement & entry

- [ ] Add "Design Thinking" card or link in **Labs** tab content (in `LabsTabContent` or equivalent), under or alongside "Patterns & Algorithms".
- [ ] Add route for Design Thinking workspace (e.g. `/design-thinking` or `/design-thinking/[taskId]`).

### Frontend (canvas & UI)

- [ ] Implement layout: top bar (title, save, undo/redo, file), left sidebar (Elements, Text, Uploads, Tools), main area with phase tabs + canvas.
- [ ] Implement five phase tabs with exact copy (Empathize … Test) and one canvas per phase (or equivalent state).
- [ ] Canvas: place shapes (rectangle, line, square, circle), text boxes (fonts, styles, colors), and images; move, resize, delete; cut/copy/paste.
- [ ] Sidebar: Elements (basic shapes), Text (add text box + font/size/color controls), Uploads (upload list, place on canvas), Tools (select, pan/zoom).

### Backend

- [ ] Firestore collection `designThinkingTasks` (or unified `tasks` with `type: "design_thinking"`): `userId`, `title`, `createdAt`, `updatedAt`, `phases` (per-phase canvas state with `elements[]`).
- [ ] Canvas element shape: `id`, `type` (shape | text | image), `x`, `y`, `width`, `height`, plus type-specific (e.g. `shapeKind`, `text`, `fontFamily`, `imageUrl`).
- [ ] Security rules: read/write only when `request.auth.uid == resource.data.userId` (and set `userId` on create).
- [ ] Cloud Storage: path e.g. `users/{userId}/design-thinking/{taskId}/...`; store download URL in `elements[].imageUrl`; rules so user can only access own path.
- [ ] APIs (or client + rules): create/read/update task; upload image and return URL.

### Profile & search

- [ ] Profile "All my work" (or equivalent): aggregate design thinking tasks + coding problems + articles + videos.
- [ ] Filter by **date** (e.g. sort, or last 7/30 days) and by **task type** (design thinking, coding problem, article, videos).

---

## Data model (summary)

**designThinkingTasks / {taskId}**
- `userId`, `title`, `type: "design_thinking"`, `createdAt`, `updatedAt`
- `phases`: `{ empathize: { elements: [...] }, define: {...}, ideate: {...}, prototype: {...}, test: {...} }`

**Element:** `id`, `type`, `x`, `y`, `width`, `height`; for shape: `shapeKind`; for text: `text`, `fontFamily`, `fontSize`, `color`; for image: `imageUrl` (Storage URL).

**Storage:** `users/{userId}/design-thinking/{taskId}/{filename}`; links in Firestore.

---

## Out of scope (later)

- Real-time collaboration.
- Export to PDF/PNG.
- AI-generated images; full Canva asset library (start with basic shapes + uploads + text).

---

## References

- **Full spec:** `private/model-eval/task-sprint12-2/SPEC-design-thinking.md`
- **Canva reference:** Screenshot in task-sprint12-2 (top bar, sidebar, canvas).
- **Existing:** Labs tab, `LabsTabContent.tsx`, Firebase (Auth, Firestore, Storage), profile/dashboard.

<!-- issue: https://github.com/ilakkmanoharan/verified-next/issues/12 -->
