import { parseIntSafe } from "@/lib/utils/parseIntSafe";
import assert from "node:assert/strict";
export function testParseIntSafe() {
  assert.equal(parseIntSafe("42"), 42);
  assert.equal(parseIntSafe("x"), null);
}
