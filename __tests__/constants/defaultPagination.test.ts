import { DEFAULT_PAGE_SIZE, DEFAULT_PAGE } from "@/constants/defaultPagination";
import assert from "node:assert/strict";
export function testDefaultPagination() {
  assert.equal(DEFAULT_PAGE, 1);
  assert.ok(DEFAULT_PAGE_SIZE > 0);
}
