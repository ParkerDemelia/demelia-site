import type { Metadata } from "next"
import Link from "next/link"
import { getJourne, type Entry } from "@/lib/journe"
import { getBuild, type Part } from "@/lib/build"
import { getVanSpend } from "@/lib/van-spend"
import { mediaType } from "@/lib/vault"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { Prose } from "@/components/site/prose"
import { PhotoViewer } from "@/components/site/photo-viewer"
import { GearCard } from "@/components/site/gear-card"
import { SectionTitle } from "@/components/site/section-title"
import { eyebrow } from "@/components/site/site-config"

export const metadata: Metadata = {
  title: "JOURNE — Parker Demelia",
  description: "Buying, tearing apart, and living in a 1997 Ford E350.",
}

// Notion expenses are fetched for "Spent so far": refresh hourly.
export const revalidate = 3600

// The van, in one page:
//   content/journe.md  the story: intro, then dated entries ("10/8-10/9 FIRST CAMP @ Fryeburg, ME"),
//                      %%site photo.jpg|stamp caption%% photos, {miles: 80} {nights: 2} {spent: 267.68}, %%camera roll%% at the bottom
//   content/build.md   the build: power map, one card per "## System" (jobs + parts), "Came with it", "Someday" (shown as Goals)
// The home page's JOURNE section shows the same numbers and links here.

