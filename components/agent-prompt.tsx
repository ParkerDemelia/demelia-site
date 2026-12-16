"use client"

import { useState } from "react"
import { Check, Copy } from "lucide-react"

// A prefilled prompt to paste into your own AI agent — one compact row with a copy button.
// In a case study, write it as a fenced code block tagged `agent`.
export function AgentPrompt({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // clipboard blocked (insecure context, permissions) — the text is still selectable
    }
  }

  return (
    <span className="my-6 block overflow-hidden rounded-xl border border-border bg-muted/40">
      <span className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">send this to your agent</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label={copied ? "Copied" : "Copy prompt"}
        >
          {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "copied" : "copy"}
        </button>
      </span>
      <span className="block select-all px-4 py-3 font-mono text-[13px] leading-relaxed text-foreground/90">{text}</span>
    </span>
  )
}
