import { FOCUS_AREAS } from "@/constants/focusAreas";
import assert from "node:assert/strict";
export function testFocusAreas() {
  assert.ok(FOCUS_AREAS.length >= 2);
  assert.equal(FOCUS_AREAS[0].slug, "java");
}
