import { VISIBILITY } from "@/constants/visibility";
import assert from "node:assert/strict";
export function testVisibility() {
  assert.ok(VISIBILITY.includes("public"));
  assert.ok(VISIBILITY.includes("private"));
}
