"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button, Input } from "@/components/audio/ui"
import { RichTextEditor, SAVE_LABEL, useAutosave } from "@/components/admin/rich-text"
import { cn } from "@/lib/utils"

type Email = {
  id: number
  subject: string
  preview: string | null
  bodyHtml: string
  fromPost: boolean
  sentAt: string | null
  recipients: number | null
}

export function EmailComposer({ email: initial, from, testTo, canSend }: { email: Email; from: string; testTo: string; canSend: boolean }) {
  const router = useRouter()
  const [email, setEmail] = useState(initial)
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState<"" | "test" | "send">("")
  const [confirming, setConfirming] = useState(false)
  const [typed, setTyped] = useState("")
  const { save, queue, flush, discard } = useAutosave(`/api/admin/emails/${initial.id}`)
  const sent = Boolean(email.sentAt)

  const update = (fields: Partial<Email>) => {
    setEmail((e) => ({ ...e, ...fields }))
    queue(fields)
  }

  async function test() {
    setBusy("test")
    if (!(await flush())) return setBusy("")
    const res = await fetch(`/api/admin/emails/${initial.id}/test`, { method: "POST" })
    const data = await res.json().catch(() => ({}))
    setBusy("")
    setNote(
      !res.ok
        ? `Test failed: ${data.error ?? res.status}`
        : data.sent
          ? `Test sent to ${data.to}. Check your inbox.`
          : "Resend isn't set up here (no RESEND_API_KEY), so the test was only logged. It sends on the live site.",
    )
  }

  async function send() {
    setBusy("send")
    if (!(await flush())) return setBusy("")
    const res = await fetch(`/api/admin/emails/${initial.id}/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: typed }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy("")
    if (!res.ok) return setNote(`Not sent: ${data.error ?? res.status}`)
    setEmail((e) => ({ ...e, sentAt: data.sentAt, recipients: data.recipients }))
    setConfirming(false)
    setNote(`Sent${data.recipients != null ? ` to ${data.recipients} subscribers` : ""}. Resend delivers it over the next few minutes.`)
    router.refresh()
  }

  async function remove() {
    if (!window.confirm(`Delete the draft “${email.subject || "Untitled"}”?`)) return
    discard()
    await fetch(`/api/admin/emails/${initial.id}`, { method: "DELETE" })
    router.push("/admin/emails")
    router.refresh()
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_260px]">
      <div className="min-w-0">
        <div className="mb-4 flex items-center justify-between text-sm text-neutral-500">
          <Link href="/admin/emails" className="hover:text-neutral-950">
            ← Email
          </Link>
          <span className={cn(save === "error" && "text-red-600")} aria-live="polite">
            {sent ? "Sent — can't be edited" : SAVE_LABEL[save]}
          </span>
        </div>

        <div className={cn("reading mx-auto max-w-[680px]", sent && "pointer-events-none opacity-80")}>
          <textarea
            value={email.subject}
            onChange={(e) => update({ subject: e.target.value.replace(/\n/g, " ") })}
            placeholder="Subject"
            rows={1}
            readOnly={sent}
            className="reading-title w-full resize-none overflow-hidden bg-transparent placeholder:text-neutral-300 focus:outline-none [field-sizing:content]"
          />
          <input
            value={email.preview ?? ""}
            onChange={(e) => update({ preview: e.target.value })}
            placeholder="Inbox preview line (optional)"
            readOnly={sent}
            className="reading-subtitle w-full bg-transparent text-base placeholder:text-neutral-300 focus:outline-none"
          />
          <RichTextEditor initialHtml={initial.bodyHtml} onChange={(bodyHtml) => queue({ bodyHtml })} onNote={setNote} placeholder="Write your email…" />
        </div>
      </div>

      <aside className="space-y-5 text-sm lg:sticky lg:top-6 lg:self-start">
        {note && <p className="rounded-md bg-neutral-100 p-3 text-neutral-700">{note}</p>}

        <div className="space-y-1 text-neutral-500">
          <p>
            <span className="text-neutral-400">From</span> {from}
          </p>
          {email.fromPost && <p>Ends with a “Read on parkerdemelia.com” button linking to the post.</p>}
          {sent && (
            <p className="text-neutral-700">
              Sent {new Date(email.sentAt!).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
              {email.recipients != null && ` to ${email.recipients}`}.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Button variant="outline" asChild>
            <Link href={`/admin/emails/${initial.id}/preview`} target="_blank" onClick={() => flush()}>
              Preview
            </Link>
          </Button>
          {!sent && (
            <>
              <Button variant="outline" onClick={test} disabled={!!busy || !email.subject.trim()}>
                {busy === "test" ? "Sending test…" : `Send test to ${testTo}`}
              </Button>
              {!confirming ? (
                <Button onClick={() => setConfirming(true)} disabled={!!busy || !email.subject.trim() || !canSend}>
                  Send to the list…
                </Button>
              ) : (
                <div className="space-y-2 rounded-md border border-neutral-300 p-3">
                  <p className="text-neutral-700">This goes to everyone on the list and can&apos;t be undone. Type the subject to confirm:</p>
                  <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={email.subject} autoFocus />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={send} disabled={!!busy || typed.trim() !== email.subject.trim()}>
                      {busy === "send" ? "Sending…" : "Send now"}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => (setConfirming(false), setTyped(""))}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
              {!canSend && <p className="text-xs text-neutral-500">Sending to the list only works on the live site, where the Resend key is.</p>}
              <Button variant="ghost" className="text-red-600 hover:text-red-700" onClick={remove} disabled={!!busy}>
                Delete draft
              </Button>
            </>
          )}
        </div>
      </aside>
    </div>
  )
}
