import { formatDate } from "@/lib/utils/formatDate";
import assert from "node:assert/strict";
export function testFormatDate() {
  const d = new Date("2025-01-15");
  assert.ok(typeof formatDate(d) === "string");
}
