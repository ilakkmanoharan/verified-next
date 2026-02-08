import { ROLES } from "@/constants/roles";
import assert from "node:assert/strict";
export function testRoles() {
  assert.ok(ROLES.includes("candidate"));
  assert.ok(ROLES.includes("admin"));
}
