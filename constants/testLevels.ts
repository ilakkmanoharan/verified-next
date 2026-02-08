export const TEST_LEVELS = ["basic", "intermediate", "advanced", "expert"] as const;
export type TestLevel = (typeof TEST_LEVELS)[number];
