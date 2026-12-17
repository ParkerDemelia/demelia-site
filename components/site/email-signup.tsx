"use client"

import { useState } from "react"
import { usePathname } from "next/navigation"

// "Get new writing by email" → the Resend "Newsletter" segment, through /api/subscribe.
// Emails go out when Parker sends one from /admin/emails; publishing a post never sends anything.
export function EmailSignup({ className = "" }: { className?: string }) {
  const path = usePathname()
  const [email, setEmail] = useState("")
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle")
  const [error, setError] = useState("")

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setState("sending")
    const website = (new FormData(e.currentTarget).get("website") as string) || ""
    const res = await fetch("/api/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, website, source: path }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    if (res?.ok) return setState("done")
    setError(data?.error || "Couldn't sign you up just now. Try again in a minute?")
    setState("error")
  }

  return (
    <div className={`max-w-[440px] ${className}`}>
      <p className="m-0 text-xs font-medium text-subtle">Get new writing by email</p>
      {state === "done" ? (
        <p className="mt-2 text-[14px] text-ink">You&apos;re on the list. Thanks for reading.</p>
      ) : (
        <form onSubmit={submit} className="mt-1.5 flex flex-wrap gap-2">
          {/* bots fill this in; people never see it */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
          <label htmlFor="signup-email" className="sr-only">
            Email address
          </label>
          <input
            id="signup-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-9 min-w-0 flex-[1_1_14rem] rounded-md border border-line bg-white px-3 text-[14px] text-ink outline-none placeholder:text-faint focus:border-rule"
          />
          <button
            type="submit"
            disabled={state === "sending"}
            className="h-9 rounded-md bg-ink px-4 text-[13px] font-semibold text-white hover:bg-ink-soft disabled:opacity-60"
          >
            {state === "sending" ? "Signing up…" : "Subscribe"}
          </button>
          {state === "error" && <p className="m-0 w-full text-[13px] text-red-600">{error}</p>}
        </form>
      )}
    </div>
  )
}
