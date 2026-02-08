import { ERROR_MESSAGES } from "@/constants/errorMessages";
import assert from "node:assert/strict";
export function testErrorMessages() {
  assert.ok(ERROR_MESSAGES.AUTH_REQUIRED.length > 0);
  assert.ok(ERROR_MESSAGES.NOT_FOUND.length > 0);
}
