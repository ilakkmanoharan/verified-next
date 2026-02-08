import { EMAIL_REGEX } from "@/constants/regex";
import assert from "node:assert/strict";
export function testRegex() {
  assert.ok(EMAIL_REGEX.test("a@b.co"));
  assert.ok(!EMAIL_REGEX.test("invalid"));
}
