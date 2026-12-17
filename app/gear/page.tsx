import type { Metadata } from "next"
import Link from "next/link"
import { getGear } from "@/lib/gear"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { GearCard } from "@/components/site/gear-card"
import { SectionTitle } from "@/components/site/section-title"
import { eyebrow } from "@/components/site/site-config"

export const metadata: Metadata = {
  title: "Gear — Parker Demelia",
  description: "The travel and tech gear I actually use and recommend.",
}

// Edit content/gear.md (see lib/gear.ts for the {FAVORITE} / {$price} / {code: X} / ![[photo]] syntax).
// "Find me" (socials) sections are skipped here: the footer already links them.
export default function GearPage() {
  const sections = getGear().filter((s) => s.kind !== "socials")

  return (
    <div className="site min-h-screen font-sans text-sm leading-[1.55]">
      <Header active="Gear" />

      <main className="mx-auto max-w-[1120px] px-4 pb-16 pt-6 sm:px-10">
        <Link href="/" className="text-[13px] text-quiet hover:text-ink">
          ← Home
        </Link>
        <p className={`mt-8 text-[11px] text-quiet ${eyebrow}`}>Gear</p>
        <h1 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.02em] text-ink">What I carry</h1>
        <p className="mt-2 max-w-[560px] text-[17px] text-quiet">The travel and tech gear I actually use, and would buy again.</p>

        {sections.map((s) => (
          <section key={s.slug} aria-labelledby={s.slug} className="mt-12 border-t border-line pt-8">
            <SectionTitle id={s.slug}>{s.title}</SectionTitle>
            <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
              {s.items.map((item) => (
                <GearCard key={item.href} item={item} />
              ))}
            </div>
          </section>
        ))}

        <p className="mt-14 max-w-[620px] text-[12px] text-faint">
          As an Amazon Associate I earn from qualifying purchases. Links on this page may be affiliate links: it costs you nothing
          extra and helps support the site. Anything with a code is a brand that pays me or gives me a code to share.
        </p>
      </main>

      <Footer />
    </div>
  )
}
