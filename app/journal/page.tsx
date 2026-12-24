import type { Metadata } from "next"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { EmailSignup } from "@/components/site/email-signup"
import { PageHeader } from "@/components/site/page-header"
import { SectionNav } from "@/components/site/section-nav"
import { ReadingArticle } from "@/components/reading/article"
import { MarkdownBody } from "@/components/reading/markdown-body"
import { listPosts, postHref } from "@/lib/journal"
import { getWritingDump } from "@/lib/currently"
import { SITE_URL } from "@/lib/admin/posts"

export const metadata: Metadata = {
  title: "Journal — Parker Demelia",
  description: "Everything Parker Demelia has written, newest first.",
  alternates: { canonical: `${SITE_URL}/journal`, types: { "application/rss+xml": `${SITE_URL}/feed.xml` } },
}

export const revalidate = 3600

const entry = "scroll-mt-20 min-[761px]:scroll-mt-10"

// All the writing as one long scroll, newest first, with the titles beside it: the one being read is
// highlighted. Every post is on the page (together they're only text, ~50 KB). The writing exercise
// (content/writing-dump.md) is undated and comes first, once there's something in it.
export default async function JournalPage() {
  const posts = await listPosts(["journal", "fiction"])
  const dump = getWritingDump()
  const sections = [
    ...(dump.body ? [{ id: "writing-dump", label: dump.title }] : []),
    ...posts.map((p) => ({ id: p.slug, label: p.title || "Untitled" })),
  ]

  return (
    <div className="site min-h-screen bg-white font-sans text-sm leading-[1.55]">
      <Header active="Journal" />

      <div className="mx-auto max-w-[1120px] px-4 pb-4 pt-6 sm:px-10">
        <PageHeader label="Journal" title="Notes from the road" />
      </div>

      <div className="mx-auto flex max-w-[1120px] flex-wrap gap-x-12 px-4 sm:px-10">
        <SectionNav sections={sections} />

        <main className="min-w-0 flex-[999_1_600px] pb-16 pt-10 min-[761px]:basis-0">
          <div className="space-y-24">
            {dump.body && (
              <section id="writing-dump" className={entry}>
                <article className="reading mx-auto w-full max-w-[680px]">
                  <h2 className="reading-title">{dump.title}</h2>
                  {dump.subtitle && <p className="reading-subtitle">{dump.subtitle}</p>}
                  <MarkdownBody>{dump.body}</MarkdownBody>
                </article>
              </section>
            )}
            {posts.map((p) => (
              <section key={p.id} id={p.slug} className={entry}>
                <ReadingArticle heading="h2" href={postHref(p)} title={p.title} subtitle={p.subtitle} bodyHtml={p.bodyHtml} date={p.publishedAt} />
              </section>
            ))}
          </div>

          <div className="mx-auto mt-20 max-w-[680px] rounded-xl border border-line bg-wash p-6">
            <EmailSignup className="max-w-none" />
          </div>
        </main>
      </div>

      <Footer />
    </div>
  )
}
