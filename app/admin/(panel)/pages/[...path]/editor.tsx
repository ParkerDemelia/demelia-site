"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/audio/ui"

// A plain text editor for one content/ file. Saving is a deliberate click (each save is a commit and a
// redeploy on the live site), so there is no autosave; leaving with unsaved changes asks first.
export function PageEditor({ path, text: initial, sha: initialSha, url, live }: { path: string; text: string; sha: string; url: string | null; live: boolean }) {
  const [text, setText] = useState(initial)
  const [saved, setSaved] = useState(initial)
  const [sha, setSha] = useState(initialSha)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ ok: boolean; msg: string; commit?: string | null } | null>(null)
  const dirty = text !== saved

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault()
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  async function save() {
    setBusy(true)
    setNote(null)
    const res = await fetch("/api/admin/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path, text, sha }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) return setNote({ ok: false, msg: data.error ?? `Error ${res.status}` })
    setSaved(text)
    setSha(data.sha)
    setNote({ ok: true, msg: data.live ? "Saved to GitHub. The site updates in about a minute." : "Saved to the file on this computer.", commit: data.commit })
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm text-neutral-500">
        <Link href="/admin/pages" className="hover:text-neutral-950">
          ← Pages
        </Link>
        <div className="flex items-center gap-3">
          {url && (
            <a href={url} target="_blank" rel="noreferrer" className="hover:text-neutral-950">
              View page ↗
            </a>
          )}
          <span>{dirty ? "Unsaved changes" : "Saved"}</span>
          <Button size="sm" onClick={save} disabled={busy || !dirty}>
            {busy ? "Saving…" : live ? "Save & publish" : "Save"}
          </Button>
        </div>
      </div>
      <h1 className="font-mono text-sm text-neutral-600">{path}</h1>
      {note && (
        <p className={`mt-2 text-sm ${note.ok ? "text-emerald-700" : "text-red-600"}`}>
          {note.msg}{" "}
          {note.commit && (
            <a href={note.commit} target="_blank" rel="noreferrer" className="underline underline-offset-4">
              See the commit
            </a>
          )}
        </p>
      )}
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "s") {
            e.preventDefault()
            if (dirty && !busy) save()
          }
        }}
        spellCheck
        className="mt-3 h-[70vh] w-full rounded-md border border-neutral-200 bg-white p-4 font-mono text-[13px] leading-relaxed outline-none focus:border-neutral-400"
      />
      <p className="mt-2 text-xs text-neutral-500">
        Markdown, with the frontmatter between the <code>---</code> lines. Obsidian extras work as before: <code>![[image.jpg]]</code> from attachments, <code>%%</code> hides lines. ⌘S saves.
      </p>
    </div>
  )
}
