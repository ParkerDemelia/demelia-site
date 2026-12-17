import Link from "next/link"
import type { Metadata } from "next"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { EmailSignup } from "@/components/site/email-signup"
import { SectionTitle } from "@/components/site/section-title"
import { ReadingArticle } from "@/components/reading/article"
import { postTags } from "@/components/reading/post-page"
import { countPosts, journalTopics, listPosts, postHref } from "@/lib/journal"
import { SITE_URL } from "@/lib/admin/posts"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Journal — Parker Demelia",
  description: "Journal entries, essays and poems by Parker Demelia, newest first.",
  alternates: { canonical: `${SITE_URL}/journal`, types: { "application/rss+xml": `${SITE_URL}/feed.xml` } },
}

export const revalidate = 3600

const PER_PAGE = 6

type Search = { label?: string; series?: string; page?: string }

const qs = (s: Search) => {
  const p = new URLSearchParams(Object.entries(s).filter(([, v]) => v) as [string, string][]).toString()
  return p ? `/journal?${p}` : "/journal"
}

// Plural for the filter chips: "essay" → "Essays"
const chip = (label: string) => label.charAt(0).toUpperCase() + label.slice(1) + (label.endsWith("s") ? "" : "s")

// The journal as one continuous stream: whole entries, newest first, a few per page.
export default async function JournalPage({ searchParams }: { searchParams: Search }) {
  const filter = { label: searchParams.label, series: searchParams.series }
  const page = Math.max(1, Number(searchParams.page) || 1)
  const [entries, total, topics] = await Promise.all([
    listPosts(["journal"], { ...filter, limit: PER_PAGE, offset: (page - 1) * PER_PAGE }),
    countPosts("journal", filter),
    journalTopics(),
  ])
  const pages = Math.max(1, Math.ceil(total / PER_PAGE))
  const chips = [
    { label: "All", href: "/journal", on: !filter.label && !filter.series },
    ...topics.labels.map(([l]) => ({ label: chip(l), href: qs({ label: l }), on: filter.label === l })),
    ...topics.series.map(([s]) => ({ label: s, href: qs({ series: s }), on: filter.series === s })),
  ]

  return (
    <div className="site min-h-screen bg-white font-sans text-sm leading-[1.55]">
      <Header active="Journal" />

      <main className="mx-auto max-w-[760px] px-4 pb-16 pt-10 sm:px-10">
        <SectionTitle as="h1">Journal</SectionTitle>
        <p className="mt-2 text-[15px] text-quiet">Notes from the road and from home, essays and the odd poem, newest first.</p>

        {chips.length > 1 && (
          <nav aria-label="Filter" className="mt-5 flex flex-wrap gap-2">
            {chips.map((c) => (
              <Link
                key={c.href}
                href={c.href}
                aria-current={c.on ? "page" : undefined}
                className={cn(
                  "rounded-full border px-3 py-1 text-[13px]",
                  c.on ? "border-ink bg-ink text-white" : "border-line text-subtle hover:border-rule hover:text-ink",
                )}
              >
                {c.label}
              </Link>
            ))}
          </nav>
        )}

        {entries.length === 0 ? (
          <p className="mt-12 text-[15px] text-quiet">Nothing here yet.</p>
        ) : (
          <div className="mt-12 space-y-20">
            {entries.map((p) => (
              <ReadingArticle
                key={p.id}
                heading="h2"
                href={postHref(p)}
                title={p.title}
                subtitle={p.subtitle}
                bodyHtml={p.bodyHtml}
                date={p.publishedAt}
                tags={postTags(p)}
              />
            ))}
          </div>
        )}

        {pages > 1 && (
          <nav aria-label="Pages" className="mx-auto mt-16 flex max-w-[680px] items-center justify-between border-t border-line pt-6 text-[14px]">
            {page > 1 ? (
              <Link href={qs({ ...filter, page: page - 1 > 1 ? String(page - 1) : undefined })} className="text-quiet hover:text-ink">
                ← Newer
              </Link>
            ) : (
              <span />
            )}
            <span className="text-xs text-faint">
              Page {page} of {pages}
            </span>
            {page < pages ? (
              <Link href={qs({ ...filter, page: String(page + 1) })} className="text-quiet hover:text-ink">
                Older →
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}

        <div className="mx-auto mt-10 max-w-[680px] rounded-xl border border-line bg-wash p-6">
          <EmailSignup className="max-w-none" />
        </div>
      </main>

      <Footer />
    </div>
  )
}
