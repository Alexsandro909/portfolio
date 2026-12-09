"use client";

import { useState } from "react";

export function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex h-11 items-center gap-3 rounded-sm border border-line px-4 font-mono text-sm text-muted transition-colors duration-150 hover:border-line-strong hover:text-text"
    >
      <span>{email}</span>
      <span aria-live="polite" className={copied ? "text-accent-text" : ""}>
        {copied ? "copied" : "copy"}
      </span>
    </button>
  );
}
