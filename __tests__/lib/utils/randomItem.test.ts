import { randomItem } from "@/lib/utils/randomItem";
import assert from "node:assert/strict";
export function testRandomItem() {
  const arr = [1, 2, 3];
  const x = randomItem(arr);
  assert.ok(x === 1 || x === 2 || x === 3);
  assert.equal(randomItem([]), undefined);
}
