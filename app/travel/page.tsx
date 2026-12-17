import type { Metadata } from "next"
import Link from "next/link"
import { getTravelPage } from "@/lib/travel"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { Prose } from "@/components/site/prose"
import { ExpensesPreview } from "@/components/site/expenses-preview"
import { eyebrow } from "@/components/site/site-config"

export const metadata: Metadata = { title: "Travel — Parker Demelia" }
export const revalidate = 3600

// /travel: content/travel.md (how I travel), with the expenses card where the {expenses} line sits.
// The home page's Backpacking "Read more" lands here.
export default async function TravelPage() {
  const page = getTravelPage()
  // called, not <ExpensesPreview />: this project's React 18 types don't accept async components in JSX
  const expenses = await ExpensesPreview()
  return (
    <div className="site min-h-screen font-sans text-sm leading-[1.55]">
      <Header />

      <main className="mx-auto max-w-[720px] px-4 pb-16 pt-6 sm:px-10">
        <Link href="/#backpacking" className="text-[13px] text-quiet hover:text-ink">
          ← Home
        </Link>
        <p className={`mt-8 text-[11px] text-quiet ${eyebrow}`}>Travel</p>
        <h1 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.02em] text-ink">{page.title}</h1>
        {page.summary && <p className="mt-2 text-[17px] text-quiet">{page.summary}</p>}

        <div className="mt-10">
          {page.before && <Prose>{page.before}</Prose>}
          {expenses}
          {page.after && <Prose>{page.after}</Prose>}
        </div>
      </main>

      <Footer />
    </div>
  )
}
