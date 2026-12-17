// The /admin session: a cookie holding "<payload>.<HMAC>", signed with ADMIN_SECRET.
// Web Crypto only, so middleware (edge runtime) can check it too.

export const SESSION_COOKIE = "pd_admin"
export const SESSION_DAYS = 30

export const adminEmail = () => (process.env.ADMIN_EMAIL ?? "parker.demelia@gmail.com").trim().toLowerCase()

const enc = new TextEncoder()

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")

const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))

async function key() {
  const secret = process.env.ADMIN_SECRET
  if (!secret || secret.length < 32) throw new Error("ADMIN_SECRET must be set (32+ characters)")
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"])
}

export async function createSession(email: string) {
  const payload = b64url(enc.encode(JSON.stringify({ email, exp: Date.now() + SESSION_DAYS * 864e5 })))
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await key(), enc.encode(payload)))
  return `${payload}.${b64url(sig)}`
}

// true only for an unexpired cookie signed by us for the current ADMIN_EMAIL
export async function verifySession(value: string | undefined) {
  if (!value) return false
  const [payload, sig] = value.split(".")
  if (!payload || !sig) return false
  try {
    const ok = await crypto.subtle.verify("HMAC", await key(), fromB64url(sig), enc.encode(payload))
    if (!ok) return false
    const { email, exp } = JSON.parse(new TextDecoder().decode(fromB64url(payload)))
    return email === adminEmail() && typeof exp === "number" && exp > Date.now()
  } catch {
    return false
  }
}

// one-time sign-in link tokens: random, and only their hash goes in the database
export function newToken() {
  return b64url(crypto.getRandomValues(new Uint8Array(32)))
}

export async function hashToken(token: string) {
  return b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(token))))
}

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_DAYS * 86400,
}
