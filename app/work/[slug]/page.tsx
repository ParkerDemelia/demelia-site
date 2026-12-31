import { existsSync } from "fs"
import { join } from "path"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import type { Metadata } from "next"
import { getCaseStudies, getCaseStudy, getCaseStudySlugs } from "@/lib/work"
import { resolveMedia, rewriteEmbeds } from "@/lib/vault"
import { monthLabel } from "@/lib/posts"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { Prose } from "@/components/site/prose"
import { SectionTitle } from "@/components/site/section-title"
import { eyebrow } from "@/components/site/site-config"

// One page per content/work/<slug>.md, written in Obsidian:
//   frontmatter  title · description (or summary) · date · link (the live site) · repo · logo (a file in content/attachments)
//   body         markdown; images are ![[file.webp|caption|400]] from content/attachments
//                a ```agent fenced block becomes a "send this to your agent" prompt with a copy button
// draft: true hides it. They're listed under "Case studies" on /work and as Projects on /archive.
export function generateStaticParams() {
  return getCaseStudySlugs().map((slug) => ({ slug }))
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const study = getCaseStudy(decodeURIComponent(params.slug))
  if (!study) return {}
  return { title: `${study.title} — Parker Demelia`, description: study.summary }
}

const host = (url?: string) => {
  try {
    return url ? new URL(url).hostname.replace(/^www\./, "") : undefined
  } catch {
    return undefined
  }
}

// A cover only shows if the file is really in public/ (the template's placeholder path isn't)
const publicFile = (src?: string) => (src && existsSync(join(process.cwd(), "public", src)) ? src : undefined)

export default function CaseStudyPage({ params }: { params: { slug: string } }) {
  const study = getCaseStudy(decodeURIComponent(params.slug))
  if (!study) notFound()
  if (decodeURIComponent(params.slug) !== study.slug) redirect(`/work/${study.slug}`)

  const body = rewriteEmbeds(study.content.trim())
  const logo = study.logo ? resolveMedia(study.logo) : null
  const cover = publicFile(study.cover)
  const others = getCaseStudies().filter((s) => s.slug !== study.slug)
  const isGithub = host(study.link) === "github.com"
  const links = [
    study.link && { href: study.link, label: isGithub ? "Code on GitHub" : `Visit ${host(study.link)}` },
    study.repo && study.repo !== study.link && { href: study.repo, label: "Code on GitHub" },
  ].filter(Boolean) as { href: string; label: string }[]

  return (
    <div className="site min-h-screen font-sans text-sm leading-[1.55]">
      <Header active="Work" />

      <main className="mx-auto max-w-[720px] px-4 pb-16 pt-6 sm:px-10">
        <Link href="/work" className="text-[13px] text-quiet hover:text-ink">
          ← Work
        </Link>

        <div className="mt-8 flex items-start justify-between gap-6">
          <div className="min-w-0">
            <p className={`m-0 text-[11px] text-quiet ${eyebrow}`}>
              Case study{study.date && ` · ${monthLabel(study.date)}`}
            </p>
            <h1 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.02em] text-ink first-letter:uppercase">{study.title}</h1>
            {study.summary && <p className="mt-2 text-[17px] text-quiet first-letter:uppercase">{study.summary}</p>}
          </div>
          {logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" width={64} height={64} className="size-16 flex-none rotate-6" />
          )}
        </div>

        {links.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {links.map((l, i) => (
              <a
                key={l.href}
                href={l.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex h-9 items-center rounded-lg px-3.5 text-[13px] font-medium ${
                  i === 0 ? "bg-ink text-white hover:bg-ink-soft" : "border border-line text-ink hover:bg-tint"
                }`}
              >
                {l.label} ↗
              </a>
            ))}
          </div>
        )}

        {cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" className="mt-8 block w-full rounded-xl border border-line" />
        )}

        {body && (
          <article className="mt-10 border-t border-line pt-8">
            <Prose>{body}</Prose>
          </article>
        )}

        {others.length > 0 && (
          <section aria-labelledby="more" className="mt-16 border-t border-line pt-8">
            <SectionTitle id="more">More case studies</SectionTitle>
            <ul className="mt-4 list-none p-0">
              {others.map((s) => (
                <li key={s.slug}>
                  <Link href={`/work/${encodeURIComponent(s.slug)}`} className="group flex justify-between gap-4 border-b border-hairline py-3">
                    <span className="text-[15px] font-medium text-ink first-letter:uppercase group-hover:text-subtle">{s.title}</span>
                    {s.summary && <span className="truncate text-quiet first-letter:uppercase">{s.summary}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <Footer />
    </div>
  )
}
