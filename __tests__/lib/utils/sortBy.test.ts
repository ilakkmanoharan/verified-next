import { sortBy } from "@/lib/utils/sortBy";
import assert from "node:assert/strict";
export function testSortBy() {
  const a = [{ n: 2 }, { n: 1 }, { n: 3 }];
  assert.deepEqual(sortBy(a, (x) => x.n).map((x) => x.n), [1, 2, 3]);
}
