import type { ApiError, RunCodeResponse } from "@/types/api";
export function testApiTypes() {
  const err: ApiError = { message: "x" };
  const res: RunCodeResponse = { stdout: "", stderr: "", code: 0, success: true };
  if (!err.message || res.code === undefined) throw new Error("types");
}
