import { tail } from "@/lib/utils/tail";
import assert from "node:assert/strict";
export function testTail() {
  assert.deepEqual(tail([1, 2, 3]), [2, 3]);
  assert.deepEqual(tail([1]), []);
}
