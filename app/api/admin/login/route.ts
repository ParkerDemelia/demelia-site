import { NextResponse } from "next/server"
import { and, count, gt, isNull } from "drizzle-orm"
import { db, loginTokens } from "@/lib/db"
import { adminEmail, hashToken, newToken } from "@/lib/admin/session"
import { sendEmail } from "@/lib/resend"

const FROM = process.env.ADMIN_FROM ?? process.env.CONTACT_FROM ?? "parkerdemelia.com <hello@parkerdemelia.com>"
const LINK_MINUTES = 15

// Emails a one-time sign-in link to ADMIN_EMAIL. Answers the same way for any address,
// so the form doesn't tell anyone which email is the admin's.
export async function POST(request: Request) {
  const { email } = await request.json().catch(() => ({}))
  if (typeof email !== "string" || email.trim().toLowerCase() !== adminEmail()) return NextResponse.json({ ok: true })

  // at most 5 live links at once, so the form can't be used to flood the inbox
  const [{ live }] = await db()
    .select({ live: count() })
    .from(loginTokens)
    .where(and(isNull(loginTokens.usedAt), gt(loginTokens.expiresAt, new Date())))
  if (live >= 5) return NextResponse.json({ ok: true })

  const token = newToken()
  await db()
    .insert(loginTokens)
    .values({ tokenHash: await hashToken(token), expiresAt: new Date(Date.now() + LINK_MINUTES * 60_000) })
  const link = `${new URL(request.url).origin}/api/admin/verify?token=${token}`

  // local dev without a Resend key: print the link instead
  if (!process.env.RESEND_API_KEY && process.env.NODE_ENV !== "production") {
    console.log(`\n[admin] sign-in link: ${link}\n`)
    return NextResponse.json({ ok: true })
  }
  const sent = await sendEmail({
    from: FROM,
    to: [adminEmail()],
    subject: "Sign in to parkerdemelia.com",
    text: `Sign in to the admin:\n\n${link}\n\nThe link works once and expires in ${LINK_MINUTES} minutes. If you didn't ask for it, ignore this email.`,
  })
  if (!sent) return NextResponse.json({ error: "Could not send the email" }, { status: 500 })
  return NextResponse.json({ ok: true })
}
