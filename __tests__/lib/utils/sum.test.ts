import { sum } from "@/lib/utils/sum";
import assert from "node:assert/strict";
export function testSum() {
  assert.equal(sum([1, 2, 3]), 6);
  assert.equal(sum([]), 0);
}
