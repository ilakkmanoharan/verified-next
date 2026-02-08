import { FIRESTORE_COLLECTIONS } from "@/constants/collections";
import assert from "node:assert/strict";
export function testCollections() {
  assert.equal(FIRESTORE_COLLECTIONS.USERS, "users");
  assert.equal(FIRESTORE_COLLECTIONS.PROBLEMS, "problems");
}
