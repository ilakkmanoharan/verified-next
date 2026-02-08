import { useToggle } from "@/hooks/useToggle";
export function testUseToggle() {
  if (typeof useToggle !== "function") throw new Error("useToggle export");
}
