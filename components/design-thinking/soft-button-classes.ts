/**
 * Shared soft-button class names for Design Thinking workspace.
 * Use for top bar, sidebar tabs, and panel actions (Canva-like consistency).
 */

/** Primary action: filled, rounded (e.g. Save, Add text box). */
export const btnSoftPrimary =
  "rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:pointer-events-none transition-colors";

/** Secondary: outline/border, same radius (e.g. See all). */
export const btnSoftSecondary =
  "rounded-lg border border-zinc-600 bg-zinc-800/50 px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-700 hover:border-zinc-500 active:bg-zinc-600 transition-colors";

/** Icon-only: square/circle, tooltip-friendly (e.g. Undo, Redo, collapse). */
export const btnSoftIcon =
  "rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white active:bg-zinc-700 transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-zinc-400";

/** Inline bar button: small icon inside search bar or inline control. */
export const btnSoftInline =
  "rounded-md p-1.5 text-zinc-500 hover:bg-zinc-700 hover:text-zinc-200 transition-colors";

/** Tab button (sidebar): full width, bottom border when active. */
export const btnSoftTab =
  "flex-1 py-2.5 text-xs font-medium transition-colors rounded-none border-b-2";

export const btnSoftTabActive =
  "border-blue-500 text-white";

export const btnSoftTabInactive =
  "border-transparent text-zinc-500 hover:text-zinc-300";

/** Collapsed sidebar icon button. */
export const btnSoftCollapse =
  "flex h-8 w-8 items-center justify-center rounded-lg transition-colors";

export const btnSoftCollapseActive = "bg-zinc-700 text-white";
export const btnSoftCollapseInactive = "text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300";
