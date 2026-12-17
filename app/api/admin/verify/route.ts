import { NextResponse } from "next/server"
import { and, eq, gt, isNull } from "drizzle-orm"
import { db, loginTokens } from "@/lib/db"
import { adminEmail, cookieOptions, createSession, hashToken, SESSION_COOKIE } from "@/lib/admin/session"

// Marks the token used, but only if it is unused and unexpired; true if that happened.
async function useToken(token: string) {
  if (!token) return false
  try {
    const rows = await db()
      .update(loginTokens)
      .set({ usedAt: new Date() })
      .where(and(eq(loginTokens.tokenHash, await hashToken(token)), isNull(loginTokens.usedAt), gt(loginTokens.expiresAt, new Date())))
      .returning({ tokenHash: loginTokens.tokenHash })
    return rows.length > 0
  } catch (err) {
    console.error("Admin verify failed:", err)
    return false
  }
}

// The link from the sign-in email: a good token sets the session, anything else goes back to the form.
export async function GET(request: Request) {
  const url = new URL(request.url)
  if (!(await useToken(url.searchParams.get("token") ?? ""))) return NextResponse.redirect(new URL("/admin/login?expired=1", url))

  const res = NextResponse.redirect(new URL("/admin", url))
  res.cookies.set(SESSION_COOKIE, await createSession(adminEmail()), cookieOptions)
  return res
}
