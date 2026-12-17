import Link from "next/link"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { ExpensesView } from "@/components/expenses/expenses-view"
import { eyebrow } from "@/components/site/site-config"
import { getBackpacking } from "@/lib/backpacking"

export const metadata = { title: "Expenses — Parker Demelia" }

// Every 2026 expense and income line, from Notion (logged by text through Poke; see the
// "simple budget tracker" case study). The table itself is a client component: it fetches /api/notion/expenses.
export default function ExpensesPage() {
  return (
    <div className="site min-h-screen font-sans text-sm leading-[1.55]">
      <Header />

      <main className="mx-auto max-w-[1120px] px-4 pb-16 pt-6 sm:px-10">
        <Link href="/" className="text-[13px] text-quiet hover:text-ink">
          ← Home
        </Link>
        <p className={`mt-8 text-[11px] text-quiet ${eyebrow}`}>Expenses</p>
        <h1 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.02em] text-ink">2026, every dollar</h1>
        <p className="mt-2 max-w-[560px] text-[17px] text-quiet">
          Everything I&apos;ve spent and earned this year, logged the day it happened.{" "}
          <Link href="/work/simple%20budget%20tracker" className="font-medium text-ink underline decoration-rule underline-offset-[3px] hover:decoration-ink">
            How I track it
          </Link>
        </p>

        <ExpensesView trips={getBackpacking()?.trips ?? []} />
      </main>

      <Footer />
    </div>
  )
}
