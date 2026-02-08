import { TIMEOUTS } from "@/constants/timeouts";
import assert from "node:assert/strict";
export function testTimeouts() {
  assert.ok(TIMEOUTS.RUN_MS > 0);
  assert.ok(TIMEOUTS.COMPILE_MS >= TIMEOUTS.RUN_MS);
}
