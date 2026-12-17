import { NextResponse } from "next/server"
import { db, posts, type PostKind } from "@/lib/db"
import { KINDS, uniqueSlug } from "@/lib/admin/posts"

// New empty draft of the given kind; the editor opens it.
export async function POST(request: Request) {
  const { kind } = await request.json().catch(() => ({}))
  if (!KINDS.includes(kind)) return NextResponse.json({ error: "Unknown kind" }, { status: 400 })
  const [row] = await db()
    .insert(posts)
    .values({ kind: kind as PostKind, slug: await uniqueSlug(kind, "untitled"), status: "draft" })
    .returning({ id: posts.id })
  return NextResponse.json({ id: row.id })
}
