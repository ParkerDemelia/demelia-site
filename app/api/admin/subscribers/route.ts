import { NextResponse } from "next/server"
import { validEmail } from "@/lib/resend"
import { subscribe } from "@/lib/newsletter"

// Add people to the list in one go: the Substack subscriber export (CSV), or emails pasted one per line.
// Every address-looking thing in the text is taken; duplicates are fine.
export async function POST(request: Request) {
  const { text } = await request.json().catch(() => ({}))
  if (typeof text !== "string") return NextResponse.json({ error: "Bad request" }, { status: 400 })
  const found = [...new Set((text.match(/[^\s,;"'<>]+@[^\s,;"'<>]+\.[^\s,;"'<>]+/g) ?? []).map((e) => e.toLowerCase()))].filter(validEmail)
  if (!found.length) return NextResponse.json({ error: "No email addresses found." }, { status: 400 })
  if (found.length > 1000) return NextResponse.json({ error: "That's over 1,000 addresses, the free plan's limit." }, { status: 400 })

  const failed: string[] = []
  for (const email of found) {
    try {
      await subscribe(email, "import")
    } catch {
      failed.push(email)
    }
  }
  return NextResponse.json({ added: found.length - failed.length, failed })
}
