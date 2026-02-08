import { uniqueId } from "@/lib/utils/uniqueId";
import assert from "node:assert/strict";
export function testUniqueId() {
  const a = uniqueId();
  const b = uniqueId();
  assert.notEqual(a, b);
  assert.ok(typeof a === "string");
}
