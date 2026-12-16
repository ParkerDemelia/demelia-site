import Link from "next/link"
import ReactMarkdown from "react-markdown"
import { Play } from "lucide-react"
import { getAbout } from "@/lib/about"
import { getBackpacking } from "@/lib/backpacking"
import { getClients } from "@/lib/clients"
import { getEpisodes } from "@/lib/audio"
import { getBuild } from "@/lib/build"
import { getJourne } from "@/lib/journe"
import { getVanSpend } from "@/lib/van-spend"
import { getPosts } from "@/lib/posts"
import { mediaType } from "@/lib/vault"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { PdMark } from "@/components/site/pd-mark"
import { SectionNav } from "@/components/site/section-nav"
import { PodcastPlayer } from "@/components/site/podcast-player"
import { EmailSignup } from "@/components/site/email-signup"
import { Placeholder, SectionTitle } from "@/components/site/section-title"
import { EMAIL, PODCAST_URL, SOCIALS, eyebrow } from "@/components/site/site-config"

// Substack posts, podcast episodes and Notion expenses are fetched — refresh hourly.
export const revalidate = 3600

const SECTIONS = [
  { id: "about", label: "About" },
  { id: "backpacking", label: "Backpacking" },
  { id: "work", label: "Freelance" },
  { id: "podcast", label: "Podcast" },
  { id: "journe", label: "JOURNE" },
  { id: "blog", label: "Writing" },
]

const section = "border-t border-line py-12 scroll-mt-14 min-[761px]:scroll-mt-0"
const sub = "mt-2 text-quiet"
const rowLink = "flex justify-between gap-4 border-b border-hairline py-2.5 hover:text-subtle"
const outlineBtn = "flex h-9 items-center rounded-lg border border-line px-3.5 text-[13px] font-medium text-ink hover:bg-tint"
const solidBtn = "flex h-9 items-center rounded-lg bg-ink px-3.5 text-[13px] font-medium text-white hover:bg-ink-soft"

