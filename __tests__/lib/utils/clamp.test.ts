import { clamp } from "@/lib/utils/clamp";
import assert from "node:assert/strict";
export function testClamp() {
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(-1, 0, 10), 0);
  assert.equal(clamp(11, 0, 10), 10);
}
