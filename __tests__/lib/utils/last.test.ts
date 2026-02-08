import { last } from "@/lib/utils/last";
import assert from "node:assert/strict";
export function testLast() {
  assert.equal(last([1, 2, 3]), 3);
  assert.equal(last([]), undefined);
}
