export const LANGUAGES = ["python", "java"] as const;
export type CodeLanguage = (typeof LANGUAGES)[number];
