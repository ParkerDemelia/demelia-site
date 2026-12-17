import { NextResponse } from "next/server"
import { subscribe } from "@/lib/newsletter"

// The /audio signup. Joins the same list as the rest of the site (Resend's "Newsletter" segment), so
// episodes and writing go out in one email.
export async function POST(request: Request) {
  const { email } = await request.json().catch(() => ({}))
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 320)
    return NextResponse.json({ error: "Invalid email" }, { status: 400 })
  try {
    await subscribe(email.trim().toLowerCase(), "/audio")
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error("Audio subscribe failed:", e)
    return NextResponse.json({ error: "Could not subscribe" }, { status: 502 })
  }
}