const usd = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`
const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })

const external = (href: string) => (href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})

export default async function HomePage() {
  const { bio } = getAbout()
  const trip = getBackpacking()
  const clients = getClients().slice(0, 3)
  const journe = getJourne()
  const build = getBuild()
  const [episodes, posts, spend] = await Promise.all([
    getEpisodes().catch(() => []),
    getPosts(),
    getVanSpend(),
  ])

  // Build progress counts every checkbox job in content/build.md (not "Came with it" or "Someday").
  const jobs = build.systems.flatMap((s) => s.jobs)
  const done = jobs.filter((j) => j.done)
  const open = jobs.filter((j) => !j.done)
  const progress = jobs.length ? Math.round((done.length / jobs.length) * 100) : 0
  const todos = [...done.slice(-1), ...open.slice(0, 2)]

  const video = journe.gallery.find((m) => mediaType(m.src)?.startsWith("video/"))
  const photos = journe.gallery.filter((m) => mediaType(m.src)?.startsWith("image/")).slice(0, 2)
  const [latest, ...older] = episodes

  return (
    <div className="site min-h-screen font-sans text-sm leading-[1.55]">
      <Header />

      <section id="top" className="mx-auto max-w-[1120px] px-4 pt-2 sm:px-10">
        <div className="relative h-[440px] overflow-hidden rounded-2xl bg-[#d9dfd3] sm:h-[520px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/site/hero-backyard.jpg"
            alt="Parker standing in a sunny backyard in Maine"
            className="absolute inset-0 block size-full object-cover object-[center_22%]"
          />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/55 to-transparent" />
          <h1 className="absolute inset-x-0 bottom-16 m-0 pl-[0.3em] text-center text-[clamp(44px,12vw,96px)] font-bold leading-none tracking-[0.3em] text-white">
            PARKER
          </h1>
          <p className={`absolute inset-x-0 bottom-7 m-0 pl-[0.3em] text-center text-[11px] text-white/85 ${eyebrow}`}>
            Writer · Developer · Wanderer
          </p>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1120px] flex-wrap gap-x-12 px-4 sm:px-10">
        <SectionNav sections={SECTIONS} />

        <main className="min-w-0 flex-[999_1_600px]">
          <section id="about" className="scroll-mt-14 pb-12 pt-8 min-[761px]:scroll-mt-0 min-[761px]:pt-16">
            <div className="flex flex-wrap items-start gap-6 rounded-xl border border-line p-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/site/avatar-laptop-wide.jpg"
                alt="Parker working on his laptop in a café"
                className="size-24 flex-none rounded-full object-cover"
              />
              <div className="min-w-0 flex-[1_1_320px]">
                <SectionTitle>About</SectionTitle>
                <div className="mt-2.5 text-[15px] leading-[1.65] text-ink-soft">
                  <ReactMarkdown
                    components={{
                      p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
                      a: ({ href, children }) => (
                        <a href={href} className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
                          {children}
                        </a>
                      ),
                    }}
                  >
                    {bio}
                  </ReactMarkdown>
                </div>
              </div>
            </div>
          </section>

          {trip && (
            <section id="backpacking" className={section}>
              <SectionTitle>{trip.title}</SectionTitle>
              <p className={sub}>
                {trip.countries.join(", ")}
                {trip.when && ` · ${trip.when}`}
              </p>

              <div className="mt-6 grid max-w-[360px] grid-cols-2 rounded-xl border border-line">
                <div className="px-[18px] py-3.5">
                  <div className="text-xs text-quiet">Countries</div>
                  <div className="text-xl font-semibold">{trip.countries.length}</div>
                </div>
                <div className="border-l border-line px-[18px] py-3.5">
                  <div className="text-xs text-quiet">Months</div>
                  <div className="text-xl font-semibold">{trip.months ?? "—"}</div>
                </div>
              </div>

              {trip.photos.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
                  {trip.photos.map((p) => (
                    <figure key={p.place} className="relative m-0">
                      {p.src ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.src} alt={p.place} loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
                      ) : (
                        <Placeholder label="Trip photo" className="aspect-square rounded-xl bg-tint" />
                      )}
                      {/* one line, always: smaller on phones, cut with "…" if it still doesn't fit (full name on hover) */}
                      <figcaption
                        title={p.place}
                        className="absolute bottom-1.5 left-1.5 max-w-[calc(100%-12px)] truncate whitespace-nowrap rounded-full bg-white px-2 py-[3px] text-[10px] font-medium sm:bottom-2.5 sm:left-2.5 sm:max-w-[calc(100%-20px)] sm:text-[11px]"
                      >
                        {p.place}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}

              {trip.posts.length > 0 && (
                <ul className="mt-4 list-none p-0 text-sm">
                  {trip.posts.map((p) => (
                    <li key={p.href}>
                      <a href={p.href} {...external(p.href)} className={rowLink}>
                        <span>{p.title}</span>
                        <span className="text-faint">{p.kind}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <section id="work" className={`${section} relative overflow-hidden`}>
            <div aria-hidden="true" className="pointer-events-none absolute right-0 top-6 hidden sm:block">
              <PdMark width={200} opacity={0.06} />
            </div>
            <div className="relative">
              <SectionTitle>Freelance</SectionTitle>
              <p className={sub}>Websites, photo and video for small businesses.</p>
            </div>

            <div className="relative mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {clients.map((c) => {
                const card = (
                  <>
                    {c.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={c.image}
                        alt={`${c.name} website`}
                        loading="lazy"
                        className="aspect-[16/10] w-full rounded-xl border border-line bg-wash object-cover object-top"
                      />
                    ) : (
                      <Placeholder label="Site screenshot" className="aspect-[16/10] rounded-xl border border-line bg-wash" />
                    )}
                    <h3 className="mt-2.5 text-sm font-semibold">{c.name}</h3>
                    <p className="mt-0.5 text-[13px] text-quiet">{[c.kind, c.location].filter(Boolean).join(" · ")}</p>
                  </>
                )
                return (
                  <article key={c.slug}>
                    {c.url ? (
                      <a href={c.url} target="_blank" rel="noopener noreferrer" className="block hover:opacity-90">
                        {card}
                      </a>
                    ) : (
                      card
                    )}
                  </article>
                )
              })}
            </div>

            <div className="relative mt-6 flex flex-wrap overflow-hidden rounded-xl border border-line bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/site/photographer.jpg"
                alt="Parker photographing a historic house"
                loading="lazy"
                className="block aspect-[4/5] max-h-[400px] flex-[1_1_260px] object-cover object-[center_70%] sm:max-h-none sm:max-w-[320px]"
              />
              <div className="flex flex-[2_1_300px] flex-col justify-center gap-4 p-7">
                <div>
                  <h3 className={`m-0 text-xs ${eyebrow}`}>Hire me</h3>
                  <p className="mt-2 text-[15px] text-subtle">Need a site, upkeep, or photo and video? Let&apos;s talk.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href="/work" className={outlineBtn}>
                    See all work
                  </Link>
                  <Link href="/work#hire" className={solidBtn}>
                    Get in touch
                  </Link>
                </div>
              </div>
            </div>
          </section>

          <section id="podcast" className={section}>
            <div className="flex items-baseline justify-between gap-4">
              <SectionTitle>Podcast</SectionTitle>
              <a href={PODCAST_URL} className="text-[13px] text-quiet hover:text-ink">
                audio.parkerdemelia.com →
              </a>
            </div>
            <p className={sub}>Recorded on the road.</p>

            {latest ? (
              <PodcastPlayer title={latest.title} date={shortDate(latest.date)} src={latest.url} />
            ) : (
              <div className="mt-6 rounded-xl border border-line p-5 text-quiet">
                New episodes soon. <a href={PODCAST_URL} className="font-medium text-ink">Listen at audio.parkerdemelia.com</a>
              </div>
            )}

            {older.length > 0 && (
              <ul className="mt-3 list-none p-0 text-sm">
                {older.slice(0, 2).map((e) => (
                  <li key={e.id}>
                    <a href={PODCAST_URL} className={rowLink}>
                      <span>{e.title}</span>
                      <span className="flex-none text-faint">{shortDate(e.date)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section id="journe" className={section}>
            {/* /journe, /build and /expenses still use the old theme, so nothing here links to them yet */}
            <SectionTitle>JOURNE</SectionTitle>
            <p className={sub}>
              {journe.van ?? "The van"}
              {journe.bought &&
                ` · van build since ${new Date(journe.bought).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}`}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-line p-5">
                <div className="flex items-baseline justify-between">
                  <h3 className="m-0 text-[13px] font-medium text-quiet">Build progress</h3>
                  <span className="text-[22px] font-semibold tracking-[-0.02em]">{progress}%</span>
                </div>
                <div className="mt-3 h-1.5 rounded-full bg-hairline">
                  <div className="h-1.5 rounded-full bg-ink" style={{ width: `${progress}%` }} />
                </div>
                <ul className="mt-4 flex list-none flex-col gap-2 p-0 text-[13px]">
                  {todos.map((t) => (
                    <li key={t.name} className={`flex items-center gap-2 ${t.done ? "text-faint" : ""}`}>
                      <span
                        aria-hidden="true"
                        className={`size-3.5 flex-none rounded ${t.done ? "bg-ink" : "border border-faint"}`}
                      />
                      {t.done ? <s>{t.name}</s> : t.name}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-line p-5">
                <div className="flex items-baseline justify-between">
                  <h3 className="m-0 text-[13px] font-medium text-quiet">Spent so far</h3>
                  <span className="text-[22px] font-semibold tracking-[-0.02em]">{usd(spend.total)}</span>
                </div>
                <div className="mt-3 flex h-1.5 gap-[3px]">
                  {spend.lines.map((l, i) => (
                    <div
                      key={l.label}
                      className={`rounded-full ${["bg-ink", "bg-quiet", "bg-rule"][i]}`}
                      style={{ flex: Math.max(l.amount ?? 0, spend.total * 0.02) || 1 }}
                    />
                  ))}
                </div>
                <dl className="mt-4 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-[13px]">
                  {spend.lines.map((l) => (
                    <div key={l.label} className="contents">
                      <dt>{l.label}</dt>
                      <dd className={`m-0 tabular-nums ${l.amount == null ? "text-faint" : ""}`}>{l.amount == null ? "—" : usd(l.amount)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {video ? (
                <video src={video.src} controls preload="metadata" className="col-span-2 aspect-[16/10] w-full rounded-xl border border-line bg-black object-cover sm:col-span-1" />
              ) : (
                <a
                  href={SOCIALS.find((s) => s.label === "YouTube")!.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="col-span-2 flex aspect-[16/10] items-center justify-center gap-2 rounded-xl border border-line text-xs text-quiet hover:border-rule sm:col-span-1"
                >
                  <Play aria-hidden="true" className="size-3.5 text-ink" fill="currentColor" />
                  Video
                </a>
              )}
              {[0, 1].map((i) =>
                photos[i] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={i}
                    src={photos[i].src}
                    alt={photos[i].caption ?? "The van"}
                    loading="lazy"
                    className="aspect-[16/10] w-full rounded-xl object-cover"
                  />
                ) : (
                  <Placeholder key={i} label="Van photo" className="aspect-[16/10] rounded-xl bg-tint" />
                ),
              )}
            </div>
          </section>

          <section id="blog" className={`${section} pb-16`}>
            <div className="flex items-baseline justify-between gap-4">
              <SectionTitle>Writing</SectionTitle>
              <Link href="/archive" className="text-[13px] text-quiet hover:text-ink">
                Full archive →
              </Link>
            </div>
            <ul className="mt-4 list-none p-0 text-[15px]">
              {posts.slice(0, 4).map((p) => (
                <li key={p.slug}>
                  {/* the post on Substack, not /blog/<slug> (old theme) */}
                  <a
                    href={p.substackUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex justify-between gap-4 border-b border-hairline py-3 hover:text-subtle"
                  >
                    <span className="font-medium">{p.title}</span>
                    <span className="flex-none text-xs text-faint">Substack</span>
                  </a>
                </li>
              ))}
            </ul>
            <EmailSignup className="mt-6" />
          </section>
        </main>
      </div>

      <aside aria-label="In search of" className="mx-auto max-w-[1120px] px-4 pb-14 sm:px-10">
        <div className="flex flex-wrap items-center justify-center gap-4 rounded-xl border border-dashed border-rule px-6 py-7 text-center">
          <span className="rounded-full bg-ink px-2.5 py-[3px] text-[11px] font-semibold tracking-[0.25em] text-white">ISO</span>
          <p className="m-0 text-sm text-subtle">
            creative writers, artists, travelers, side-questers, and anyone with a good story to swap
            <span className="text-gold">.</span>{" "}
            <a href={`mailto:${EMAIL}`} className="border-b border-ink font-medium text-ink">
              Say hi
            </a>
          </p>
        </div>
      </aside>

      <Footer />
    </div>
  )
}
