"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { EMAIL } from "./site-config"

const label = "flex flex-col gap-1 text-xs font-medium"

// The /work "Hire me" form → /api/contact, which emails Parker through Resend.
export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle")

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    setState("sending")
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    }).catch(() => null)
    if (res?.ok) {
      form.reset()
      setState("done")
    } else setState("error")
  }

  if (state === "done")
    return (
      <div className="flex flex-[2_1_420px] items-center rounded-xl border border-line p-6 text-subtle">
        Thanks, got it. I&apos;ll get back to you within a couple of days.
      </div>
    )

  return (
    <form onSubmit={submit} className="flex flex-[2_1_420px] flex-col gap-2.5">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <label className={label}>
          Name
          <Input name="name" required autoComplete="name" />
        </label>
        <label className={label}>
          Email
          <Input name="email" type="email" required autoComplete="email" />
        </label>
      </div>
      <label className={label}>
        Project
        <Textarea name="project" rows={4} required />
      </label>
      {/* honeypot: people never see it, bots fill it in */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={state === "sending"} className="h-9 rounded-lg px-4 text-[13px]">
          {state === "sending" ? "Sending…" : "Send"}
        </Button>
        {state === "error" && (
          <p className="text-xs text-subtle">
            That didn&apos;t send. Email me at{" "}
            <a href={`mailto:${EMAIL}`} className="font-medium text-ink underline underline-offset-2">
              {EMAIL}
            </a>
            .
          </p>
        )}
      </div>
    </form>
  )
}
