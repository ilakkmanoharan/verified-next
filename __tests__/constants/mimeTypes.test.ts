import { MIME_JSON } from "@/constants/mimeTypes";
import assert from "node:assert/strict";
export function testMimeTypes() {
  assert.equal(MIME_JSON, "application/json");
}
