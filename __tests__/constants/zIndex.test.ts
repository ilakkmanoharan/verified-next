import { Z_INDEX } from "@/constants/zIndex";
import assert from "node:assert/strict";
export function testZIndex() {
  assert.ok(Z_INDEX.modal > Z_INDEX.dropdown);
  assert.ok(Z_INDEX.toast > Z_INDEX.modal);
}
