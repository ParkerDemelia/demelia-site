import { eq } from "drizzle-orm"
import { db, emails, posts } from "@/lib/db"
import { renderEmail } from "@/lib/email-template"
import { postHref } from "@/lib/journal"
import { SITE_URL } from "@/lib/admin/posts"

// The rendered HTML and text of an email draft, as subscribers will get it
export async function buildEmail(email: typeof emails.$inferSelect) {
  const [post] = email.postId
    ? await db().select({ kind: posts.kind, slug: posts.slug }).from(posts).where(eq(posts.id, email.postId))
    : []
  return renderEmail({
    subject: email.subject || "Untitled",
    preview: email.preview,
    bodyHtml: email.bodyHtml,
    postUrl: post ? `${SITE_URL}${postHref(post)}` : null,
    date: email.sentAt ?? new Date(),
  })
}

export async function getEmail(id: number) {
  const [email] = await db().select().from(emails).where(eq(emails.id, id))
  return email
}
