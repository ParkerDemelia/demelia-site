import { EMAIL } from "@/components/site/site-config"

// The email list lives in Resend: every subscriber is a Resend contact in the "Newsletter" segment,
// and each email is a Resend broadcast to that segment (docs/admin-plan.md, phase 5).
// Without RESEND_API_KEY (local dev) nothing is sent: calls log what they would have done.

const API = "https://api.resend.com"
const SEGMENT_NAME = "Newsletter"

export const NEWSLETTER_FROM = process.env.NEWSLETTER_FROM || "Parker Demelia <hello@parkerdemelia.com>"
export const REPLY_TO = EMAIL

export const configured = () => Boolean(process.env.RESEND_API_KEY)

// Resend allows about 2 requests a second; on "too many requests" wait and try again
async function resend<T>(path: string, init?: { method?: string; body?: unknown }, tries = 4): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  })
  if (res.status === 429 && tries > 1) {
    await new Promise((r) => setTimeout(r, 1100))
    return resend<T>(path, init, tries - 1)
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data?.message || `Resend ${res.status} on ${path}`), { status: res.status })
  return data as T
}

// The segment's id, found by name (made the first time it's needed)
let segmentId: string | undefined
export async function newsletterSegment() {
  if (segmentId) return segmentId
  const { data } = await resend<{ data: { id: string; name: string }[] }>("/segments?limit=100")
  segmentId = data.find((s) => s.name === SEGMENT_NAME)?.id ?? (await resend<{ id: string }>("/segments", { method: "POST", body: { name: SEGMENT_NAME } })).id
  return segmentId
}

// Add someone to the list. Signing up again is fine, and re-subscribes someone who had unsubscribed.
export async function subscribe(email: string, source: string) {
  if (!configured()) return console.log(`[newsletter] would subscribe ${email} (${source})`)
  const segment = await newsletterSegment()
  try {
    await resend("/contacts", { method: "POST", body: { email, unsubscribed: false, segments: [{ id: segment }] } })
  } catch {
    // already a contact (from /audio, say): put them in the segment and turn emails back on
    const who = encodeURIComponent(email)
    await resend(`/contacts/${who}/segments/${segment}`, { method: "POST" })
    await resend(`/contacts/${who}`, { method: "PATCH", body: { unsubscribed: false } })
  }
}

export type Subscriber = { id: string; email: string; unsubscribed: boolean; created_at: string }

export async function listSubscribers(): Promise<Subscriber[]> {
  if (!configured()) return []
  const segment = await newsletterSegment()
  const all: Subscriber[] = []
  let after: string | undefined
  for (let i = 0; i < 100; i++) {
    const page = await resend<{ data: Subscriber[]; has_more: boolean }>(
      `/contacts?segment_id=${segment}&limit=100${after ? `&after=${after}` : ""}`,
    )
    all.push(...page.data)
    if (!page.has_more || !page.data.length) break
    after = page.data[page.data.length - 1].id
  }
  return all
}

// One copy to one address, for checking how it looks. The unsubscribe link only works in real sends.
export async function sendTest(to: string, email: { subject: string; html: string; text: string }) {
  const html = email.html.replaceAll("{{{RESEND_UNSUBSCRIBE_URL}}}", "#")
  const text = email.text.replaceAll("{{{RESEND_UNSUBSCRIBE_URL}}}", "(unsubscribe link)")
  if (!configured()) return console.log(`[newsletter] would send test "${email.subject}" to ${to}`)
  await resend("/emails", { method: "POST", body: { from: NEWSLETTER_FROM, to: [to], reply_to: REPLY_TO, subject: `[Test] ${email.subject}`, html, text } })
}

// Send to everyone in the segment now. Returns the broadcast id.
export async function sendToList(email: { name: string; subject: string; preview?: string | null; html: string; text: string }) {
  if (!configured()) throw new Error("RESEND_API_KEY is not set here, so nothing can be sent.")
  const { id } = await resend<{ id: string }>("/broadcasts", {
    method: "POST",
    body: {
      segment_id: await newsletterSegment(),
      from: NEWSLETTER_FROM,
      reply_to: REPLY_TO,
      subject: email.subject,
      preview_text: email.preview || undefined,
      name: email.name,
      html: email.html,
      text: email.text,
      send: true,
    },
  })
  return id
}
