import { NextResponse } from "next/server"
import { sendEmail, validEmail } from "@/lib/resend"

// The /work "Hire me" form. Emails CONTACT_TO (default Parker) from CONTACT_FROM, which must be an
// address on a domain verified in Resend; reply-to is the sender so you can just hit reply.
const TO = process.env.CONTACT_TO ?? "parker.demelia@gmail.com"
const FROM = process.env.CONTACT_FROM ?? "Parker Demelia site <onboarding@resend.dev>"

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "")

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  // honeypot filled in → pretend it worked
  if (clean(body.website, 200)) return NextResponse.json({ ok: true })

  const name = clean(body.name, 200)
  const email = clean(body.email, 320)
  const project = clean(body.project, 5000)
  if (!name || !project || !validEmail(email)) return NextResponse.json({ error: "Missing fields" }, { status: 400 })
  if (!process.env.RESEND_API_KEY) return NextResponse.json({ error: "Not configured" }, { status: 500 })

  const ok = await sendEmail({
    from: FROM,
    to: [TO],
    reply_to: email,
    subject: `New project inquiry from ${name.replace(/[\r\n]+/g, " ")}`,
    text: `${name} <${email}>\n\n${project}`,
  })
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Could not send" }, { status: 500 })
}
