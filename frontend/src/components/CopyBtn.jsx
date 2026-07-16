import React, { useState } from "react";
import { Copy, Check } from "@phosphor-icons/react";

export default function CopyBtn({ value, testId = "copy-btn", className = "" }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };
  return (
    <button
      data-testid={testId}
      onClick={onCopy}
      className={`inline-flex items-center gap-1.5 px-2 py-1 border border-[#27272A] text-[#A1A1AA] hover:text-[#CCFF00] hover:border-[#CCFF00] transition-colors text-xs font-mono ${className}`}
    >
      {copied ? <Check size={12} weight="bold" /> : <Copy size={12} weight="bold" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}
