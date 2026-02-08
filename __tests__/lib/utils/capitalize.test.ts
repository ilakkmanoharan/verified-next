import { capitalize } from "@/lib/utils/capitalize";
import assert from "node:assert/strict";
export function testCapitalize() {
  assert.equal(capitalize("hello"), "Hello");
}
