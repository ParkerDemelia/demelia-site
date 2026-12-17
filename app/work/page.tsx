import Link from "next/link"
import { getClients } from "@/lib/clients"
import { findCaseStudy, getCaseStudies } from "@/lib/work"
import { monthLabel } from "@/lib/posts"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { PdMark } from "@/components/site/pd-mark"
import { ContactForm } from "@/components/site/contact-form"
import { Placeholder, SectionTitle } from "@/components/site/section-title"

export const metadata = { title: "Work — Parker Demelia" }

// Client projects: content/clients/<name>.md (see content/clients/_README.md).
// Case studies still live at /work/<slug> from content/work/.
const SERVICES = [
  { title: "Websites", note: "Design and build, from one-page menus to full booking sites." },
  { title: "Upkeep", note: "Monthly updates, hosting and fixes so you never have to touch it." },
  { title: "Photo + video", note: "Shoots for your site and socials." },
]

export default function WorkPage() {
  const clients = getClients()
  const studies = getCaseStudies()

  return (
    <div className="site min-h-screen font-sans text-sm leading-[1.55]">
      <Header active="Work" />

      <main className="relative mx-auto max-w-[1120px] px-4 pb-20 pt-10 sm:px-10">
        <div aria-hidden="true" className="pointer-events-none absolute right-10 top-6 hidden sm:block">
          <PdMark width={200} opacity={0.06} />
        </div>

        <div className="relative">
          <SectionTitle as="h1">Work</SectionTitle>
          <p className="mt-2 max-w-[520px] text-[15px] text-quiet">
            Websites, photo and video for small businesses. Built for owners who want something that looks good and is easy to keep up to date.
          </p>
        </div>

        <section aria-label="Clients" className="relative mt-10 flex flex-col gap-4">
          {clients.map((c) => (
            <article key={c.slug} className="flex flex-wrap gap-6 rounded-xl border border-line bg-white p-4">
              {c.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={c.image}
                  alt={`${c.name} website`}
                  loading="lazy"
                  className="aspect-[16/10] min-w-0 flex-[1_1_360px] rounded-lg bg-wash object-cover object-top"
                />
              ) : (
                <Placeholder label="Site screenshot" className="aspect-[16/10] min-w-0 flex-[1_1_360px] rounded-lg bg-wash" />
              )}
              <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-2.5 py-2 pr-2">
                {c.location && <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.25em] text-quiet">{c.location}</p>}
                <h2 className="m-0 text-xl font-semibold tracking-[-0.01em]">{c.name}</h2>
                {c.summary && <p className="m-0 text-subtle">{c.summary}</p>}
                {c.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {c.tags.map((t) => (
                      <span key={t} className="rounded-md bg-tint px-2 py-0.5">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                {(() => {
                  const study = findCaseStudy({ name: c.name, link: c.url }, studies)
                  if (!c.url && !study) return null
                  return (
                    <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-[13px]">
                      {study && (
                        <Link
                          href={`/work/${encodeURIComponent(study.slug)}`}
                          className="flex h-8 items-center rounded-lg bg-ink px-3 font-medium text-white hover:bg-ink-soft"
                        >
                          Read case study
                        </Link>
                      )}
                      {c.url && (
                        <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-quiet hover:text-ink">
                          Visit site →
                        </a>
                      )}
                    </div>
                  )
                })()}
              </div>
            </article>
          ))}
        </section>

        <section aria-labelledby="services" className="mt-16 border-t border-line pt-10">
          <SectionTitle id="services">What I do</SectionTitle>
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {SERVICES.map((s) => (
              <div key={s.title} className="rounded-xl border border-line p-5">
                <h3 className="m-0 text-[15px] font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-[13px] text-quiet">{s.note}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="hire" aria-labelledby="hire-title" className="mt-16 flex scroll-mt-6 flex-wrap gap-10 border-t border-line pt-10">
          <div className="flex-[1_1_240px]">
            <SectionTitle id="hire-title">Hire me</SectionTitle>
            <p className="mt-2 text-quiet">Tell me what you&apos;re building. I&apos;ll get back to you within a couple of days.</p>
          </div>
          <ContactForm />
        </section>
        {studies.length > 0 && (
          <section aria-labelledby="case-studies" className="mt-16 border-t border-line pt-10">
            <SectionTitle id="case-studies">Case studies</SectionTitle>
            <p className="mt-2 text-quiet">How some of it got built, start to finish.</p>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {studies.map((s) => (
                <Link
                  key={s.slug}
                  href={`/work/${encodeURIComponent(s.slug)}`}
                  className="group flex flex-col gap-1.5 rounded-xl border border-line p-5 hover:border-rule"
                >
                  {s.date && <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-faint">{monthLabel(s.date)}</span>}
                  <h3 className="m-0 text-[15px] font-semibold first-letter:uppercase">{s.title}</h3>
                  {s.summary && <p className="m-0 text-[13px] text-quiet first-letter:uppercase">{s.summary}</p>}
                  <span className="mt-auto pt-2 text-[13px] font-medium text-ink group-hover:text-subtle">Read →</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  )
}
