import Link from "next/link"
import type { Metadata } from "next"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { EmailSignup } from "@/components/site/email-signup"
import { SectionTitle } from "@/components/site/section-title"
import { ReadingArticle } from "@/components/reading/article"
import { postTags } from "@/components/reading/post-page"
import { countPosts, listPosts, postHref } from "@/lib/journal"
import { Shelf } from "@/components/reading/shelf"
import { SITE_URL } from "@/lib/admin/posts"

export const metadata: Metadata = {
  title: "Journal — Parker Demelia",
  description: "Short fiction and journal entries, essays and poems by Parker Demelia, newest first.",
  alternates: { canonical: `${SITE_URL}/journal`, types: { "application/rss+xml": `${SITE_URL}/feed.xml` } },
}

export const revalidate = 3600

const PER_PAGE = 6

const pageHref = (n: number) => (n > 1 ? `/journal?page=${n}` : "/journal")

// Writing in one place: the shelf of short fiction on top (first page only), then the journal as one
// continuous stream of whole entries, newest first, a few per page.
export default async function JournalPage({ searchParams }: { searchParams: { page?: string } }) {
  const page = Math.max(1, Number(searchParams.page) || 1)
  const [entries, total, books] = await Promise.all([
    listPosts(["journal"], { limit: PER_PAGE, offset: (page - 1) * PER_PAGE }),
    countPosts("journal", {}),
    page === 1 ? listPosts(["fiction"]) : Promise.resolve([]),
  ])
  const pages = Math.max(1, Math.ceil(total / PER_PAGE))

  return (
    <div className="site min-h-screen bg-white font-sans text-sm leading-[1.55]">
      <Header active="Journal" />

      <main className="mx-auto max-w-[760px] px-4 pb-16 pt-10 sm:px-10">
        <SectionTitle as="h1">Journal</SectionTitle>
        <p className="mt-2 text-[15px] text-quiet">Short fiction on the shelf, then notes from the road and from home, essays and the odd poem, newest first.</p>

        {books.length > 0 && (
          <section id="shelf" aria-labelledby="shelf-title" className="mt-10 scroll-mt-6">
            <h2 id="shelf-title" className="m-0 text-[11px] font-semibold uppercase tracking-[0.3em] text-faint">
              The shelf · short fiction
            </h2>
            <div className="mt-3">
              <Shelf books={books} height="h-56" />
            </div>
          </section>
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
              <Link href={pageHref(page - 1)} className="text-quiet hover:text-ink">
                ← Newer
              </Link>
            ) : (
              <span />
            )}
            <span className="text-xs text-faint">
              Page {page} of {pages}
            </span>
            {page < pages ? (
              <Link href={pageHref(page + 1)} className="text-quiet hover:text-ink">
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
