"use client";

import Editor, { type BeforeMount } from "@monaco-editor/react";
import { FileCode2, LoaderCircle } from "lucide-react";
import { useCallback } from "react";

type CodeEditorPanelProps = {
  code: string;
  isBusy: boolean;
  onCodeChange: (code: string) => void;
};

export function CodeEditorPanel({ code, isBusy, onCodeChange }: CodeEditorPanelProps) {
  const configureEditor: BeforeMount = useCallback((monaco) => {
    monaco.editor.defineTheme("codeverse-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { foreground: "C792EA", token: "keyword" },
        { foreground: "C3E88D", token: "string" },
        { foreground: "F78C6C", token: "number" },
        { foreground: "5C6773", fontStyle: "italic", token: "comment" },
        { foreground: "82AAFF", token: "type" },
        { foreground: "89DDFF", token: "delimiter" },
      ],
      colors: {
        "editor.background": "#070B12",
        "editor.foreground": "#D8DEE9",
        "editorCursor.foreground": "#67D9E8",
        "editorLineNumber.foreground": "#3D4756",
        "editorLineNumber.activeForeground": "#8A97A8",
        "editor.selectionBackground": "#2B718733",
        "editor.inactiveSelectionBackground": "#2B71871F",
        "editor.lineHighlightBackground": "#FFFFFF05",
        "editorIndentGuide.background1": "#FFFFFF0B",
        "editorIndentGuide.activeBackground1": "#67D9E833",
        "editorBracketMatch.background": "#67D9E812",
        "editorBracketMatch.border": "#67D9E84D",
        "editorGutter.background": "#070B12",
        "scrollbarSlider.background": "#91A4BA1A",
        "scrollbarSlider.hoverBackground": "#91A4BA33",
        "scrollbarSlider.activeBackground": "#67D9E84D",
      },
    });
  }, []);

  return (
    <section className="ide-panel editor-panel">
      <div className="panel-header editor-panel-header">
        <div className="file-tab">
          <FileCode2 aria-hidden="true" size={14} />
          <span>main.cpp</span>
        </div>
        <span className="panel-meta">C++17</span>
      </div>

      <div className="monaco-host">
        <Editor
          beforeMount={configureEditor}
          language="cpp"
          loading={
            <div className="editor-loading">
              <LoaderCircle className="spin" size={16} />
              <span>Loading editor</span>
            </div>
          }
          onChange={(value) => onCodeChange(value ?? "")}
          options={{
            automaticLayout: true,
            bracketPairColorization: { enabled: true },
            cursorBlinking: "smooth",
            cursorSmoothCaretAnimation: "on",
            fontFamily: "var(--font-jetbrains-mono), ui-monospace, monospace",
            fontLigatures: true,
            fontSize: 14,
            folding: true,
            glyphMargin: false,
            guides: { bracketPairs: true, indentation: true },
            lineHeight: 23,
            lineNumbersMinChars: 3,
            minimap: { enabled: false },
            overviewRulerBorder: false,
            padding: { bottom: 14, top: 14 },
            readOnly: isBusy,
            renderLineHighlight: "all",
            renderWhitespace: "selection",
            scrollbar: { horizontalScrollbarSize: 8, verticalScrollbarSize: 8 },
            scrollBeyondLastLine: false,
            smoothScrolling: true,
            stickyScroll: { enabled: false },
            tabSize: 4,
          }}
          path="main.cpp"
          theme="codeverse-dark"
          value={code}
        />
      </div>
    </section>
  );
}
