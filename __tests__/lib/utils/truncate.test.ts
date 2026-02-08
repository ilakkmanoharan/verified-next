import { truncate } from "@/lib/utils/truncate";
import assert from "node:assert/strict";
export function testTruncate() {
  assert.equal(truncate("hello", 5), "hello");
  assert.equal(truncate("hello world", 5), "hello...");
}
