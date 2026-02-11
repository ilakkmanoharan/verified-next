# Design Thinking — Ideas for Next Phases

Branch: `issue12-model-b` · Last completed: Phase 30 (`3420a22`)

Each idea below is scoped as a self-contained phase with enough detail to
be turned directly into a prompt.

---

## Phase 31 — Canvas: multi-select and group operations

**Goal:** User can select multiple elements at once and move/delete them as a group.

**Tasks:**
- Shift+click to add/remove elements from the selection set
- Rubber-band drag on the canvas background to select all elements inside the drawn rect
- Move all selected elements together (delta applied uniformly)
- Delete key removes all selected elements in one undo entry
- Selection overlay changes to a bounding-box dashed rect around the group (no individual handles while multi-selected)
- Ctrl+A selects all elements on the current phase

---

## Phase 32 — Canvas: z-order (bring to front / send to back)

**Goal:** User can control which elements appear on top of others.

**Tasks:**
- Right-click context menu on a selected element: "Bring to front", "Bring forward", "Send backward", "Send to back"
- Each action reorders the `elements` array in `PhaseState`; save triggers as usual
- Keyboard shortcuts: `]` (bring forward), `[` conflicts with sidebar — use `Alt+]` / `Alt+[`
- Reflect z-order visually (elements are already rendered in array order)

---

## Phase 33 — Canvas: snap to grid and alignment guides

**Goal:** Elements snap to an 8 px grid during drag; smart alignment lines appear when an element aligns with another.

**Tasks:**
- Add a grid overlay toggle button in the Tools sidebar panel (default: off)
- When enabled, snap `x` and `y` to nearest 8 px multiple on drag/resize end
- Show faint horizontal/vertical guide lines while dragging when an edge or center aligns (±4 px) with another element
- Store grid preference in `localStorage` (not Firestore)

---

## Phase 34 — Canvas: element locking

**Goal:** User can lock an element so it cannot be accidentally moved or deleted.

**Tasks:**
- Add `locked?: boolean` to `BaseCanvasElement`
- Selection overlay: show a lock icon instead of resize handles when `locked === true`; drag is disabled
- Context menu item: "Lock" / "Unlock"
- Locked elements still render and can be copy-pasted (paste creates an unlocked copy)

---

## Phase 35 — Canvas: sticky notes

**Goal:** A new element type `StickyNote` with a coloured background and auto-wrapping text.

**Tasks:**
- Add `StickyNote` to `CanvasElement` union: `{ type: "sticky", text, color, width, height, x, y }`
- Sidebar "Elements" panel: a row of 5 note colour swatches (yellow, green, pink, blue, white)
- Render as a filled rectangle with drop shadow and a `contentEditable` overlay
- Default 200×160 px; resizable; no stroke

---

## Phase 36 — Canvas: export phase as PNG

**Goal:** User can export the current phase canvas as a PNG image.

**Tasks:**
- "Export PNG" button in `WorkspaceTopBar` File menu
- Use `html-to-image` (or `dom-to-image`) on the canvas `<div>` (1200×800 surface)
- Trigger a browser download as `{title}-{phase}.png`
- Show a brief "Exporting…" toast while the library renders

---

## Phase 37 — Canvas: comments / annotations

**Goal:** User (or collaborator) can pin a comment to a canvas coordinate.

**Tasks:**
- New element type `CommentElement`: `{ type: "comment", text, authorId, x, y }`; not resizable
- Rendered as a speech-bubble pin (small circle with tail); clicking it expands a text overlay
- Sidebar "Tools" tab: toggle "Comment mode" — clicking the canvas places a new comment
- Comments are included in the `PhaseState.elements` array and saved to Firestore as normal

---

## Phase 38 — Real-time collaboration (Firestore live sync)

**Goal:** Two users with the same workspace open see each other's changes in near real-time.

**Tasks:**
- Replace polling with `onSnapshot` listener on the `designThinkingTask` document
- On remote update, merge incoming `phases` into local state (skip if the local version is newer — use `updatedAt` timestamp)
- Show presence avatars in the top bar for other active users (store `{ uid, photoURL, lastSeen }` in a `presence` sub-collection with TTL)
- Conflict strategy: last-write-wins per phase (simple; revisit for Phase N+)

---

## Phase 39 — Workspace: duplicate task

**Goal:** User can duplicate the current workspace (all five phases) as a new task.

**Tasks:**
- File menu → "Duplicate workspace"
- Creates a new `designThinkingTask` doc with the same `phases` and a title suffix " (copy)"
- Navigates to the new task
- Confirm dialog: "Duplicate '[title]'? A new workspace will be created."

---

## Phase 40 — Workspace: rename and delete from task list

**Goal:** From `/design-thinking`, user can rename a task in-line and delete a task with confirmation.

**Tasks:**
- Each task card in the list has a `…` overflow menu: "Rename" and "Delete"
- Rename: inline input replaces the title; blur/Enter calls `updateDesignThinkingTask`
- Delete: confirmation dialog ("This cannot be undone"); calls `deleteDesignThinkingTask` (new Firestore helper) then removes from list
- Optimistic UI: remove from list immediately; restore on error

---

## Phase 41 — Search across all phases

**Goal:** User can search for text within all five phase canvases of the current workspace.

**Tasks:**
- Search input in the top bar (Ctrl+F to focus)
- Matches `TextElement.text` and `StickyNote.text` across all phases
- Results shown in a dropdown: "Phase X — 'matched text'" rows
- Clicking a result switches to that phase and highlights (outlines) the matching element for 2 s

---

## Phase 42 — Profile: work item detail (design thinking preview)

**Goal:** In the "All my work" list on the public profile, design thinking items show a small phase-completion preview.

**Tasks:**
- For each design thinking item, count `elements.length` per phase from the Firestore doc
- Show a mini 5-cell progress bar (filled = at least 1 element in that phase)
- The Admin SDK endpoint `/api/profile/all-work` already fetches task docs; add `phaseElementCounts: Record<PhaseId, number>` to `WorkItem`

---

## Phase 43 — Keyboard shortcut reference sheet

**Goal:** `?` key opens a modal listing all keyboard shortcuts in the workspace.

**Tasks:**
- Press `?` (no modifier) anywhere in the workspace opens a centred overlay
- Grouped sections: File, Edit, Canvas, Sidebar
- Lists: Ctrl+S, Ctrl+Z/Y, Ctrl+C/X/V, Del, `[`, `?`
- Press `?` or Escape closes it
- No external dependency — pure inline SVG + Tailwind modal

---

## Phase 44 — Mobile / touch support

**Goal:** The workspace is usable on a tablet (touch events for drag and pinch-zoom).

**Tasks:**
- Replace `mousedown/mousemove/mouseup` handlers with pointer events (`pointerdown`, `pointermove`, `pointerup`) — covers both mouse and touch
- Add `pinch-to-zoom` on the canvas surface (scale the 1200×800 board)
- Sidebar collapses automatically on screens narrower than 768 px
- Phase tabs scroll horizontally on small screens

---

## Phase 45 — AI-assisted ideation (Empathize / Ideate phases)

**Goal:** User can ask an AI for brainstorming suggestions that are placed as sticky notes on the canvas.

**Tasks:**
- "AI suggest" button in the sidebar when the active phase is Empathize or Ideate
- Calls a Next.js API route (`POST /api/design-thinking/suggest`) that queries Claude with the current phase context (existing text elements as context)
- Returns 5 short suggestions; each is placed as a `StickyNote` at cascade offsets
- Streaming response with a progress indicator in the sidebar
