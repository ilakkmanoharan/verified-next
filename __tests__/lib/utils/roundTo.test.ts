import { roundTo } from "@/lib/utils/roundTo";
import assert from "node:assert/strict";
export function testRoundTo() {
  assert.equal(roundTo(3.14159, 2), 3.14);
}