const usd = (n: number, cents = false) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })}`

const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })

function when(e: Entry) {
  if (!e.isoDate) return e.date ?? ""
  if (!e.isoEnd) return day(e.isoDate)
  const [a, b] = [day(e.isoDate), day(e.isoEnd)]
  return a.split(" ")[0] === b.split(" ")[0] ? `${a}–${b.split(" ")[1]}` : `${a} – ${b}`
}

const sum = (parts: Part[]) => parts.reduce((s, p) => s + (p.cost ?? 0), 0)

export default async function JournePage() {
  const journe = getJourne()
  const build = getBuild()
  const shop = build.shop.flatMap((g) => g.items)
  const spend = await getVanSpend()

  const jobs = build.systems.flatMap((s) => s.jobs)
  const done = jobs.filter((j) => j.done).length
  const progress = jobs.length ? Math.round((done / jobs.length) * 100) : 0
  const days = journe.bought ? Math.max(1, Math.round((Date.now() - Date.parse(journe.bought)) / 86_400_000)) : undefined

  // {totalcost} {totalmiles} {odometer} {days} {permile} written anywhere in journe.md
  const stats: Record<string, string> = {
    totalcost: usd(spend.total),
    totalmiles: `${journe.totalMiles.toLocaleString()} mi`,
    odometer: journe.odometerNow.toLocaleString(),
    ...(days && { days: String(days) }),
    ...(journe.totalMiles > 0 && { permile: usd(spend.total / journe.totalMiles, true) }),
  }

  const photos = journe.gallery.filter((m) => mediaType(m.src)?.startsWith("image/"))
  const [cover, ...extra] = photos
  // Camera roll: every photo from the story, in order, then the %%camera roll%% extras (the cover is up top)
  const storyPhotos = journe.entries.flatMap((e) =>
    [...e.content.matchAll(/!\[([^\]]*)\]\(<?([^)>#\s]+)/g)].map((m) => ({ src: m[2], caption: m[1].replace(/^stamp\s+/i, "") || undefined })),
  )
  const roll = [...storyPhotos, ...extra].filter((m, i, all) => m.src !== cover?.src && all.findIndex((x) => x.src === m.src) === i)
  const bought = journe.bought
    ? new Date(journe.bought).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })
    : undefined


  return (
    <div className="site min-h-screen font-sans text-sm leading-[1.55]">
      <Header />

      <PhotoViewer>
      <main className="mx-auto max-w-[880px] px-4 pb-16 pt-6 sm:px-10">
        <Link href="/#journe" className="text-[13px] text-quiet hover:text-ink">
          ← Home
        </Link>

        <p className={`mt-8 text-[11px] text-quiet ${eyebrow}`}>JOURNE</p>
        <h1 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.02em] text-ink">{journe.van ?? "The van"}</h1>
        <p className="mt-2 max-w-[560px] text-[17px] text-quiet">Buying a van sight unseen, tearing it apart, and building it into somewhere to live and work on the road.</p>

        {cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover.src} alt={cover.caption ?? "The van"} className="mt-8 block aspect-[3/2] w-full rounded-2xl border border-line object-cover object-[center_72%]" />
        )}

        {/* All in: the van plus everything since (same numbers as the home page's "Spent so far") */}
        <div className="mt-6 flex flex-wrap items-end gap-x-10 gap-y-5 rounded-xl border border-line p-5">
          <div>
            <h2 className="m-0 text-[13px] font-medium text-quiet">All in</h2>
            <p className="m-0 mt-1 text-[34px] font-semibold leading-none tracking-[-0.02em] tabular-nums">{usd(spend.total)}</p>
            {bought && <p className="m-0 mt-2 text-[12px] text-faint">since {bought}</p>}
          </div>
          <div className="min-w-[240px] flex-1">
            <div className="flex h-1.5 gap-[3px]">
              {spend.lines.map((l, i) => (
                <div
                  key={l.label}
                  className={`rounded-full ${["bg-ink", "bg-quiet", "bg-rule"][i]}`}
                  style={{ flex: Math.max(l.amount ?? 0, spend.total * 0.02) || 1 }}
                />
              ))}
            </div>
            <dl className="m-0 mt-3 grid grid-cols-[auto_1fr_auto] items-center gap-x-2 gap-y-1.5 text-[13px]">
              {spend.lines.map((l, i) => (
                <div key={l.label} className="contents">
                  <span aria-hidden="true" className={`size-2 rounded-full ${["bg-ink", "bg-quiet", "bg-rule"][i]}`} />
                  <dt>{l.label}</dt>
                  <dd className={`m-0 text-right tabular-nums ${l.amount == null ? "text-faint" : ""}`}>{l.amount == null ? "—" : usd(l.amount)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* the story */}
        <section aria-labelledby="story" className="mt-14 border-t border-line pt-10">
          <SectionTitle id="story">The story</SectionTitle>
          {journe.intro && (
            <div className="mt-5 max-w-[620px]">
              <Prose stats={stats} links={{ "/build": "#build" }}>
                {journe.intro}
              </Prose>
            </div>
          )}

          <ol className="mt-8 list-none border-l border-line p-0 pl-0">
            {journe.entries.map((e) => (
              <li key={`${e.isoDate}-${e.title}`} className="relative pb-10 pl-6 last:pb-0 sm:pl-8">
                <span aria-hidden="true" className="absolute -left-[5px] top-[7px] size-[9px] rounded-full border-2 border-white bg-ink" />
                <p className="m-0 text-[12px] font-medium uppercase tracking-[0.15em] text-quiet">
                  {when(e)}
                  {e.place && <span className="normal-case tracking-normal text-faint"> · {e.place}</span>}
                </p>
                {e.title && <h3 className="mt-1.5 text-[17px] font-semibold capitalize text-ink">{e.title.toLowerCase()}</h3>}
                {e.content && (
                  <div className="mt-3 max-w-[620px]">
                    <Prose stats={stats} links={{ "/build": "#build" }} captionPrefix={/^stamp\s+/i}>
                      {e.content}
                    </Prose>
                  </div>
                )}
                {(e.miles != null || e.nights != null || e.spent != null) && (
                  <div className="mt-4 flex flex-wrap gap-2 text-[12px]">
                    {e.miles != null && <span className="rounded-md bg-tint px-2 py-0.5 tabular-nums">{e.miles.toLocaleString()} mi</span>}
                    {e.nights != null && <span className="rounded-md bg-tint px-2 py-0.5 tabular-nums">{e.nights} {e.nights === 1 ? "night" : "nights"}</span>}
                    {e.spent != null && <span className="rounded-md bg-tint px-2 py-0.5 tabular-nums">{usd(e.spent, true)} spent</span>}
                  </div>
                )}
              </li>
            ))}
          </ol>
        </section>

        {/* the build */}
        <section id="build" aria-labelledby="build-title" className="mt-14 scroll-mt-6 border-t border-line pt-10">
          <div className="flex items-baseline justify-between gap-4">
            <SectionTitle id="build-title">The build</SectionTitle>
            <span className="text-[13px] text-quiet tabular-nums">
              {done}/{jobs.length} jobs · {progress}%
            </span>
          </div>
          <div className="mt-3 h-1.5 rounded-full bg-hairline">
            <div className="h-1.5 rounded-full bg-ink" style={{ width: `${progress}%` }} />
          </div>

          {build.intro && (
            <div className="mt-6 max-w-[620px]">
              <Prose>{build.intro}</Prose>
            </div>
          )}

          {build.power && (
            <div className="mt-8 rounded-xl border border-line bg-wash p-5">
              <h3 className="m-0 text-[13px] font-medium text-quiet">Power</h3>
              <div className="mt-3 grid grid-cols-1 gap-3 text-[13px] sm:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] sm:items-center">
                {[
                  { label: "In", items: build.power.in },
                  { label: "Through", items: build.power.via ? [build.power.via] : [] },
                  { label: "Stored", items: build.power.store ? [build.power.store] : [] },
                  { label: "Runs", items: build.power.out },
                ].map((step, i) => (
                  <div key={step.label} className="contents">
                    {i > 0 && (
                      <span aria-hidden="true" className="hidden text-faint sm:block">
                        →
                      </span>
                    )}
                    <div className="rounded-lg border border-line bg-white p-3">
                      <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.2em] text-faint">{step.label}</p>
                      <ul className="mt-1.5 list-none p-0">
                        {step.items.map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {build.systems.map((s) => {
              const doneHere = s.jobs.filter((j) => j.done).length
              const cost = sum(s.parts)
              return (
                <article key={s.title} className="flex flex-col rounded-xl border border-line p-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="m-0 text-[15px] font-semibold">{s.title}</h3>
                    {s.jobs.length > 0 && (
                      <span className="text-[12px] text-faint tabular-nums">
                        {doneHere}/{s.jobs.length}
                      </span>
                    )}
                  </div>
                  {s.jobs.length > 0 && (
                    <ul className="mt-3 flex list-none flex-col gap-1.5 p-0 text-[13px]">
                      {s.jobs.map((j) => (
                        <li key={j.name} className={`flex gap-2 ${j.done ? "text-faint" : ""}`}>
                          <span
                            aria-hidden="true"
                            className={`mt-[3px] size-3.5 flex-none rounded ${j.done ? "bg-ink" : "border border-faint"}`}
                          />
                          <span>
                            {j.done ? <s>{j.name}</s> : j.name}
                            {j.note && <span className="text-faint"> — {j.note}</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {s.parts.length > 0 && (
                    <div className="mt-auto pt-4">
                      <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-t border-dashed border-line pt-3 text-[12px] text-quiet">
                        {s.parts.map((p) => (
                          <div key={p.name} className="contents">
                            <dt>{p.name}</dt>
                            <dd className="m-0 text-right tabular-nums">{p.cost != null ? usd(p.cost, true) : p.tags[0] ?? ""}</dd>
                          </div>
                        ))}
                        {cost > 0 && (
                          <div className="contents font-medium text-ink">
                            <dt className="pt-1">Total</dt>
                            <dd className="m-0 pt-1 text-right tabular-nums">{usd(cost, true)}</dd>
                          </div>
                        )}
                      </dl>
                    </div>
                  )}
                </article>
              )
            })}
          </div>

          {(build.inherited.length > 0 || build.someday.length > 0) && (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {build.inherited.length > 0 && (
                <div className="rounded-xl bg-wash p-5">
                  <h3 className="m-0 text-[13px] font-medium text-quiet">Came with it</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] marker:text-faint">
                    {build.inherited.map((p) => (
                      <li key={p.name}>{p.name}</li>
                    ))}
                  </ul>
                </div>
              )}
              {build.someday.length > 0 && (
                <div className="rounded-xl bg-wash p-5">
                  <h3 className="m-0 text-[13px] font-medium text-quiet">Goals</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] marker:text-faint">
                    {build.someday.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>

        {shop.length > 0 && (
          // product photos aren't part of the fullscreen photo viewer
          <section data-no-zoom aria-labelledby="shop" className="mt-14 border-t border-line pt-10">
            <SectionTitle id="shop">In the van</SectionTitle>
            <p className="mt-2 text-quiet">The gear the build runs on.</p>
            <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
              {shop.map((item) => (
                <GearCard key={item.href} item={item} />
              ))}
            </div>
            <p className="mt-6 text-[12px] text-faint">
              Some of these are affiliate links (Amazon Associate, Starlink referral). They cost you nothing extra and help keep the van running.
            </p>
          </section>
        )}

        {roll.length > 0 && (
          <section aria-labelledby="roll" className="mt-14 border-t border-line pt-10">
            <SectionTitle id="roll">Camera roll</SectionTitle>
            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
              {roll.map((m) => (
                <figure key={m.src} className="m-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.src} alt={m.caption ?? ""} loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
                  {m.caption && <figcaption className="mt-1.5 text-[12px] text-faint">{m.caption}</figcaption>}
                </figure>
              ))}
            </div>
          </section>
        )}
      </main>
      </PhotoViewer>

      <Footer />
    </div>
  )
}
