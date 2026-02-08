import { assert as assertUtil } from "@/lib/utils/assert";
export function testAssert() {
  assertUtil(true);
  let threw = false;
  try {
    assertUtil(false, "fail");
  } catch {
    threw = true;
  }
  if (!threw) throw new Error("assert should throw");
}
