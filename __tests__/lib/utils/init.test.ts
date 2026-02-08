import { init } from "@/lib/utils/init";
import assert from "node:assert/strict";
export function testInit() {
  assert.deepEqual(init([1, 2, 3]), [1, 2]);
  assert.deepEqual(init([1]), []);
}
