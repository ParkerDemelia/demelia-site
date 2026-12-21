import type { Metadata } from "next"
import { getTravelPage } from "@/lib/travel"
import { Header } from "@/components/site/header"
import { Footer } from "@/components/site/footer"
import { Prose } from "@/components/site/prose"
import { ExpensesPreview } from "@/components/site/expenses-preview"
import { PageHeader } from "@/components/site/page-header"

export const metadata: Metadata = { title: "Travel — Parker Demelia" }
export const revalidate = 3600

// /travel: content/travel.md (how I travel), with the expenses card where the {expenses} line sits.
// The home page's Travel section (Backpacking) links here.
export default async function TravelPage() {
  const page = getTravelPage()
  // called, not <ExpensesPreview />: this project's React 18 types don't accept async components in JSX
  const expenses = await ExpensesPreview()
  return (
    <div className="site min-h-screen font-sans text-sm leading-[1.55]">
      <Header />

      <main className="mx-auto max-w-[720px] px-4 pb-16 pt-6 sm:px-10">
        <PageHeader label="Travel" title={page.title} back="/#travel">
          {page.summary}
        </PageHeader>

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
