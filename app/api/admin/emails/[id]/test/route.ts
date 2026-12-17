import { NextResponse } from "next/server"
import { adminEmail } from "@/lib/admin/session"
import { buildEmail, getEmail } from "@/lib/admin/emails"
import { configured, sendTest } from "@/lib/newsletter"

// Send one copy to Parker, to check it in a real inbox before sending to the list
export async function POST(_: Request, { params }: { params: { id: string } }) {
  const email = await getEmail(Number(params.id))
  if (!email) return NextResponse.json({ error: "Not found" }, { status: 404 })
  if (!email.subject.trim()) return NextResponse.json({ error: "Add a subject first." }, { status: 400 })
  try {
    const { html, text } = await buildEmail(email)
    await sendTest(adminEmail(), { subject: email.subject, html, text })
    return NextResponse.json({ ok: true, to: adminEmail(), sent: configured() })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 })
  }
}
