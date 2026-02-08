import { API_ENDPOINTS } from "@/constants/apiEndpoints";
import assert from "node:assert/strict";
export function testApiEndpoints() {
  assert.equal(API_ENDPOINTS.RUN, "/api/run");
}
