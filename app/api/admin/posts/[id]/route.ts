import { NextResponse } from "next/server"
import { eq } from "drizzle-orm"
import { db, posts, type PostKind, type Spine } from "@/lib/db"
import { cleanBody, KINDS, refreshSite, STATUSES, slugify, toDate, uniqueSlug } from "@/lib/admin/posts"

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : undefined)
// a text field that can be cleared: "" or null clears it
const optional = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max).trim() || null : null)

// Saves whichever fields the editor sends (it autosaves as you type).
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const id = Number(params.id)
  const [current] = await db().select().from(posts).where(eq(posts.id, id))
  if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 })
  const b = await request.json().catch(() => ({}))

  const set: Partial<typeof posts.$inferInsert> = { updatedAt: new Date() }
  if (b.title !== undefined) set.title = str(b.title, 300) ?? ""
  if (b.subtitle !== undefined) set.subtitle = optional(b.subtitle, 500)
  if (b.bodyHtml !== undefined) set.bodyHtml = cleanBody(str(b.bodyHtml, 2_000_000) ?? "")
  if (b.kind !== undefined && KINDS.includes(b.kind)) set.kind = b.kind as PostKind
  if (b.status !== undefined && STATUSES.includes(b.status)) set.status = b.status
  if (b.publishedAt !== undefined) set.publishedAt = toDate(b.publishedAt)
  if (b.series !== undefined) set.series = optional(b.series, 120)
  if (b.labels !== undefined && Array.isArray(b.labels))
    set.labels = [...new Set((b.labels as unknown[]).map((l) => String(l).trim().toLowerCase()).filter(Boolean))].slice(0, 20)
  if (b.spine !== undefined) set.spine = b.spine && typeof b.spine === "object" ? (b.spine as Spine) : null
  if (b.cover !== undefined) set.cover = optional(b.cover, 2000)

  // the slug follows the title until the post has been out once; after that only an explicit edit changes it
  const kind = set.kind ?? current.kind
  const wantSlug = typeof b.slug === "string" && b.slug.trim() ? slugify(b.slug) : undefined
  const followTitle = !current.publishedAt && set.title !== undefined && !wantSlug
  if (wantSlug || followTitle || kind !== current.kind)
    set.slug = await uniqueSlug(kind, wantSlug ?? (followTitle ? set.title || "untitled" : current.slug), id)

  // going public without a date stamps it now
  const status = set.status ?? current.status
  if (["published", "unlisted"].includes(status) && !(set.publishedAt ?? current.publishedAt)) set.publishedAt = new Date()

  const [row] = await db().update(posts).set(set).where(eq(posts.id, id)).returning()
  refreshSite(current.status, row.status)
  return NextResponse.json(row)
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const [gone] = await db().delete(posts).where(eq(posts.id, Number(params.id))).returning({ status: posts.status })
  refreshSite(gone?.status)
  return NextResponse.json({ ok: true })
}
