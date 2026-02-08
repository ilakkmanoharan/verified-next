import { compact } from "@/lib/utils/compact";
import assert from "node:assert/strict";
export function testCompact() {
  assert.deepEqual(compact([1, null, 2, undefined]), [1, 2]);
}
