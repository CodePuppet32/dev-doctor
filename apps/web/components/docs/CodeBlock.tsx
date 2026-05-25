"use client";

import { useState } from "react";

interface CodeBlockProps {
  code: string;
  language?: string;
}

const terminalLanguages = new Set([
  "bash",
  "console",
  "powershell",
  "ps1",
  "sh",
  "shell",
  "terminal",
  "text",
]);

export function CodeBlock({ code, language = "" }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const label = language || "text";
  const isTerminal = terminalLanguages.has(label.toLowerCase());

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={`docs-code-block ${isTerminal ? "terminal" : ""}`}>
      <div className="docs-code-toolbar">
        <span>{isTerminal ? "terminal" : label}</span>
        <button
          aria-label={`Copy ${label} code block`}
          onClick={copyCode}
          type="button"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}
