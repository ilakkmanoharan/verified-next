import { emptyArray } from "@/lib/utils/emptyArray";
import assert from "node:assert/strict";
export function testEmptyArray() {
  const a = emptyArray<number>();
  assert.deepEqual(a, []);
  assert.equal(a.length, 0);
}
