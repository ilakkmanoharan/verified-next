import { defaultTo } from "@/lib/utils/defaultTo";
import assert from "node:assert/strict";
export function testDefaultTo() {
  assert.equal(defaultTo(null, 1), 1);
  assert.equal(defaultTo(2, 1), 2);
  assert.equal(defaultTo(undefined, "x"), "x");
}
