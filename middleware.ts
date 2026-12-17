import { NextResponse, type NextRequest } from "next/server"
import { SESSION_COOKIE, verifySession } from "@/lib/admin/session"

// Everything under /admin and /api/admin needs Parker's session, except the sign-in steps themselves.
const OPEN = new Set(["/admin/login", "/api/admin/login", "/api/admin/verify"])

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  if (OPEN.has(pathname)) return NextResponse.next()
  if (await verifySession(req.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next()
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Not signed in" }, { status: 401 })
  const url = new URL("/admin/login", req.url)
  return NextResponse.redirect(url)
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] }
