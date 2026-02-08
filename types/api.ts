export interface ApiError {
  message: string;
  code?: number;
}

export interface RunCodeResponse {
  stdout: string;
  stderr: string;
  code: number;
  success: boolean;
  runOutput?: string;
}
