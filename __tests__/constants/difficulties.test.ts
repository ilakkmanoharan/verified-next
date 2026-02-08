import { DIFFICULTIES } from "@/constants/difficulties";
import assert from "node:assert/strict";
export function testDifficulties() {
  assert.ok(DIFFICULTIES.includes("easy"));
  assert.ok(DIFFICULTIES.includes("hard"));
}
