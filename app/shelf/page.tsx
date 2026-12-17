import Link from "next/link"
import type { Metadata } from "next"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { EmailSignup } from "@/components/site/email-signup"
import { SectionTitle } from "@/components/site/section-title"
import { spectral } from "@/components/reading/article"
import { excerpt, listPosts, postHref, readingYear, type PublicPost } from "@/lib/journal"
import { SITE_URL } from "@/lib/admin/posts"

export const metadata: Metadata = {
  title: "Shelf — Parker Demelia",
  description: "Short fiction by Parker Demelia.",
  alternates: { canonical: `${SITE_URL}/shelf` },
}

export const revalidate = 3600

// Spine colours for stories without one set in /admin: deep cloth-binding tones, picked by the slug
const CLOTH = ["#1f2a44", "#5b1f24", "#23402f", "#3d2a1e", "#2c2c34", "#5a4a1a", "#2d3e4f", "#4a2c40"]
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

// Light text on dark spines, dark text on light ones
const isLight = (hex: string) => {
  const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16)
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 160
}

function Spine({ post }: { post: PublicPost }) {
  const h = hash(post.slug)
  const color = post.spine?.color || CLOTH[h % CLOTH.length]
  const height = post.spine?.height ?? 78 + (h % 5) * 5 // % of the shelf's height
  const width = 44 + Math.min(28, Math.round(post.bodyHtml.length / 900)) // longer stories, thicker books
  const ink = isLight(color) ? "#1a1a1a" : "#f5efe3"

  return (
    <Link
      href={postHref(post)}
      title={post.title}
      style={{ background: color, color: ink, height: `${height}%`, width }}
      className="group relative flex shrink-0 flex-col items-center justify-between rounded-[3px] py-4 shadow-[inset_-3px_0_6px_rgba(0,0,0,0.25),inset_2px_0_3px_rgba(255,255,255,0.12)] transition-transform duration-200 hover:-translate-y-3 focus-visible:-translate-y-3"
    >
      <span aria-hidden className="h-px w-3/5 opacity-50" style={{ background: ink }} />
      <span
        className={`${spectral.className} line-clamp-1 max-h-[80%] overflow-hidden text-[15px] font-medium tracking-wide [writing-mode:vertical-rl]`}
      >
        {post.title}
      </span>
      <span aria-hidden className="text-[9px] font-semibold tracking-[0.2em] opacity-70">
        PD
      </span>
    </Link>
  )
}

// Short fiction as books on a shelf; open one to read it in the journal's reading view.
export default async function ShelfPage() {
  const books = await listPosts(["fiction"])

  return (
    <div className="site min-h-screen bg-white font-sans text-sm leading-[1.55]">
      <Header active="Shelf" />

      <main className="mx-auto max-w-[760px] px-4 pb-16 pt-10 sm:px-10">
        <SectionTitle as="h1">Shelf</SectionTitle>
        <p className="mt-2 text-[15px] text-quiet">Short fiction. Pull one off the shelf.</p>

        {books.length === 0 ? (
          <p className="mt-12 text-[15px] text-quiet">Nothing on the shelf yet.</p>
        ) : (
          <>
            <div className="mt-10">
              <div className="flex h-64 items-end gap-1.5 overflow-x-auto px-4 pt-4">
                {books.map((b) => (
                  <Spine key={b.id} post={b} />
                ))}
              </div>
              {/* the shelf board */}
              <div className="h-3 rounded-sm bg-gradient-to-b from-[#b98a55] to-[#8a6237] shadow-[0_6px_10px_-4px_rgba(0,0,0,0.35)]" />
            </div>

            <ul className="mt-12 list-none space-y-6 p-0">
              {books.map((b) => (
                <li key={b.id}>
                  <Link href={postHref(b)} className="group block">
                    <span className="text-[17px] font-semibold text-ink group-hover:text-subtle">{b.title}</span>
                    <span className="ml-2 text-xs text-faint">{readingYear(b.publishedAt)}</span>
                    <p className={`${spectral.className} mt-1 text-[15px] leading-relaxed text-subtle`}>{b.subtitle || excerpt(b.bodyHtml, 200)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="mt-14 rounded-xl border border-line bg-wash p-6">
          <EmailSignup className="max-w-none" />
        </div>
      </main>

      <Footer />
    </div>
  )
}
