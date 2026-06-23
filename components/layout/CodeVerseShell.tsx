"use client";

import {
  Braces,
  ChevronDown,
  FileCode2,
  LoaderCircle,
  Play,
  RotateCcw,
  Timer,
} from "lucide-react";
import { useCallback, useState } from "react";
import { WorkspaceScene } from "@/components/3d/WorkspaceScene";
import { CodeEditorPanel } from "@/components/editor/CodeEditorPanel";
import { ConsolePanel } from "@/components/editor/ConsolePanel";
import { StdinPanel } from "@/components/editor/StdinPanel";
import { defaultCppCode, defaultStdin } from "@/lib/compilerDefaults";
import type {
  CompilerLanguage,
  CompilerStatus,
  ExecutionErrorResponse,
  ExecutionResult,
} from "@/types/compiler";

type ConsoleStream = "stderr" | "stdout";

function getResultSummary(result: ExecutionResult) {
  if (result.status === "success") {
    return `Completed in ${result.durationMs}ms - exit code ${result.exitCode ?? 0}`;
  }

  if (result.status === "compile_error") {
    return `Compilation failed in ${result.durationMs}ms`;
  }

  if (result.status === "runtime_error") {
    return `Runtime error - exit code ${result.exitCode ?? "unknown"}`;
  }

  return result.message ?? "The compiler runner could not complete this request.";
}

export function CodeVerseShell() {
  const [code, setCode] = useState(defaultCppCode);
  const [language, setLanguage] = useState<CompilerLanguage>("cpp");
  const [stdin, setStdin] = useState(defaultStdin);
  const [status, setStatus] = useState<CompilerStatus>("Ready");
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [consoleStream, setConsoleStream] = useState<ConsoleStream>("stdout");

  const handleReset = useCallback(() => {
    setCode(defaultCppCode);
    setLanguage("cpp");
    setStdin(defaultStdin);
    setResult(null);
    setRequestError(null);
    setStatus("Ready");
    setConsoleStream("stdout");
  }, []);

  const handleRun = useCallback(async () => {
    setStatus("Running");
    setResult(null);
    setRequestError(null);

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20_000);

    try {
      const response = await fetch("/api/execute", {
        body: JSON.stringify({ code, language, stdin }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
        signal: controller.signal,
      });
      const payload = (await response.json()) as ExecutionResult | ExecutionErrorResponse;

      if (!response.ok || "error" in payload) {
        setRequestError("error" in payload ? payload.error : "The compiler request failed.");
        return;
      }

      setResult(payload);
      setConsoleStream(payload.stderr ? "stderr" : "stdout");
    } catch (error) {
      setRequestError(
        error instanceof DOMException && error.name === "AbortError"
          ? "The compiler request timed out."
          : "Unable to reach the compiler runner.",
      );
    } finally {
      window.clearTimeout(timeout);
      setStatus("Ready");
    }
  }, [code, language, stdin]);

  const isBusy = status === "Running";
  const summary = isBusy
    ? "Compiling and running main.cpp"
    : requestError ?? (result ? getResultSummary(result) : "Ready to compile and run");

  return (
    <main className="codeverse-root">
      <div className="workspace-scene" aria-hidden="true">
        <WorkspaceScene />
      </div>
      <div className="workspace-veil" aria-hidden="true" />
      <div className="workspace-grid-overlay" aria-hidden="true" />

      <div className="codeverse-shell">
        <header className="ide-toolbar">
          <div className="brand-lockup">
            <div className="brand-mark" aria-hidden="true">
              <Braces size={18} strokeWidth={1.8} />
            </div>
            <div className="brand-copy">
              <h1>CodeVerse</h1>
              <span>C++ compiler</span>
            </div>
          </div>

          <div className="toolbar-file">
            <FileCode2 size={14} />
            <span>main.cpp</span>
          </div>

          <div className="toolbar-actions">
            <div className="runner-state" role="status" aria-live="polite">
              <span className={isBusy ? "status-dot status-dot-busy" : "status-dot"} />
              <span>{status}</span>
            </div>

            <div className="time-limit" title="Execution time limit">
              <Timer size={13} />
              <span>2 sec</span>
            </div>

            <label className="language-control">
              <span className="language-label">Language</span>
              <select
                aria-label="Language"
                disabled={isBusy}
                onChange={(event) => setLanguage(event.target.value as CompilerLanguage)}
                value={language}
              >
                <option value="cpp">C++</option>
              </select>
              <ChevronDown aria-hidden="true" size={13} />
            </label>

            <button
              className="run-button"
              disabled={isBusy || code.trim().length === 0}
              onClick={handleRun}
              type="button"
            >
              {isBusy ? <LoaderCircle className="spin" size={15} /> : <Play fill="currentColor" size={12} />}
              <span>{isBusy ? "Running" : "Run"}</span>
            </button>

            <button
              aria-label="Reset editor and input"
              className="icon-button"
              disabled={isBusy}
              onClick={handleReset}
              title="Reset editor and input"
              type="button"
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </header>

        <section className="workspace-shell" aria-label="Compiler workspace">
          <div className="compiler-workspace-grid">
            <div className="workspace-editor">
              <CodeEditorPanel code={code} isBusy={isBusy} onCodeChange={setCode} />
            </div>

            <div className="compiler-io-grid">
              <div className="workspace-input">
                <StdinPanel disabled={isBusy} onChange={setStdin} value={stdin} />
              </div>
              <div className="workspace-output">
                <ConsolePanel
                  activeStream={consoleStream}
                  onStreamChange={setConsoleStream}
                  requestError={requestError}
                  stderr={result?.stderr ?? ""}
                  stdout={result?.stdout ?? ""}
                  summary={summary}
                />
              </div>
            </div>
          </div>
        </section>

        <footer className="ide-statusbar">
          <div className="statusbar-summary" title={summary}>
            <span className={requestError || result?.stderr ? "status-dot status-dot-error" : "status-dot"} />
            <span>{summary}</span>
          </div>
          <div className="statusbar-meta">
            <span>main.cpp</span>
            <span>C++17</span>
            <span>UTF-8</span>
            <span>2s limit</span>
          </div>
        </footer>
      </div>
    </main>
  );
}
