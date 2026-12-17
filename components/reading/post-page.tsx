import type { Metadata } from "next"
import Link from "next/link"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { EmailSignup } from "@/components/site/email-signup"
import { ReadingArticle } from "./article"
import { excerpt, neighbours, postHref, type PublicPost } from "@/lib/journal"
import { SITE_URL } from "@/lib/admin/posts"

export const postTags = (p: Pick<PublicPost, "series" | "labels">) => [...(p.series ? [p.series] : []), ...p.labels]

export function postMetadata(post: PublicPost): Metadata {
  const url = `${SITE_URL}${postHref(post)}`
  const description = post.subtitle || excerpt(post.bodyHtml, 160)
  return {
    title: `${post.title} — Parker Demelia`,
    description,
    alternates: { canonical: url },
    robots: post.status === "unlisted" ? { index: false } : undefined,
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description,
      publishedTime: post.publishedAt?.toISOString(),
      images: post.cover ? [post.cover] : undefined,
    },
  }
}

// One journal entry or shelf story: the reading view, then older/newer of the same kind and the signup.
// Unlisted posts don't point to the rest of the journal
export const postNeighbours = (post: PublicPost) =>
  post.status === "unlisted" ? Promise.resolve({ older: undefined, newer: undefined }) : neighbours(post)

type Neighbours = Awaited<ReturnType<typeof neighbours>>

export function PostPage({ post, back, older, newer }: { post: PublicPost; back: { href: string; label: string } } & Neighbours) {
  return (
    <div className="site min-h-screen bg-white font-sans text-sm leading-[1.55]">
      <Header active={post.kind === "fiction" ? "Shelf" : "Journal"} />

      <main className="mx-auto max-w-[760px] px-4 pb-16 pt-8 sm:px-10">
        <ReadingArticle title={post.title} subtitle={post.subtitle} bodyHtml={post.bodyHtml} date={post.publishedAt} tags={postTags(post)} />

        <nav aria-label="More posts" className="mx-auto mt-14 grid max-w-[680px] gap-3 border-t border-line pt-6 text-[14px] sm:grid-cols-2">
          {older ? (
            <Link href={postHref(older)} className="group">
              <span className="block text-xs text-faint">← Older</span>
              <span className="font-medium text-ink group-hover:text-subtle">{older.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {newer ? (
            <Link href={postHref(newer)} className="group sm:text-right">
              <span className="block text-xs text-faint">Newer →</span>
              <span className="font-medium text-ink group-hover:text-subtle">{newer.title}</span>
            </Link>
          ) : (
            <Link href={back.href} className="text-quiet hover:text-ink sm:text-right">
              {back.label}
            </Link>
          )}
        </nav>

        <div className="mx-auto mt-10 max-w-[680px] rounded-xl border border-line bg-wash p-6">
          <EmailSignup className="max-w-none" />
        </div>
      </main>

      <Footer />
    </div>
  )
}
