import { omit } from "@/lib/utils/omit";
import assert from "node:assert/strict";
export function testOmit() {
  const o = { a: 1, b: 2, c: 3 };
  assert.deepEqual(omit(o, ["b"]), { a: 1, c: 3 });
}
