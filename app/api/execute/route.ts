import { NextResponse } from "next/server";
import { runCpp } from "@/lib/server/cppRunner";
import type { ExecutionErrorResponse, ExecutionRequest } from "@/types/compiler";

export const runtime = "nodejs";
export const maxDuration = 15;

const MAX_CODE_LENGTH = 100_000;
const MAX_STDIN_LENGTH = 64_000;

function errorResponse(error: string, status: number) {
  return NextResponse.json<ExecutionErrorResponse>({ error }, { status });
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production" && process.env.CODEVERSE_RUNNER_MODE !== "local") {
    return errorResponse(
      "The production compiler runner is not configured. Use an isolated execution service before deployment.",
      503,
    );
  }

  let payload: Partial<ExecutionRequest>;

  try {
    payload = (await request.json()) as Partial<ExecutionRequest>;
  } catch {
    return errorResponse("Request body must be valid JSON.", 400);
  }

  if (payload.language !== "cpp") {
    return errorResponse("Only C++ is currently supported.", 400);
  }

  if (typeof payload.code !== "string" || payload.code.trim().length === 0) {
    return errorResponse("C++ source code is required.", 400);
  }

  if (payload.code.length > MAX_CODE_LENGTH) {
    return errorResponse(`Source code must be ${MAX_CODE_LENGTH} characters or fewer.`, 413);
  }

  if (typeof payload.stdin !== "string") {
    return errorResponse("stdin must be a string.", 400);
  }

  if (payload.stdin.length > MAX_STDIN_LENGTH) {
    return errorResponse(`stdin must be ${MAX_STDIN_LENGTH} characters or fewer.`, 413);
  }

  try {
    const result = await runCpp({ code: payload.code, stdin: payload.stdin });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[api/execute] runner failed", error);
    return errorResponse("The compiler runner failed unexpectedly.", 500);
  }
}
