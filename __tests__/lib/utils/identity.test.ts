import { identity } from "@/lib/utils/identity";
import assert from "node:assert/strict";
export function testIdentity() {
  assert.equal(identity(42), 42);
  assert.equal(identity("x"), "x");
}
