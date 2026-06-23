export type CompilerLanguage = "cpp";

export type CompilerStatus = "Ready" | "Running";

export type ExecutionStatus =
  | "success"
  | "compile_error"
  | "runtime_error"
  | "timeout"
  | "runner_error";

export type ExecutionRequest = {
  code: string;
  language: CompilerLanguage;
  stdin: string;
};

export type ExecutionResult = {
  durationMs: number;
  exitCode: number | null;
  message: string | null;
  status: ExecutionStatus;
  stderr: string;
  stdout: string;
  timedOut: boolean;
};

export type ExecutionErrorResponse = {
  error: string;
};
