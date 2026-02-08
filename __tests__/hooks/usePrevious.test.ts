import { usePrevious } from "@/hooks/usePrevious";
export function testUsePrevious() {
  if (typeof usePrevious !== "function") throw new Error("usePrevious export");
}
