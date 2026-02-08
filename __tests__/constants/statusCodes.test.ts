import { HTTP_OK, HTTP_NOT_FOUND } from "@/constants/statusCodes";
import assert from "node:assert/strict";
export function testStatusCodes() {
  assert.equal(HTTP_OK, 200);
  assert.equal(HTTP_NOT_FOUND, 404);
}
