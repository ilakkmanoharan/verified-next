import { groupBy } from "@/lib/utils/groupBy";
import assert from "node:assert/strict";
export function testGroupBy() {
  const r = groupBy([{ k: "a" }, { k: "b" }, { k: "a" }], (x) => x.k);
  assert.equal(r.a.length, 2);
  assert.equal(r.b.length, 1);
}
