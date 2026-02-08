import { pick } from "@/lib/utils/pick";
import assert from "node:assert/strict";
export function testPick() {
  const o = { a: 1, b: 2, c: 3 };
  assert.deepEqual(pick(o, ["a", "c"]), { a: 1, c: 3 });
}
