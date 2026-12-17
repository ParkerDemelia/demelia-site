import Link from "next/link"
import { and, desc, eq, ilike, or, sql } from "drizzle-orm"
import { db, posts, type PostKind, type PostStatus } from "@/lib/db"
import { KIND_LABEL, KINDS, STATUSES } from "@/lib/admin/posts"
import { cn } from "@/lib/utils"
import { NewPostButton } from "./new-post-button"

export const dynamic = "force-dynamic"

type Search = { kind?: string; status?: string; q?: string }

const STATUS_STYLE: Record<PostStatus, string> = {
  draft: "bg-neutral-100 text-neutral-600",
  scheduled: "bg-amber-50 text-amber-700",
  published: "bg-emerald-50 text-emerald-700",
  unlisted: "bg-sky-50 text-sky-700",
  private: "bg-neutral-900 text-white",
}

const fmt = (d: Date | null) => (d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "—")

export default async function PostsPage({ searchParams }: { searchParams: Search }) {
  const kind = KINDS.includes(searchParams.kind as PostKind) ? (searchParams.kind as PostKind) : undefined
  const status = STATUSES.includes(searchParams.status as PostStatus) ? (searchParams.status as PostStatus) : undefined
  const q = searchParams.q?.trim()

  const rows = await db()
    .select({ id: posts.id, kind: posts.kind, title: posts.title, status: posts.status, publishedAt: posts.publishedAt, updatedAt: posts.updatedAt, series: posts.series, labels: posts.labels })
    .from(posts)
    .where(
      and(
        kind ? eq(posts.kind, kind) : undefined,
        status ? eq(posts.status, status) : undefined,
        q ? or(ilike(posts.title, `%${q}%`), ilike(posts.bodyHtml, `%${q}%`)) : undefined,
      ),
    )
    // drafts without a date first, then newest
    .orderBy(sql`${posts.publishedAt} desc nulls first`, desc(posts.updatedAt))

  const href = (next: Search) => {
    const p = new URLSearchParams(Object.entries({ kind, status, q, ...next }).filter(([, v]) => v) as [string, string][])
    return `/admin/posts${p.size ? `?${p}` : ""}`
  }
  const pill = (active: boolean) =>
    cn("rounded-full border px-3 py-1 text-xs", active ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-200 text-neutral-600 hover:border-neutral-400")

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-medium">Posts</h1>
        <div className="flex gap-2">
          <NewPostButton kind="journal">New journal entry</NewPostButton>
          <NewPostButton kind="fiction" variant="outline">
            New fiction
          </NewPostButton>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link href={href({ kind: undefined })} className={pill(!kind)}>
          All
        </Link>
        {KINDS.map((k) => (
          <Link key={k} href={href({ kind: k })} className={pill(kind === k)}>
            {KIND_LABEL[k]}
          </Link>
        ))}
        <span className="mx-1 h-4 w-px bg-neutral-200" />
        {STATUSES.map((s) => (
          <Link key={s} href={href({ status: status === s ? undefined : s })} className={pill(status === s)}>
            {s}
          </Link>
        ))}
        <form action="/admin/posts" className="ml-auto">
          {kind && <input type="hidden" name="kind" value={kind} />}
          {status && <input type="hidden" name="status" value={status} />}
          <input
            name="q"
            defaultValue={q}
            placeholder="Search"
            className="h-8 w-48 rounded-md border border-neutral-200 px-3 text-sm placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-950"
          />
        </form>
      </div>

      {rows.length ? (
        <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
          {rows.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/posts/${p.id}`} className="flex items-center gap-4 py-3 hover:bg-neutral-50">
                <span className="w-24 shrink-0 text-sm text-neutral-500">{fmt(p.publishedAt)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{p.title || <span className="text-neutral-400">Untitled</span>}</span>
                  <span className="block truncate text-xs text-neutral-500">
                    {[KIND_LABEL[p.kind], p.series, ...p.labels].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className={cn("rounded-full px-2 py-0.5 text-xs", STATUS_STYLE[p.status])}>{p.status}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-12 text-center text-sm text-neutral-500">No posts{kind || status || q ? " match" : " yet"}.</p>
      )}
    </div>
  )
}
