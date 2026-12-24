import type { Metadata } from "next"
import Link from "next/link"
import { getWritingDump } from "@/lib/currently"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { MarkdownBody } from "@/components/reading/markdown-body"

export function generateMetadata(): Metadata {
  const { title, subtitle, body } = getWritingDump()
  // kept out of search results until there's something to read
  return { title: `${title} — Parker Demelia`, description: subtitle || undefined, robots: body ? undefined : { index: false } }
}

// A running brain dump: content/writing-dump.md, in the journal's reading look. Not a post, so it isn't in the
// feed or the archive. The home page's "Currently" links here, and it opens /journal once it has text.
export default function WritingDumpPage() {
  const { title, subtitle, body } = getWritingDump()

  return (
    <div className="site min-h-screen bg-white font-sans text-sm leading-[1.55]">
      <Header active="Journal" />

      <main className="mx-auto max-w-[760px] px-4 pb-24 pt-6 sm:px-10">
        <Link href="/journal" className="text-[13px] text-quiet hover:text-ink">
          ← Journal
        </Link>
        <article className="reading mx-auto mt-8 w-full max-w-[680px]">
          <h1 className="reading-title">{title}</h1>
          {subtitle && <p className="reading-subtitle">{subtitle}</p>}
          <MarkdownBody>{body || "Nothing here yet. Check back soon."}</MarkdownBody>
        </article>
      </main>

      <Footer />
    </div>
  )
}
