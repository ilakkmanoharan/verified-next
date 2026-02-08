import { classNames } from "@/lib/utils/classNames";
import assert from "node:assert/strict";
export function testClassNames() {
  assert.equal(classNames("a", "b"), "a b");
  assert.equal(classNames("a", false, "b"), "a b");
}
