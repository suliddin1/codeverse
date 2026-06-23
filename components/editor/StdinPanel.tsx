"use client";

import { TextCursorInput } from "lucide-react";

type StdinPanelProps = {
  disabled: boolean;
  onChange: (value: string) => void;
  value: string;
};

export function StdinPanel({ disabled, onChange, value }: StdinPanelProps) {
  return (
    <section className="ide-panel input-panel">
      <div className="panel-header">
        <div className="panel-title">
          <TextCursorInput aria-hidden="true" size={14} />
          <span>Standard Input</span>
        </div>
        <span className="panel-meta">stdin</span>
      </div>
      <textarea
        aria-label="Standard input"
        className="stdin-textarea"
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Enter program input"
        spellCheck={false}
        value={value}
      />
    </section>
  );
}
