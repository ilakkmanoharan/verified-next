import { ROUTES } from "@/constants/routes";
import assert from "node:assert/strict";
export function testRoutes() {
  assert.equal(ROUTES.HOME, "/");
  assert.equal(ROUTES.PROBLEMS, "/problems-new");
}
