import { CircleAlert, Terminal } from "lucide-react";

type ConsolePanelProps = {
  activeStream: "stderr" | "stdout";
  onStreamChange: (stream: "stderr" | "stdout") => void;
  requestError: string | null;
  stderr: string;
  stdout: string;
  summary: string;
};

export function ConsolePanel({
  activeStream,
  onStreamChange,
  requestError,
  stderr,
  stdout,
  summary,
}: ConsolePanelProps) {
  const showErrors = Boolean(stderr);
  const content = activeStream === "stderr" ? stderr : stdout;
  const isError = activeStream === "stderr" || Boolean(requestError);

  return (
    <section className="ide-panel console-panel" data-error={isError || undefined}>
      <div className="panel-header console-header">
        <div className="console-streams" aria-label="Compiler output streams" role="group">
          <button
            aria-pressed={activeStream === "stdout"}
            className="console-stream"
            data-active={activeStream === "stdout" || undefined}
            onClick={() => onStreamChange("stdout")}
            type="button"
          >
            <Terminal aria-hidden="true" size={13} />
            <span>Output</span>
          </button>

          {showErrors ? (
            <button
              aria-pressed={activeStream === "stderr"}
              className="console-stream console-stream-error"
              data-active={activeStream === "stderr" || undefined}
              onClick={() => onStreamChange("stderr")}
              type="button"
            >
              <CircleAlert aria-hidden="true" size={13} />
              <span>Errors</span>
            </button>
          ) : null}
        </div>

        <span className="console-summary" title={summary}>
          {summary}
        </span>
      </div>

      <pre
        aria-label={isError ? "Standard error" : "Standard output"}
        aria-live="polite"
        className="console-content"
        data-error={isError || undefined}
      >
        {content || <span className="console-empty">No output yet</span>}
      </pre>
    </section>
  );
}
