import { max } from "@/lib/utils/max";
import assert from "node:assert/strict";
export function testMax() {
  assert.equal(max([1, 5, 3]), 5);
  assert.equal(max([]), undefined);
}
