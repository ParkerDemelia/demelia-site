import { NextResponse } from "next/server"
import { eq } from "drizzle-orm"
import { db, emails, posts } from "@/lib/db"
import { excerpt } from "@/lib/journal"

// New email draft: blank, or started from a post ({postId}) with its title, opening and full text
export async function POST(request: Request) {
  const { postId } = await request.json().catch(() => ({}))
  let values: typeof emails.$inferInsert = {}
  if (Number.isInteger(postId)) {
    const [post] = await db().select().from(posts).where(eq(posts.id, postId))
    if (!post) return NextResponse.json({ error: "No such post" }, { status: 404 })
    values = { postId: post.id, subject: post.title, preview: post.subtitle || excerpt(post.bodyHtml, 140), bodyHtml: post.bodyHtml }
  }
  const [row] = await db().insert(emails).values(values).returning({ id: emails.id })
  return NextResponse.json({ id: row.id })
}
