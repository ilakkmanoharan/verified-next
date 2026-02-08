import { escapeHtml } from "@/lib/utils/escapeHtml";
import assert from "node:assert/strict";
export function testEscapeHtml() {
  assert.equal(escapeHtml("<script>"), "&lt;script&gt;");
}
