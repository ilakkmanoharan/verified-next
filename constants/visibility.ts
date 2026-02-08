export const VISIBILITY = ["public", "unlisted", "private"] as const;
export type Visibility = (typeof VISIBILITY)[number];
