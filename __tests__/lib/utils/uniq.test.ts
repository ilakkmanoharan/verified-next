import { uniq } from "@/lib/utils/uniq";
import assert from "node:assert/strict";
export function testUniq() {
  assert.deepEqual(uniq([1, 2, 2, 3]), [1, 2, 3]);
}
