import { KEY_ENTER, KEY_ESCAPE } from "@/constants/keyCodes";
import assert from "node:assert/strict";
export function testKeyCodes() {
  assert.equal(KEY_ENTER, "Enter");
  assert.equal(KEY_ESCAPE, "Escape");
}
