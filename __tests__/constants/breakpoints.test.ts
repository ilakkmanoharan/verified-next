import { BREAKPOINTS } from "@/constants/breakpoints";
import assert from "node:assert/strict";
export function testBreakpoints() {
  assert.equal(BREAKPOINTS.sm, 640);
  assert.ok(BREAKPOINTS.lg > BREAKPOINTS.md);
}
