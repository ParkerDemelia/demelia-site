import Link from "next/link"
import { count, isNotNull } from "drizzle-orm"
import { Card } from "@/components/audio/ui"
import { db, emails, episodes, posts } from "@/lib/db"

export const dynamic = "force-dynamic"

// The admin home. Each section fills in as its phase lands (docs/admin-plan.md).
const SECTIONS: { name: string; note: string; phase?: number; href?: string }[] = [
  { name: "Posts", note: "Journal and shelf: write, edit, publish.", href: "/admin/posts" },
  { name: "Email", note: "Write to the list and send through Resend.", href: "/admin/emails" },
  { name: "Episodes", note: "Upload episodes; show notes, takeaways, transcripts.", href: "/admin/episodes" },
  { name: "Pages", note: "Edit page copy (the markdown in content/).", href: "/admin/pages" },
]

async function counts() {
  try {
    const [[p], [e], [m]] = await Promise.all([
      db().select({ n: count() }).from(posts),
      db().select({ n: count() }).from(episodes),
      db().select({ n: count() }).from(emails).where(isNotNull(emails.sentAt)),
    ])
    return { posts: p.n, episodes: e.n, emails: m.n }
  } catch (err) {
    console.error("Admin counts failed:", err)
    return null
  }
}

export default async function AdminHome() {
  const c = await counts()
  return (
    <div className="space-y-8">
      <p className="text-sm text-neutral-500">
        Database:{" "}
        {c ? (
          <span className="text-neutral-950">
            connected · {c.posts} posts · {c.episodes} episodes · {c.emails} emails sent
          </span>
        ) : (
          <span className="text-red-600">not reachable (check DATABASE_URL and run pnpm db:migrate)</span>
        )}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {SECTIONS.map((s) => {
          const card = (
            <Card className={s.href ? "p-5 transition-colors hover:border-neutral-400" : "p-5 opacity-60"}>
              <div className="flex items-baseline justify-between">
                <h2 className="font-medium">{s.name}</h2>
                {s.phase && <span className="text-xs text-neutral-400">phase {s.phase}</span>}
              </div>
              <p className="mt-1 text-sm text-neutral-500">{s.note}</p>
            </Card>
          )
          return s.href ? (
            <Link key={s.name} href={s.href}>
              {card}
            </Link>
          ) : (
            <div key={s.name}>{card}</div>
          )
        })}
      </div>
    </div>
  )
}
