import { isDefined } from "@/lib/utils/isDefined";
import assert from "node:assert/strict";
export function testIsDefined() {
  assert.equal(isDefined(0), true);
  assert.equal(isDefined(null), false);
  assert.equal(isDefined(undefined), false);
}
