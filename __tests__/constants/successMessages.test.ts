import { SUCCESS_MESSAGES } from "@/constants/successMessages";
import assert from "node:assert/strict";
export function testSuccessMessages() {
  assert.ok(SUCCESS_MESSAGES.SAVED.length > 0);
  assert.ok(SUCCESS_MESSAGES.SUBMITTED.length > 0);
}
