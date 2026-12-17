import Link from "next/link"
import { getNotionExpenses, type NotionExpense } from "@/lib/notion-expenses"

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`
const day = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })

// The /travel expenses card: the year's totals, spending by country, and the latest few lines fading out
// into a "View all" link to /expenses. Server-rendered from the same Notion rows as /expenses.
export async function ExpensesPreview() {
  let rows: NotionExpense[] = []
  if (process.env.NOTION_API_KEY && process.env.NOTION_EXPENSES_DB_ID) rows = await getNotionExpenses().catch(() => [])
  if (!rows.length) return null

  const spent = rows.reduce((s, e) => s + (e.amount || 0), 0)
  const earned = rows.reduce((s, e) => s + (e.earned || 0), 0)
  const net = earned - spent
  const byCountry = Object.entries(
    rows.reduce<Record<string, number>>((m, e) => {
      if (e.amount > 0 && e.location) m[e.location] = (m[e.location] ?? 0) + e.amount
      return m
    }, {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
  const latest = rows
    // newest first, but not things booked ahead (a flight dated next month)
    .filter((e) => e.date && e.amount > 0 && e.date <= new Date().toISOString().slice(0, 10))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)

  return (
    <div className="my-10 overflow-hidden rounded-xl border border-line">
      <div className="p-5 sm:p-6">
        <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.25em] text-quiet">Every dollar, 2026</p>
        <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
          <Stat label="Spent" value={usd(spent)} />
          <Stat label="Earned" value={`+${usd(earned)}`} className="text-emerald-600" />
          <Stat label="Net" value={`${net >= 0 ? "+" : "−"}${usd(Math.abs(net))}`} className={net >= 0 ? "text-emerald-600" : "text-red-600"} />
        </div>
        <div className="mt-5 flex flex-col gap-1.5 border-t border-hairline pt-5">
          {byCountry.map(([country, amount]) => (
            <div key={country} className="flex items-center gap-3">
              <span className="w-28 shrink-0 truncate text-[13px] text-subtle">{country}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-hairline">
                <span className="block h-full rounded-full bg-ink" style={{ width: `${(amount / spent) * 100}%` }} />
              </span>
              <span className="w-20 shrink-0 text-right text-[13px] tabular-nums">{usd(amount)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="relative border-t border-line">
        <ul className="m-0 list-none p-0 [mask-image:linear-gradient(to_bottom,#000_35%,transparent)]">
          {latest.map((e) => (
            <li key={e.id} className="flex items-baseline justify-between gap-4 border-b border-hairline px-5 py-2.5 sm:px-6">
              <span className="min-w-0 truncate">
                {e.expense}
                <span className="text-faint">
                  {" "}
                  · {day(e.date)}
                  {e.location ? ` · ${e.location}` : ""}
                </span>
              </span>
              <span className="shrink-0 tabular-nums">{usd(e.amount)}</span>
            </li>
          ))}
        </ul>
        <div className="absolute inset-x-0 bottom-4 flex justify-center">
          <Link href="/expenses" className="rounded-full border border-line bg-white px-4 py-1.5 text-[13px] font-medium text-ink shadow-sm hover:border-rule">
            View all expenses →
          </Link>
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div>
      <span className="block text-[13px] font-medium text-quiet">{label}</span>
      <span className={`mt-0.5 block text-[22px] font-semibold tracking-[-0.02em] tabular-nums ${className}`}>{value}</span>
    </div>
  )
}
