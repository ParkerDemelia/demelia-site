"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/audio/ui"
import { cn } from "@/lib/utils"
import type { PostKind, PostStatus } from "@/lib/db/schema"

type Row = {
  id: number
  kind: PostKind
  title: string
  status: PostStatus
  publishedAt: string | null
  series: string | null
  labels: string[]
  cover: string | null
  substackUrl: string | null
}

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "—"

export function ImportReview({ rows: initial }: { rows: Row[] }) {
  const router = useRouter()
  const [rows, setRows] = useState(initial)
  const [busy, setBusy] = useState<"" | "import" | "publish">("")
  const [msg, setMsg] = useState("")

  async function runImport() {
    setBusy("import")
    setMsg("Importing… this copies every image, so it takes a minute.")
    const res = await fetch("/api/admin/import", { method: "POST" }).catch(() => null)
    const data = res ? await res.json().catch(() => null) : null
    setBusy("")
    if (!res?.ok || !data) return setMsg(`Import failed${data?.error ? `: ${data.error}` : ""}.`)
    setMsg(
      [
        `Imported ${data.imported.length}`,
        data.skipped && `${data.skipped} already here`,
        data.failed.length && `${data.failed.length} failed (${data.failed.map((f: { slug: string }) => f.slug).join(", ")})`,
      ]
        .filter(Boolean)
        .join(" · ") + ".",
    )
    router.refresh()
  }

  async function setKind(id: number, kind: PostKind) {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, kind } : r)))
    await fetch(`/api/admin/posts/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind }) })
  }

  const drafts = rows.filter((r) => r.status === "draft")
  async function publishAll() {
    if (!window.confirm(`Publish ${drafts.length} imported posts? They keep their original dates.`)) return
    setBusy("publish")
    const res = await fetch("/api/admin/posts/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: drafts.map((r) => r.id), status: "published" }),
    })
    setBusy("")
    if (!res.ok) return setMsg("Publishing failed.")
    setRows((rs) => rs.map((r) => (r.status === "draft" ? { ...r, status: "published" } : r)))
    setMsg(`Published ${drafts.length}. They show on the site once the journal and shelf pages are live (phase 4).`)
  }

  const counts = { journal: rows.filter((r) => r.kind === "journal").length, fiction: rows.filter((r) => r.kind === "fiction").length }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-lg font-medium">Import from Substack</h1>
          <p className="mt-1 max-w-xl text-sm text-neutral-500">
            Copies every Substack post here with its date, text and images, as drafts. Running it again only adds posts that
            aren&apos;t here yet. Check the kind of each post, open any to fix it up, then publish.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={runImport} disabled={!!busy}>
            {busy === "import" ? "Importing…" : rows.length ? "Import new posts" : "Import from Substack"}
          </Button>
          <Button size="sm" onClick={publishAll} disabled={!!busy || !drafts.length}>
            {busy === "publish" ? "Publishing…" : `Publish ${drafts.length} drafts`}
          </Button>
        </div>
      </div>

      {msg && <p className="rounded-md bg-neutral-100 p-3 text-sm text-neutral-700">{msg}</p>}

      {rows.length > 0 && (
        <>
          <p className="text-sm text-neutral-500">
            {rows.length} imported · {counts.journal} journal · {counts.fiction} shelf
          </p>
          <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center gap-4 py-2.5">
                {r.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.cover} alt="" className="size-10 shrink-0 rounded object-cover" />
                ) : (
                  <span className="size-10 shrink-0 rounded bg-neutral-100" />
                )}
                <span className="w-24 shrink-0 text-sm text-neutral-500">{fmt(r.publishedAt)}</span>
                <span className="min-w-0 flex-1">
                  <Link href={`/admin/posts/${r.id}`} className="block truncate font-medium hover:underline">
                    {r.title || "Untitled"}
                  </Link>
                  <span className="block truncate text-xs text-neutral-500">{[r.series, ...r.labels].filter(Boolean).join(" · ") || " "}</span>
                </span>
                <select
                  value={r.kind}
                  onChange={(e) => setKind(r.id, e.target.value as PostKind)}
                  className={cn("h-8 rounded-md border px-2 text-sm", r.kind === "fiction" ? "border-amber-300 bg-amber-50" : "border-neutral-200 bg-white")}
                  aria-label={`Kind for ${r.title}`}
                >
                  <option value="journal">Journal</option>
                  <option value="fiction">Shelf</option>
                </select>
                <span className="w-20 text-right text-xs text-neutral-500">{r.status}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
