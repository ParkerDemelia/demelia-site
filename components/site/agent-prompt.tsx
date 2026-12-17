"use client"

import { useState } from "react"
import { Check, Copy } from "lucide-react"

// A prefilled prompt to paste into your own AI agent, with a copy button (white theme).
// In a case study, write it as a fenced code block tagged `agent`.
export function AgentPrompt({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // clipboard blocked: the text is still selectable
    }
  }

  return (
    <span className="my-6 block overflow-hidden rounded-xl border border-line bg-wash">
      <span className="flex items-center justify-between gap-3 border-b border-line px-4 py-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-quiet">Send this to your agent</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs text-quiet hover:bg-tint hover:text-ink"
          aria-label={copied ? "Copied" : "Copy prompt"}
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </span>
      <span className="block select-all px-4 py-3 font-mono text-[13px] leading-relaxed text-ink">{text}</span>
    </span>
  )
}
