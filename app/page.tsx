import Link from "next/link"
import ReactMarkdown from "react-markdown"
import { Play } from "lucide-react"
import { getAbout } from "@/lib/about"
import { getBackpacking } from "@/lib/backpacking"
import { getClients } from "@/lib/clients"
import { getEpisodes } from "@/lib/audio"
import { HEALTHY_HABITAT, getHealthyHabitat } from "@/lib/healthy-habitat"
import { getHits } from "@/lib/hits"
import { getGear } from "@/lib/gear"
import { getJourne } from "@/lib/journe"
import { getVanSpend } from "@/lib/van-spend"
import { getPosts } from "@/lib/posts"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { PdMark } from "@/components/site/pd-mark"
import { SectionNav } from "@/components/site/section-nav"
import { PodcastPlayer } from "@/components/site/podcast-player"
import { EmailSignup } from "@/components/site/email-signup"
import { GearCard } from "@/components/site/gear-card"
import { Placeholder, SectionTitle } from "@/components/site/section-title"
import { EMAIL, PODCAST_URL, YOUTUBE_URL, eyebrow } from "@/components/site/site-config"

// Substack posts, podcast episodes and Notion expenses are fetched — refresh hourly.
export const revalidate = 3600

const SECTIONS = [
  { id: "about", label: "About" },
  { id: "backpacking", label: "Backpacking" },
  { id: "work", label: "Freelance" },
  { id: "podcast", label: "Podcast" },
  { id: "videos", label: "Videos" },
  { id: "journe", label: "JOURNE" },
  { id: "gear", label: "Gear" },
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
  const hits = getHits()
  // Gear: four picks from content/gear.md, stickered ones ({FAVORITE}, {ESSENTIAL}…) first
  const gearItems = getGear().filter((g) => g.kind === "products").flatMap((g) => g.items)
  const gear = [...gearItems.filter((g) => g.tags.length), ...gearItems.filter((g) => !g.tags.length)].slice(0, 4)
  const [episodes, habitat, posts, spend] = await Promise.all([
    getEpisodes().catch(() => []),
    getHealthyHabitat(),
    getPosts(),
    getVanSpend(),
  ])


  const [latest, ...older] = episodes

  // JOURNE card: the photos picked in journe.md's `home:`, the all-in cost, overnights ({nights: N} tags), and the newest story entry as a footnote
  const [vanHero, ...vanPhotos] = journe.home
  const lastEntry = journe.entries.at(-1)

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

          {trip && (
            <section id="backpacking" className={section}>
              <SectionTitle>{trip.title}</SectionTitle>
              <p className={sub}>{trip.countries.join(", ")}</p>

              {trip.photos.length > 0 && (
                <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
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
              <Link href="/travel" className="mt-4 inline-block text-[13px] font-medium text-ink hover:text-subtle">
                Read more →
              </Link>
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

          <section id="podcast" className={section}>
            <div className="flex items-baseline justify-between gap-4">
              <SectionTitle>Podcast</SectionTitle>
              <a href={PODCAST_URL} className="text-[13px] text-quiet hover:text-ink">
                All episodes →
              </a>
            </div>
            <p className={sub}>Recorded on the road.</p>

            {latest ? (
              <PodcastPlayer title={latest.title} date={shortDate(latest.date)} src={latest.url} />
            ) : (
              <div className="mt-6 rounded-xl border border-line p-5 text-quiet">
                New episodes soon.{" "}
                {habitat.length > 0 ? (
                  "Until then, here's the earlier show."
                ) : (
                  <a href={PODCAST_URL} className="font-medium text-ink">Listen to past episodes</a>
                )}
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

            {habitat.length > 0 && (
              <>
                <div className="mt-8 flex items-baseline justify-between gap-4">
                  <h3 className="m-0 text-[13px] font-medium text-quiet">Earlier: {HEALTHY_HABITAT.name}</h3>
                  <a href={HEALTHY_HABITAT.spotify} {...external(HEALTHY_HABITAT.spotify)} className="text-[13px] text-quiet hover:text-ink">
                    Spotify →
                  </a>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {habitat.slice(0, 3).map((h) => (
                    <VideoCard
                      key={h.id}
                      href={h.href}
                      thumbnail={h.thumbnail}
                      title={h.name}
                      meta={[h.number && `#${h.number}`, shortDate(h.date)].filter(Boolean).join(" · ")}
                    />
                  ))}
                </div>
              </>
            )}
          </section>

          {hits.hits.length > 0 && (
            <section id="videos" className={section}>
              <div className="flex items-baseline justify-between gap-4">
                <SectionTitle>Videos</SectionTitle>
                <a href={YOUTUBE_URL} {...external(YOUTUBE_URL)} className="text-[13px] text-quiet hover:text-ink">
                  YouTube →
                </a>
              </div>
              <p className={sub}>A few favorites from the channel.</p>
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {hits.hits.map((v) => (
                  <VideoCard
                    key={v.id}
                    href={v.href}
                    thumbnail={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`}
                    title={v.title}
                    meta={[v.note, v.year].filter(Boolean).join(" · ")}
                  />
                ))}
              </div>
            </section>
          )}

          <section id="journe" className={section}>
            {/* photos, latest entry and cost come from the same files as /journe (content/journe.md, build.md, Notion) */}
            <div className="flex items-baseline justify-between gap-4">
              <SectionTitle>JOURNE</SectionTitle>
              <Link href="/journe" className="text-[13px] text-quiet hover:text-ink">
                Read the story →
              </Link>
            </div>
            <p className={sub}>
              {journe.van ?? "The van"}
              {journe.bought &&
                ` · van build since ${new Date(journe.bought).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}`}
            </p>

            <Link href="/journe" className="@container group mt-6 block overflow-hidden rounded-xl border border-line hover:border-rule">
              <div className="flex flex-col @[420px]:flex-row">
                {vanHero && (
                  // the photo fills whatever height the text side is, so its top (sky reflection) gets cut first
                  <div className="relative aspect-[4/3] w-full @[420px]:aspect-auto @[420px]:w-[36%] @[420px]:max-w-[220px] @[420px]:flex-none">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={vanHero.src}
                      alt={vanHero.caption ?? "The van"}
                      loading="lazy"
                      className="absolute inset-0 size-full object-cover object-[center_72%] @[420px]:object-[center_63%]"
                    />
                  </div>
                )}
                <div className="flex flex-1 flex-col gap-5 p-6">
                  <p className="m-0 text-[15px] leading-relaxed text-subtle">
                    Bought a van sight unseen, tore it apart, and I&apos;m building it into somewhere to live and work on the road.
                  </p>
                  <div className="flex flex-wrap gap-x-8 gap-y-3">
                    <div>
                      <span className="block text-[13px] text-quiet">All in</span>
                      <span className="text-[20px] font-semibold tracking-[-0.02em] tabular-nums">{usd(spend.total)}</span>
                    </div>
                    <div>
                      <span className="block text-[13px] text-quiet">Overnights</span>
                      <span className="text-[20px] font-semibold tracking-[-0.02em] tabular-nums">{journe.totalNights}</span>
                    </div>
                  </div>
                  <div className="mt-auto flex items-baseline justify-between gap-4 border-t border-hairline pt-4 text-[13px]">
                    {lastEntry ? (
                      <span className="min-w-0 truncate text-quiet">
                        Latest: <span className="text-ink first-letter:uppercase">{lastEntry.title.toLowerCase().replace(/^./, (c) => c.toUpperCase())}</span>
                      </span>
                    ) : (
                      <span />
                    )}
                    <span className="shrink-0 font-medium text-ink group-hover:text-subtle">Read the story →</span>
                  </div>
                </div>
              </div>
            </Link>

            {vanPhotos.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
                {vanPhotos.slice(0, 3).map((p) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={p.src}
                    src={p.src}
                    alt={p.caption ?? "The van"}
                    loading="lazy"
                    className={`aspect-square w-full rounded-xl object-cover ${/van\.jpg/.test(p.src) ? "object-[center_75%]" : ""}`}
                  />
                ))}
              </div>
            )}
          </section>

          {gear.length > 0 && (
            <section id="gear" className={section}>
              <div className="flex items-baseline justify-between gap-4">
                <SectionTitle>Gear</SectionTitle>
                <Link href="/gear" className="text-[13px] text-quiet hover:text-ink">
                  All gear →
                </Link>
              </div>
              <p className={sub}>What I carry and would buy again.</p>
              <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-4">
                {gear.map((item) => (
                  <GearCard key={item.href} item={item} />
                ))}
              </div>
              <p className="mt-5 text-[12px] text-faint">Some of these are affiliate links: they cost you nothing extra and help support the site.</p>
            </section>
          )}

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

// A YouTube thumbnail with a play badge, the title and one quiet line under it. Opens on YouTube.
function VideoCard({ href, thumbnail, title, meta }: { href: string; thumbnail: string; title: string; meta?: string }) {
  return (
    <a href={href} {...external(href)} className="group block min-w-0">
      <div className="relative overflow-hidden rounded-xl bg-tint">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumbnail} alt="" loading="lazy" className="aspect-video w-full object-cover transition-opacity group-hover:opacity-90" />
        <span className="absolute bottom-2.5 left-2.5 flex size-8 items-center justify-center rounded-full bg-white/90 text-ink">
          <Play aria-hidden="true" className="size-3.5 translate-x-px fill-current" />
        </span>
      </div>
      <p className="m-0 mt-2.5 text-[15px] font-medium leading-snug text-ink group-hover:text-subtle">{title}</p>
      {meta && <p className="m-0 mt-0.5 text-[13px] text-faint">{meta}</p>}
    </a>
  )
}
