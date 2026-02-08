import { HEADER_CONTENT_TYPE, HEADER_AUTHORIZATION } from "@/constants/headers";
import assert from "node:assert/strict";
export function testHeaders() {
  assert.ok(HEADER_CONTENT_TYPE.length > 0);
  assert.ok(HEADER_AUTHORIZATION.length > 0);
}
