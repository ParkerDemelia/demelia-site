import { NextResponse } from "next/server"
import { and, eq, isNull } from "drizzle-orm"
import { db, emails } from "@/lib/db"
import { buildEmail, getEmail } from "@/lib/admin/emails"
import { listSubscribers, sendToList } from "@/lib/newsletter"

// Send to the whole list. The composer makes Parker type the subject to confirm; the server checks it
// too, and claims the email (sent_at) before calling Resend so a double click can't send it twice.
export async function POST(request: Request, { params }: { params: { id: string } }) {
  const id = Number(params.id)
  const { confirm } = await request.json().catch(() => ({}))
  const email = await getEmail(id)
  if (!email) return NextResponse.json({ error: "Not found" }, { status: 404 })
  if (email.sentAt) return NextResponse.json({ error: "Already sent." }, { status: 409 })
  if (!email.subject.trim() || !email.bodyHtml.trim()) return NextResponse.json({ error: "Add a subject and some text first." }, { status: 400 })
  if (typeof confirm !== "string" || confirm.trim() !== email.subject.trim())
    return NextResponse.json({ error: "Type the subject exactly to confirm." }, { status: 400 })

  const [claimed] = await db()
    .update(emails)
    .set({ sentAt: new Date() })
    .where(and(eq(emails.id, id), isNull(emails.sentAt)))
    .returning()
  if (!claimed) return NextResponse.json({ error: "Already sent." }, { status: 409 })

  try {
    const recipients = (await listSubscribers()).filter((s) => !s.unsubscribed).length
    const { html, text } = await buildEmail(claimed)
    const broadcastId = await sendToList({ name: email.subject, subject: email.subject, preview: email.preview, html, text })
    const [row] = await db().update(emails).set({ resendBroadcastId: broadcastId, recipients }).where(eq(emails.id, id)).returning()
    return NextResponse.json(row)
  } catch (e) {
    // nothing went out: put it back to a draft
    await db().update(emails).set({ sentAt: null }).where(eq(emails.id, id))
    return NextResponse.json({ error: (e as Error).message }, { status: 502 })
  }
}
