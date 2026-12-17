import Link from "next/link"
import { desc, sql } from "drizzle-orm"
import { db, emails, posts } from "@/lib/db"
import { configured, listSubscribers, NEWSLETTER_FROM } from "@/lib/newsletter"
import { NewEmail, ImportSubscribers } from "./actions"

export const dynamic = "force-dynamic"

const fmt = (d: Date | null) =>
  d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/Los_Angeles" }) : ""

// The list, the drafts and what's been sent. Emails are written and sent by hand; publishing never sends.
export default async function EmailsPage() {
  const [rows, recent, subscribers] = await Promise.all([
    db().select().from(emails).orderBy(sql`${emails.sentAt} desc nulls first`, desc(emails.updatedAt)),
    db()
      .select({ id: posts.id, title: posts.title, kind: posts.kind })
      .from(posts)
      .where(sql`${posts.status} in ('published','scheduled','unlisted')`)
      .orderBy(desc(posts.publishedAt))
      .limit(30),
    listSubscribers().catch(() => null),
  ])
  const active = subscribers?.filter((s) => !s.unsubscribed) ?? []

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-lg font-medium">Email</h1>
            <p className="mt-1 max-w-xl text-sm text-neutral-500">
              Write an email, send yourself a test, then send it to the list through Resend. From {NEWSLETTER_FROM.replace(/</g, "‹").replace(/>/g, "›")}.
            </p>
          </div>
          <NewEmail posts={recent} />
        </div>

        {rows.length === 0 ? (
          <p className="text-sm text-neutral-500">No emails yet.</p>
        ) : (
          <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
            {rows.map((e) => (
              <li key={e.id}>
                <Link href={`/admin/emails/${e.id}`} className="flex items-center gap-4 py-2.5 hover:bg-neutral-50">
                  <span className="w-28 shrink-0 text-sm text-neutral-500">{e.sentAt ? fmt(e.sentAt) : "Draft"}</span>
                  <span className="min-w-0 flex-1 truncate font-medium">{e.subject || "Untitled"}</span>
                  <span className="text-xs text-neutral-500">
                    {e.sentAt ? `Sent${e.recipients != null ? ` to ${e.recipients}` : ""}` : `Edited ${fmt(e.updatedAt)}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="font-medium">Subscribers</h2>
          <p className="mt-1 text-sm text-neutral-500">
            {!configured()
              ? "Resend isn't set up here (no RESEND_API_KEY), so the list can't be read. It works on the live site."
              : subscribers === null
                ? "Couldn't reach Resend just now."
                : `${active.length} subscribed${subscribers.length > active.length ? `, ${subscribers.length - active.length} unsubscribed` : ""}. People sign up with the form on the site; they're kept in the Resend “Newsletter” segment.`}
          </p>
        </div>
        {active.length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer text-neutral-600">Show the list</summary>
            <ul className="mt-2 columns-1 gap-6 text-neutral-700 sm:columns-2">
              {active.map((s) => (
                <li key={s.id} className="truncate py-0.5">
                  {s.email} <span className="text-xs text-neutral-400">{fmt(new Date(s.created_at))}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
        <ImportSubscribers />
      </section>
    </div>
  )
}
