import type React from "react"
import Link from "next/link"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { SESSION_COOKIE, verifySession } from "@/lib/admin/session"

// Middleware already guards /admin; this checks again so a page can never render without a session.
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  if (!(await verifySession(cookies().get(SESSION_COOKIE)?.value))) redirect("/admin/login")

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <header className="flex items-center justify-between border-b border-neutral-200 pb-4">
        <nav className="flex items-center gap-6">
          <Link href="/admin" className="text-xs font-semibold uppercase tracking-[0.3em]">
            Admin
          </Link>
          <Link href="/admin/posts" className="text-sm text-neutral-500 hover:text-neutral-950">
            Posts
          </Link>
          <Link href="/admin/episodes" className="text-sm text-neutral-500 hover:text-neutral-950">
            Episodes
          </Link>
          <Link href="/admin/emails" className="text-sm text-neutral-500 hover:text-neutral-950">
            Email
          </Link>
          <Link href="/admin/pages" className="text-sm text-neutral-500 hover:text-neutral-950">
            Pages
          </Link>
          <Link href="/admin/import" className="text-sm text-neutral-500 hover:text-neutral-950">
            Import
          </Link>
        </nav>
        <div className="flex items-center gap-4 text-sm text-neutral-500">
          <Link href="/" className="hover:text-neutral-950">
            View site
          </Link>
          <form action="/api/admin/logout" method="post">
            <button className="hover:text-neutral-950">Sign out</button>
          </form>
        </div>
      </header>
      <main className="py-8">{children}</main>
    </div>
  )
}
