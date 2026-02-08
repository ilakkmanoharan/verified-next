import { once } from "@/lib/utils/once";
import assert from "node:assert/strict";
export function testOnce() {
  let n = 0;
  const fn = once(() => ++n);
  assert.equal(fn(), 1);
  assert.equal(fn(), 1);
  assert.equal(fn(), 1);
}
