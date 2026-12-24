import type { Metadata } from "next"
import Link from "next/link"
import { getBackpacking } from "@/lib/backpacking"
import { getGear } from "@/lib/gear"
import { getJourne } from "@/lib/journe"
import { getTravelPage } from "@/lib/travel"
import { getVanSpend } from "@/lib/van-spend"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { Prose } from "@/components/site/prose"
import { ExpensesPreview } from "@/components/site/expenses-preview"
import { GearCard } from "@/components/site/gear-card"
import { PageHeader } from "@/components/site/page-header"
import { Placeholder, SectionTitle } from "@/components/site/section-title"

export const metadata: Metadata = {
  title: "Travel — Parker Demelia",
  description: "Backpacking Latin America, building a van to live in, what it costs and what I carry.",
}
export const revalidate = 3600

const section = "mt-14 border-t border-line pt-10"
const more = "flex-none text-[13px] text-quiet hover:text-ink"
const usd = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`

// Everything travel, one section each: the trip, the van (/journe), what it costs (/expenses), what I carry (/gear).
export default async function TravelPage() {
  const page = getTravelPage()
  const trip = getBackpacking()
  const journe = getJourne()
  const [van] = journe.home
  const gear = getGear()
    .filter((s) => s.kind === "products")
    .flatMap((s) => s.items)
  // ExpensesPreview is called, not <ExpensesPreview />: this project's React 18 types don't accept async components in JSX
  const [spend, expenses] = await Promise.all([getVanSpend(), ExpensesPreview()])

  return (
    <div className="site min-h-screen font-sans text-sm leading-[1.55]">
      <Header active="Travel" />

      <main className="mx-auto max-w-[880px] px-4 pb-16 pt-6 sm:px-10">
        <PageHeader label="Travel" title={page.title}>
          {page.summary}
        </PageHeader>

        {page.body && (
          <div className="mt-10 max-w-[620px]">
            <Prose>{page.body}</Prose>
          </div>
        )}

        {trip && (
          <section aria-labelledby="backpacking" className={section}>
            <SectionTitle id="backpacking">Backpacking</SectionTitle>
            <p className="mt-2 text-quiet">{trip.countries.join(" · ")}</p>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {trip.photos.map((p) => (
                <figure key={p.place} className="m-0">
                  {p.src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.src} alt={p.place} className="aspect-[4/3] w-full rounded-xl object-cover sm:aspect-[4/5]" />
                  ) : (
                    <Placeholder label="Photo" className="aspect-[4/3] rounded-xl bg-tint sm:aspect-[4/5]" />
                  )}
                  <figcaption className="mt-2 text-[13px] text-quiet">{p.place}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="journe" className={section}>
          <SectionTitle id="journe">JOURNE</SectionTitle>
          <Link href="/journe" className="group mt-5 flex flex-col overflow-hidden rounded-xl border border-line hover:border-rule sm:flex-row">
            {van && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={van.src} alt={van.caption ?? "The van"} loading="lazy" className="aspect-[16/10] w-full object-cover object-[center_72%] sm:w-1/2" />
            )}
            <div className="flex flex-1 flex-col justify-center gap-4 p-6">
              <p className="m-0 text-[15px] leading-relaxed text-subtle">
                Bought a {journe.van ?? "van"} sight unseen, tore it apart, and I&apos;m building it into somewhere to live and work on the road.
              </p>
              <div className="flex gap-8 text-[13px] text-quiet">
                <span>
                  All in <span className="font-semibold text-ink tabular-nums">{usd(spend.total)}</span>
                </span>
                <span>
                  Overnights <span className="font-semibold text-ink tabular-nums">{journe.totalNights}</span>
                </span>
              </div>
            </div>
          </Link>
        </section>

        {/* the card links to /expenses itself; when Notion can't be reached and it's missing, the heading does */}
        <section aria-labelledby="expenses" className={section}>
          <div className="flex items-baseline justify-between gap-4">
            <SectionTitle id="expenses">Expenses</SectionTitle>
            {!expenses && (
              <Link href="/expenses" className={more}>
                All expenses
              </Link>
            )}
          </div>
          {expenses}
        </section>

        {gear.length > 0 && (
          <section aria-labelledby="gear" className={section}>
            <div className="flex items-baseline justify-between gap-4">
              <SectionTitle id="gear">Gear</SectionTitle>
              <Link href="/gear" className={more}>
                All gear
              </Link>
            </div>
            {/* scrolls sideways; the last card in view is cut off on purpose, to show there's more */}
            <div
              role="region"
              aria-label="Gear"
              tabIndex={0}
              className="-mx-4 mt-5 flex snap-x gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
            >
              {gear.map((item) => (
                <div key={item.href} className="w-[42%] flex-none snap-start sm:w-[22.5%]">
                  <GearCard item={item} />
                </div>
              ))}
            </div>
            <p className="mt-6 text-[12px] text-quiet">
              As an Amazon Associate I earn from qualifying purchases. Some of these are affiliate links; they cost you nothing extra.
            </p>
          </section>
        )}
      </main>

      <Footer />
    </div>
  )
}
