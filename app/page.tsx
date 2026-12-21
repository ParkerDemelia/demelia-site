import Link from "next/link"
import ReactMarkdown from "react-markdown"
import { getAbout } from "@/lib/about"
import { getBackpacking } from "@/lib/backpacking"
import { getClients } from "@/lib/clients"
import { getEpisodes } from "@/lib/audio"
import { getHits } from "@/lib/hits"
import { getJourne } from "@/lib/journe"
import { getVanSpend } from "@/lib/van-spend"
import { dateLabel, excerpt, listPosts, postHref } from "@/lib/journal"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { PdMark } from "@/components/site/pd-mark"
import { SectionNav } from "@/components/site/section-nav"
import { PodcastPlayer } from "@/components/site/podcast-player"
import { EmailSignup } from "@/components/site/email-signup"
import { VideoCarousel } from "@/components/site/video-carousel"
import { Placeholder, SectionTitle } from "@/components/site/section-title"
import { PODCAST_URL, YOUTUBE_URL, eyebrow } from "@/components/site/site-config"

// Podcast episodes and Notion expenses are fetched — refresh hourly; posts come from the database.
export const revalidate = 3600

const SECTIONS = [
  { id: "about", label: "About" },
  { id: "travel", label: "Travel" },
  { id: "work", label: "Freelance" },
  { id: "media", label: "Media" },
  { id: "blog", label: "Writing" },
]

