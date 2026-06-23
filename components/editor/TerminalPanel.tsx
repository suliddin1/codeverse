import { CircleAlert, Terminal } from "lucide-react";

type TerminalPanelProps = {
  content: string;
  kind: "stdout" | "stderr";
};

export function TerminalPanel({ content, kind }: TerminalPanelProps) {
  const isError = kind === "stderr";
  const Icon = isError ? CircleAlert : Terminal;

  return (
    <section
      className={`relative z-20 flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg border backdrop-blur-2xl ${
        isError
          ? "border-rose-300/20 bg-[#16090f]/94"
          : "border-emerald-300/20 bg-[#03130f]/94 shadow-[0_0_36px_rgba(52,211,153,0.08)]"
      }`}
    >
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-white/10 px-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Icon className={isError ? "text-rose-300" : "text-emerald-200"} size={16} />
          {isError ? "Errors" : "Output"}
        </div>
        <span className={`font-mono text-[11px] ${isError ? "text-rose-200/55" : "text-emerald-100/55"}`}>
          {kind}
        </span>
      </div>
      <pre
        aria-label={isError ? "Standard error" : "Standard output"}
        className={`min-h-0 flex-1 overflow-auto whitespace-pre-wrap break-words p-3 font-mono text-sm leading-6 ${
          isError ? "text-rose-200" : "text-emerald-200"
        }`}
      >
        {content}
      </pre>
    </section>
  );
}
