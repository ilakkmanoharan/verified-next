import { randomInt } from "@/lib/utils/randomInt";
export function testRandomInt() {
  for (let i = 0; i < 10; i++) {
    const n = randomInt(1, 5);
    if (n < 1 || n > 5) throw new Error("randomInt out of range");
  }
}
