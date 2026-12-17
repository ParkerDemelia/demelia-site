"use client"

import { useState } from "react"
import { Button, Card, Input } from "@/components/audio/ui"

export function LoginForm({ expired }: { expired: boolean }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle")

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setState("sending")
    const email = new FormData(e.currentTarget).get("email")
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null)
    setState(res?.ok ? "sent" : "error")
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <p className="text-xs font-medium uppercase tracking-[0.3em] text-neutral-500">Admin</p>
      <Card className="mt-3 p-6">
        {state === "sent" ? (
          <p className="text-sm text-neutral-700">If that's the admin email, a sign-in link is on its way. It works once, for 15 minutes.</p>
        ) : (
          <form onSubmit={onSubmit} className="space-y-3">
            {expired && <p className="text-sm text-red-600">That link has expired or was already used. Send a new one.</p>}
            <label className="block text-sm font-medium" htmlFor="email">
              Email
            </label>
            <Input id="email" name="email" type="email" required autoComplete="email" autoFocus />
            <Button type="submit" className="w-full" disabled={state === "sending"}>
              {state === "sending" ? "Sending…" : "Email me a sign-in link"}
            </Button>
            {state === "error" && <p className="text-sm text-red-600">Something went wrong. Try again.</p>}
          </form>
        )}
      </Card>
    </main>
  )
}
