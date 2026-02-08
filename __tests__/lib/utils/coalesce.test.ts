import { coalesce } from "@/lib/utils/coalesce";
import assert from "node:assert/strict";
export function testCoalesce() {
  assert.equal(coalesce(null, undefined, 1), 1);
  assert.equal(coalesce(0, 1), 0);
}
