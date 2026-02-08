import { range } from "@/lib/utils/range";
import assert from "node:assert/strict";
export function testRange() {
  assert.deepEqual(range(3), [0, 1, 2]);
  assert.deepEqual(range(0), []);
}
