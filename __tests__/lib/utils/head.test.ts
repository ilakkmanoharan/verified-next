import { head } from "@/lib/utils/head";
import assert from "node:assert/strict";
export function testHead() {
  assert.equal(head([1, 2, 3]), 1);
  assert.equal(head([]), undefined);
}
