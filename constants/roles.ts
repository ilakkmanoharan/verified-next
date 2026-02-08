export const ROLES = ["candidate", "employer", "admin"] as const;
export type Role = (typeof ROLES)[number];
