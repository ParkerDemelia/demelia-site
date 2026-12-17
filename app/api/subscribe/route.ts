import { NextResponse } from "next/server"
import { validEmail } from "@/lib/resend"
import { subscribe } from "@/lib/newsletter"

// The site's email signup (components/site/email-signup.tsx) → the Resend "Newsletter" segment.
export async function POST(request: Request) {
  const { email, website, source } = await request.json().catch(() => ({}))
  // "website" is a hidden field people never fill in; bots do
  if (website) return NextResponse.json({ ok: true })
  const clean = typeof email === "string" ? email.trim().toLowerCase() : ""
  if (!validEmail(clean)) return NextResponse.json({ error: "That email doesn't look right." }, { status: 400 })
  try {
    await subscribe(clean, typeof source === "string" ? source.slice(0, 100) : "site")
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error("[subscribe]", (e as Error).message)
    return NextResponse.json({ error: "Couldn't sign you up just now. Try again in a minute?" }, { status: 502 })
  }
}
