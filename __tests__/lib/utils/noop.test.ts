import { noop } from "@/lib/utils/noop";
export function testNoop() {
  noop();
  noop(1, 2, 3);
}
