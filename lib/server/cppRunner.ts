import { spawn, spawnSync, type ChildProcessWithoutNullStreams } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve, sep } from "node:path";
import { performance } from "node:perf_hooks";
import type { ExecutionResult } from "@/types/compiler";

const DEFAULT_COMPILE_TIMEOUT_MS = 10_000;
const DEFAULT_EXECUTION_TIMEOUT_MS = 2_000;
const MAX_STREAM_BYTES = 256 * 1024;
const TEMP_PREFIX = "codeverse-";

type RunCppOptions = {
  code: string;
  compileTimeoutMs?: number;
  executionTimeoutMs?: number;
  stdin: string;
};

type ProcessResult = {
  durationMs: number;
  exitCode: number | null;
  outputLimitExceeded: boolean;
  spawnError: string | null;
  stderr: string;
  stdout: string;
  timedOut: boolean;
};

function terminateProcess(child: ChildProcessWithoutNullStreams) {
  if (!child.pid || child.exitCode !== null) {
    return;
  }

  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
      windowsHide: true,
    });
    return;
  }

  child.kill("SIGKILL");
}

function runProcess(
  command: string,
  args: string[],
  options: { cwd: string; stdin?: string; timeoutMs: number },
): Promise<ProcessResult> {
  return new Promise((resolveProcess) => {
    const startedAt = performance.now();
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: process.env,
      shell: false,
      stdio: "pipe",
      windowsHide: true,
    });
    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];
    let stdoutBytes = 0;
    let stderrBytes = 0;
    let outputLimitExceeded = false;
    let spawnError: string | null = null;
    let timedOut = false;
    let settled = false;
    let timeout: ReturnType<typeof setTimeout> | null = null;

    const finish = (exitCode: number | null) => {
      if (settled) {
        return;
      }

      settled = true;
      if (timeout) {
        clearTimeout(timeout);
      }
      resolveProcess({
        durationMs: Math.round(performance.now() - startedAt),
        exitCode,
        outputLimitExceeded,
        spawnError,
        stderr: Buffer.concat(stderrChunks).toString("utf8"),
        stdout: Buffer.concat(stdoutChunks).toString("utf8"),
        timedOut,
      });
    };

    const appendChunk = (chunk: Buffer, target: Buffer[], stream: "stdout" | "stderr") => {
      const currentBytes = stream === "stdout" ? stdoutBytes : stderrBytes;
      const remainingBytes = Math.max(0, MAX_STREAM_BYTES - currentBytes);

      if (remainingBytes > 0) {
        target.push(chunk.subarray(0, remainingBytes));
      }

      if (stream === "stdout") {
        stdoutBytes += Math.min(chunk.length, remainingBytes);
      } else {
        stderrBytes += Math.min(chunk.length, remainingBytes);
      }

      if (chunk.length > remainingBytes) {
        outputLimitExceeded = true;
        terminateProcess(child);
      }
    };

    child.stdout.on("data", (chunk: Buffer) => appendChunk(chunk, stdoutChunks, "stdout"));
    child.stderr.on("data", (chunk: Buffer) => appendChunk(chunk, stderrChunks, "stderr"));
    child.on("error", (error) => {
      spawnError = error.message;
      finish(null);
    });
    child.on("close", (exitCode) => finish(exitCode));
    child.stdin.on("error", () => {
      // The process may close stdin before all provided input is written.
    });

    timeout = setTimeout(() => {
      timedOut = true;
      terminateProcess(child);
    }, options.timeoutMs);

    child.stdin.end(options.stdin ?? "");
  });
}

function isCodeVerseTempDirectory(directory: string) {
  const tempRoot = `${resolve(tmpdir())}${sep}`;
  const resolvedDirectory = resolve(directory);

  return resolvedDirectory.startsWith(tempRoot) && basename(resolvedDirectory).startsWith(TEMP_PREFIX);
}

export async function runCpp({
  code,
  stdin,
  compileTimeoutMs = DEFAULT_COMPILE_TIMEOUT_MS,
  executionTimeoutMs = DEFAULT_EXECUTION_TIMEOUT_MS,
}: RunCppOptions): Promise<ExecutionResult> {
  const startedAt = performance.now();
  const directory = await mkdtemp(join(tmpdir(), TEMP_PREFIX));
  const sourcePath = join(directory, "main.cpp");
  const executablePath = join(directory, process.platform === "win32" ? "main.exe" : "main");

  try {
    await writeFile(sourcePath, code, "utf8");

    const compilation = await runProcess(
      process.env.CODEVERSE_CPP_COMPILER || "g++",
      [sourcePath, "-std=c++17", "-O0", "-pipe", "-o", executablePath],
      { cwd: directory, timeoutMs: compileTimeoutMs },
    );

    if (compilation.spawnError) {
      return {
        durationMs: Math.round(performance.now() - startedAt),
        exitCode: null,
        message: compilation.spawnError,
        status: "runner_error",
        stderr: compilation.stderr,
        stdout: compilation.stdout,
        timedOut: false,
      };
    }

    if (compilation.timedOut) {
      return {
        durationMs: Math.round(performance.now() - startedAt),
        exitCode: compilation.exitCode,
        message: "Compilation timed out.",
        status: "timeout",
        stderr: compilation.stderr,
        stdout: compilation.stdout,
        timedOut: true,
      };
    }

    if (compilation.outputLimitExceeded || compilation.exitCode !== 0) {
      return {
        durationMs: Math.round(performance.now() - startedAt),
        exitCode: compilation.exitCode,
        message: compilation.outputLimitExceeded ? "Compiler output limit exceeded." : null,
        status: compilation.outputLimitExceeded ? "runner_error" : "compile_error",
        stderr: compilation.stderr,
        stdout: compilation.stdout,
        timedOut: false,
      };
    }

    const execution = await runProcess(executablePath, [], {
      cwd: directory,
      stdin,
      timeoutMs: executionTimeoutMs,
    });

    let status: ExecutionResult["status"] = "success";

    if (execution.timedOut) {
      status = "timeout";
    } else if (execution.spawnError || execution.outputLimitExceeded) {
      status = "runner_error";
    } else if (execution.exitCode !== 0) {
      status = "runtime_error";
    }

    return {
      durationMs: Math.round(performance.now() - startedAt),
      exitCode: execution.exitCode,
      message: execution.timedOut
        ? `Execution timed out after ${executionTimeoutMs}ms.`
        : execution.spawnError || (execution.outputLimitExceeded ? "Program output limit exceeded." : null),
      status,
      stderr: execution.stderr,
      stdout: execution.stdout,
      timedOut: execution.timedOut,
    };
  } finally {
    if (isCodeVerseTempDirectory(directory)) {
      await rm(directory, { force: true, recursive: true });
    }
  }
}
