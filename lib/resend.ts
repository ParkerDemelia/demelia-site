// Resend helpers for the /work contact form. The email list is lib/newsletter.ts; the /audio signup has its own route.
const API = "https://api.resend.com"

export const validEmail = (v: unknown): v is string =>
  typeof v === "string" && v.length <= 320 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

const headers = () => ({ Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" })

export async function sendEmail(body: { from: string; to: string[]; reply_to?: string; subject: string; text: string }) {
  const res = await fetch(`${API}/emails`, { method: "POST", headers: headers(), body: JSON.stringify(body) })
  return res.ok
}
