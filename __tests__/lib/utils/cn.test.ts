import { cn } from "@/lib/utils/cn";
import assert from "node:assert/strict";
export function testCn() {
  assert.equal(cn("a", "b"), "a b");
  assert.equal(cn("a", undefined, "b"), "a b");
}
