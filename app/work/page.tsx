import type { Metadata } from "next"
import Link from "next/link"
import { getClients, type Client } from "@/lib/clients"
import { findCaseStudy, getCaseStudies } from "@/lib/work"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { ContactForm } from "@/components/site/contact-form"
import { Placeholder, SectionTitle } from "@/components/site/section-title"
import { eyebrow } from "@/components/site/site-config"

export const metadata: Metadata = {
  title: "Web design — Parker Demelia",
  description: "Websites for small businesses, designed, built and looked after by Parker Demelia.",
}

// The portfolio for prospective clients: the pitch, the work, what I do, the contact form.
// Projects are content/clients/<name>.md (see _README.md there); `order: 1` gets the full-width spot.
// Case studies (content/work/) that belong to one of these link from its card; the rest are listed
// under "Other things I've built", above the contact form (and on /archive).
const SERVICES = [
  { title: "Websites", note: "Design and build, from one-page menus to full booking sites." },
  { title: "Upkeep", note: "Monthly updates, hosting and fixes so you never have to touch it." },
  { title: "Photo + video", note: "Shoots for your site and socials." },
]

const solid = "flex h-11 items-center rounded-lg bg-ink px-5 text-[14px] font-medium text-white hover:bg-ink-soft"
const outline = "flex h-11 items-center rounded-lg border border-line px-5 text-[14px] font-medium text-ink hover:bg-tint"

function Project({ client: c, study, featured }: { client: Client; study?: string; featured: boolean }) {
  const shot = c.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={c.image}
      alt={`${c.name} website`}
      loading={featured ? undefined : "lazy"}
      className="block aspect-[16/10] w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.015] motion-reduce:transform-none"
    />
  ) : (
    <Placeholder label="Site screenshot" className="aspect-[16/10] bg-wash" />
  )
  const frame = "group block overflow-hidden rounded-2xl border border-line bg-wash"

  return (
    <article className={featured ? "sm:col-span-2" : ""}>
      {c.url ? (
        // the name below is the link people read; this one is the same link on the picture
        <a href={c.url} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true" className={frame}>
          {shot}
        </a>
      ) : (
        <div className={frame}>{shot}</div>
      )}
      <div className={`mt-4 flex flex-col gap-1.5 ${featured ? "sm:flex-row sm:justify-between sm:gap-10" : ""}`}>
        <div className="flex-none">
          <h3 className={`m-0 font-semibold tracking-[-0.01em] text-ink ${featured ? "text-2xl" : "text-lg"}`}>{c.name}</h3>
          <p className="m-0 mt-0.5 text-[13px] text-quiet">{[c.kind, c.location].filter(Boolean).join(" · ")}</p>
        </div>
        <div className={featured ? "max-w-[520px]" : ""}>
          {c.summary && <p className="m-0 text-[15px] leading-relaxed text-subtle">{c.summary}</p>}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-[14px] font-medium">
            {c.url && (
              <a href={c.url} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${c.name}`} className="text-ink hover:text-subtle">
                Visit site ↗
              </a>
            )}
            {study && (
              <Link href={study} className="text-ink hover:text-subtle">
                Read how it got built →
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

export default function WorkPage() {
  const clients = getClients()
  const studies = getCaseStudies()
  const linked = new Set(clients.map((c) => findCaseStudy({ name: c.name, link: c.url }, studies)?.slug))
  const builds = studies.filter((s) => !linked.has(s.slug))

  return (
    <div className="site min-h-screen font-sans text-sm leading-[1.55]">
      <Header active="Work" />

      <main className="mx-auto max-w-[1120px] px-4 pb-20 sm:px-10">
        <section className="pb-14 pt-12 sm:pb-20 sm:pt-20">
          <p className={`m-0 text-[11px] text-quiet ${eyebrow}`}>Web design</p>
          <h1 className="mt-4 max-w-[820px] text-balance text-[clamp(38px,6.5vw,68px)] font-semibold leading-[1.04] tracking-[-0.035em] text-ink">
            Websites for small businesses.
          </h1>
          <p className="mt-5 max-w-[560px] text-[18px] leading-relaxed text-subtle">
            From simple landing pages to on-screen menus to a backend CMS, I handle it.
          </p>
          <div className="mt-8 flex flex-wrap gap-2.5">
            <a href="#hire" className={solid}>
              Start a project
            </a>
            <a href="#projects" className={outline}>
              See the work
            </a>
          </div>
        </section>

        <section id="projects" aria-label="Projects" className="grid scroll-mt-6 grid-cols-1 gap-x-6 gap-y-14 sm:grid-cols-2">
          <h2 className="sr-only">Projects</h2>
          {clients.map((c, i) => {
            const study = findCaseStudy({ name: c.name, link: c.url }, studies)
            return <Project key={c.slug} client={c} featured={i === 0} study={study && `/work/${encodeURIComponent(study.slug)}`} />
          })}
        </section>

        <section aria-labelledby="services" className="mt-20 border-t border-line pt-10">
          <SectionTitle id="services">What I do</SectionTitle>
          <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-3">
            {SERVICES.map((s) => (
              <div key={s.title}>
                <h3 className="m-0 text-lg font-semibold tracking-[-0.01em]">{s.title}</h3>
                <p className="mt-1.5 max-w-[320px] text-[15px] leading-relaxed text-subtle">{s.note}</p>
              </div>
            ))}
          </div>
        </section>

        {builds.length > 0 && (
          <section aria-labelledby="builds" className="mt-20 border-t border-line pt-10">
            <SectionTitle id="builds">Other things I&apos;ve built</SectionTitle>
            <ul className="mt-4 max-w-[720px] list-none p-0">
              {builds.map((s) => (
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

        <section id="hire" aria-labelledby="hire-title" className="mt-20 flex scroll-mt-6 flex-wrap gap-10 border-t border-line pt-10">
          <div className="flex-[1_1_280px]">
            <h2 id="hire-title" className="m-0 text-[30px] font-semibold leading-tight tracking-[-0.02em]">
              Tell me what you&apos;re building.
            </h2>
            <p className="mt-3 text-[15px] text-subtle">I&apos;ll get back to you within a couple of days.</p>
          </div>
          <ContactForm />
        </section>
      </main>

      <Footer />
    </div>
  )
}
