"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/audio/ui"

type PostOption = { id: number; title: string; kind: string }

// "Weekly email" (a note, this week's episode with takeaways, new writing), "Blank email", or one post
export function NewEmail({ posts }: { posts: PostOption[] }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [postId, setPostId] = useState("")

  async function create(body: Record<string, unknown> = {}) {
    setBusy(true)
    const res = await fetch("/api/admin/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    const { id } = await res.json()
    router.push(`/admin/emails/${id}`)
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {posts.length > 0 && (
        <>
          <select
            value={postId}
            onChange={(e) => setPostId(e.target.value)}
            className="h-8 max-w-56 rounded-md border border-neutral-200 bg-white px-2 text-sm"
            aria-label="Post to send"
          >
            <option value="">Choose a post…</option>
            {posts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title || "Untitled"}
              </option>
            ))}
          </select>
          <Button variant="outline" size="sm" disabled={busy || !postId} onClick={() => create({ postId: Number(postId) })}>
            Email this post
          </Button>
        </>
      )}
      <Button variant="outline" size="sm" disabled={busy} onClick={() => create()}>
        Blank email
      </Button>
      <Button size="sm" disabled={busy} onClick={() => create({ weekly: true })}>
        Weekly email
      </Button>
    </div>
  )
}

// Paste the Substack export (or any list of addresses) to add them to the list
export function ImportSubscribers() {
  const router = useRouter()
  const [text, setText] = useState("")
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState("")

  async function readFile(file: File) {
    setText(await file.text())
  }

  async function run() {
    const n = new Set(text.match(/[^\s,;"'<>]+@[^\s,;"'<>]+\.[^\s,;"'<>]+/g) ?? []).size
    if (!n) return setMsg("No email addresses found in that.")
    if (!window.confirm(`Add ${n} address${n === 1 ? "" : "es"} to the list?`)) return
    setBusy(true)
    setMsg("Adding… (about a second each)")
    const res = await fetch("/api/admin/subscribers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) return setMsg(data.error ?? "That didn't work.")
    setMsg(`Added ${data.added}.${data.failed?.length ? ` Couldn't add: ${data.failed.join(", ")}.` : ""}`)
    setText("")
    router.refresh()
  }

  return (
    <details className="rounded-md border border-neutral-200 p-4 text-sm">
      <summary className="cursor-pointer font-medium">Add subscribers</summary>
      <p className="mt-2 text-neutral-500">
        For moving your Substack list over: on Substack go to Settings → Subscribers → Export, then choose the CSV here (or paste
        addresses, one per line). Only add people who signed up to hear from you.
      </p>
      <input
        type="file"
        accept=".csv,text/csv,text/plain"
        className="mt-3 block text-sm"
        onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])}
      />
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        placeholder="name@example.com"
        className="mt-3 w-full rounded-md border border-neutral-200 p-2 font-mono text-xs"
      />
      <div className="mt-2 flex items-center gap-3">
        <Button size="sm" variant="outline" disabled={busy || !text.trim()} onClick={run}>
          {busy ? "Adding…" : "Add to the list"}
        </Button>
        {msg && <span className="text-neutral-600">{msg}</span>}
      </div>
    </details>
  )
}
