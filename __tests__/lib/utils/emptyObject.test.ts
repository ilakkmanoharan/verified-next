import { emptyObject } from "@/lib/utils/emptyObject";
import assert from "node:assert/strict";
export function testEmptyObject() {
  const o = emptyObject<{ a: number }>();
  assert.deepEqual(Object.keys(o), []);
}
