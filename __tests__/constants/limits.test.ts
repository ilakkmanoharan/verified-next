import { LIMITS } from "@/constants/limits";
import assert from "node:assert/strict";
export function testLimits() {
  assert.ok(LIMITS.MAX_TITLE_LENGTH > 0);
  assert.ok(LIMITS.MAX_CODE_LENGTH > 0);
}