const section = "border-t border-line py-12 scroll-mt-14 min-[761px]:scroll-mt-0"
const sub = "mt-2 text-quiet"
// a section's parts (Backpacking / JOURNE, Podcast / Videos): a plain heading and one line saying what it is
const subhead = "m-0 text-[15px] font-semibold text-ink"
const explainer = "mt-1.5 max-w-[560px] text-[15px] leading-relaxed text-subtle"
// the Travel section's two cards: photo on top, text below, the link pinned to the bottom so both line up
const travelCard = "group flex flex-col overflow-hidden rounded-xl border border-line hover:border-rule"
const cardLink = "mt-auto pt-1 text-[13px] font-medium text-ink group-hover:text-subtle"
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
  const hits = getHits()
  const [episodes, entries, spend] = await Promise.all([
    getEpisodes().catch(() => []),
    listPosts(["journal"], { limit: 3 }),
    getVanSpend(),
  ])

  const [latest] = episodes

  // JOURNE card: the first photo picked in journe.md's `home:`, the all-in cost and overnights ({nights: N} tags)
  const [vanHero] = journe.home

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

        <main className="min-w-0 flex-[999_1_600px] min-[761px]:basis-0">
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

          <section id="travel" className={section}>
            <SectionTitle>Travel</SectionTitle>
            <p className={sub}>Backpacking Latin America this year, and a van I&apos;m building to live in on the road.</p>

            {/* Two cards side by side (stacked on phones): the trip and the van. The photo grids live on /travel and /journe. */}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {trip && (
                <Link href="/travel" className={travelCard}>
                  {trip.photos[0]?.src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={trip.photos[0].src} alt={trip.photos[0].place} loading="lazy" className="aspect-[16/10] w-full object-cover" />
                  ) : (
                    <Placeholder label="Trip photo" className="aspect-[16/10] bg-tint" />
                  )}
                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <div>
                      <h3 className={subhead}>{trip.title}</h3>
                      {trip.summary && <p className="mt-1 text-[14px] leading-relaxed text-subtle">{trip.summary}</p>}
                    </div>
                    <p className="m-0 text-[13px] text-quiet">{trip.countries.join(" · ")}</p>
                    <span className={cardLink}>How I travel →</span>
                  </div>
                </Link>
              )}

              {/* photo, cost and overnights come from the same files as /journe (content/journe.md, Notion) */}
              <Link href="/journe" className={travelCard}>
                {vanHero ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={vanHero.src} alt={vanHero.caption ?? "The van"} loading="lazy" className="aspect-[16/10] w-full object-cover object-[center_72%]" />
                ) : (
                  <Placeholder label="Van photo" className="aspect-[16/10] bg-tint" />
                )}
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div>
                    <h3 className={subhead}>JOURNE</h3>
                    <p className="mt-1 text-[14px] leading-relaxed text-subtle">
                      Bought a {journe.van ?? "van"} sight unseen, tore it apart, and I&apos;m building it into somewhere to live and work on the road.
                    </p>
                  </div>
                  <div className="flex gap-8 text-[13px] text-quiet">
                    <span>
                      All in <span className="font-semibold text-ink tabular-nums">{usd(spend.total)}</span>
                    </span>
                    <span>
                      Overnights <span className="font-semibold text-ink tabular-nums">{journe.totalNights}</span>
                    </span>
                  </div>
                  <span className={cardLink}>Read the story →</span>
                </div>
              </Link>
            </div>
          </section>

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

            {/* stacked: a short, wide crop; with room (container ≥ 560px): a square beside the text. Anchored bottom right, where Parker is. */}
            <div className="@container relative mt-6">
            <div className="flex flex-col overflow-hidden rounded-xl border border-line bg-white @[560px]:flex-row">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/site/photographer.jpg"
                alt="Parker photographing a historic house"
                loading="lazy"
                className="block aspect-[2/1] w-full object-cover object-[75%_84%] @[560px]:aspect-square @[560px]:w-[260px] @[560px]:flex-none"
              />
              <div className="flex flex-1 flex-col justify-center gap-4 p-7">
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
            </div>
          </section>

          <section id="media" className={section}>
            <div className="flex items-baseline justify-between gap-4">
              <SectionTitle>Media</SectionTitle>
              <Link href="/media" className="text-[13px] text-quiet hover:text-ink">
                All media →
              </Link>
            </div>
            <p className={sub}>A podcast recorded on the road, and videos from the channel.</p>

            <div className="mt-8">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className={subhead}>Podcast</h3>
                <Link href={PODCAST_URL} className="text-[13px] text-quiet hover:text-ink">
                  All episodes →
                </Link>
              </div>
              <p className={explainer}>Recorded on the road.</p>
              {latest ? (
                <PodcastPlayer title={latest.title} date={shortDate(latest.date)} src={latest.url} href={latest.slug ? `/audio/${latest.slug}` : undefined} />
              ) : (
                <div className="mt-5 rounded-xl border border-line p-5 text-quiet">
                  New episodes soon.{" "}
                  <Link href={PODCAST_URL} className="font-medium text-ink">
                    Listen to past episodes
                  </Link>
                </div>
              )}
            </div>

            {hits.hits.length > 0 && (
              <div className="mt-12">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className={subhead}>Videos</h3>
                  <a href={YOUTUBE_URL} {...external(YOUTUBE_URL)} className="text-[13px] text-quiet hover:text-ink">
                    YouTube →
                  </a>
                </div>
                <p className={explainer}>A few favorites from the channel.</p>
                <VideoCarousel
                  label="Favorite videos"
                  videos={hits.hits.map((v) => ({
                    key: v.id,
                    href: v.href,
                    thumbnail: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
                    title: v.title,
                    meta: [v.note, v.year].filter(Boolean).join(" · "),
                  }))}
                />
              </div>
            )}
          </section>

          <section id="blog" className={`${section} pb-16`}>
            <div className="flex items-baseline justify-between gap-4">
              <SectionTitle>Writing</SectionTitle>
              <Link href="/journal" className="text-[13px] text-quiet hover:text-ink">
                The journal →
              </Link>
            </div>
            <p className={sub}>Notes from the road and from home, essays and the odd poem.</p>

            {/* The shelf (short fiction) is hidden on home for now: bring back <Shelf books={...} /> from listPosts(["fiction"]) once there are a few stories */}
            {entries.length > 0 && (
              <ul className="mt-6 list-none border-t border-hairline p-0">
                {entries.map((e) => (
                  <li key={e.id}>
                    <Link href={postHref(e)} className="group block border-b border-hairline py-4">
                      <span className="block text-[12px] text-quiet">{dateLabel(e.publishedAt)}</span>
                      <span className="mt-0.5 block text-[15px] font-semibold text-ink first-letter:uppercase group-hover:text-subtle">{e.title}</span>
                      <span className="mt-1 line-clamp-2 text-[14px] leading-[1.6] text-subtle">{e.subtitle || excerpt(e.bodyHtml, 240)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-8 rounded-xl border border-line bg-wash p-6">
              <EmailSignup className="max-w-none" />
            </div>
          </section>
        </main>
      </div>

      <Footer />
    </div>
  )
}
