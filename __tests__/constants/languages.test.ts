import { LANGUAGES } from "@/constants/languages";
import assert from "node:assert/strict";
export function testLanguages() {
  assert.ok(LANGUAGES.includes("python"));
  assert.ok(LANGUAGES.includes("java"));
}
