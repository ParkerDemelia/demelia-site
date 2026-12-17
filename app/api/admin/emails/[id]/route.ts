import { NextResponse } from "next/server"
import { and, eq, isNull } from "drizzle-orm"
import { db, emails } from "@/lib/db"
import { cleanBody } from "@/lib/admin/posts"

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "")

// Autosave from the composer. A sent email can't change.
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const b = await request.json().catch(() => ({}))
  const set: Partial<typeof emails.$inferInsert> = { updatedAt: new Date() }
  if (b.subject !== undefined) set.subject = str(b.subject, 300).replace(/\s+/g, " ")
  if (b.preview !== undefined) set.preview = str(b.preview, 300).trim() || null
  if (b.bodyHtml !== undefined) set.bodyHtml = cleanBody(str(b.bodyHtml, 2_000_000))
  const [row] = await db()
    .update(emails)
    .set(set)
    .where(and(eq(emails.id, Number(params.id)), isNull(emails.sentAt)))
    .returning()
  if (!row) return NextResponse.json({ error: "Not found, or already sent" }, { status: 409 })
  return NextResponse.json(row)
}

// Only drafts can be deleted; sent emails stay as the record of what went out
export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  await db().delete(emails).where(and(eq(emails.id, Number(params.id)), isNull(emails.sentAt)))
  return NextResponse.json({ ok: true })
}
