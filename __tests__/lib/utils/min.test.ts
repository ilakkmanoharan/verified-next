import { min } from "@/lib/utils/min";
import assert from "node:assert/strict";
export function testMin() {
  assert.equal(min([3, 1, 5]), 1);
  assert.equal(min([]), undefined);
}
