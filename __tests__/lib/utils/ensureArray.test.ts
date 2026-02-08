import { ensureArray } from "@/lib/utils/ensureArray";
import assert from "node:assert/strict";
export function testEnsureArray() {
  assert.deepEqual(ensureArray(1), [1]);
  assert.deepEqual(ensureArray([1, 2]), [1, 2]);
}
