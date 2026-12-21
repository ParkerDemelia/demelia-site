"use client"

import { useState, useMemo } from "react"
import {
  type Expense,
  CATEGORY_COLORS,
  useExpenses,
  formatDate,
  formatDateFull,
  formatAmount,
} from "@/components/trip-expenses-widget"

type SortKey = "expense" | "date" | "category" | "price" | "location"
type SortDirection = "ascending" | "descending"

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "expense", label: "Expense" },
  { key: "date", label: "Date" },
  { key: "category", label: "Category" },
  { key: "price", label: "Price" },
  { key: "location", label: "Location" },
]

import type { Trip } from "@/lib/backpacking"

// "Tue, Nov 11"
const dayHeading = (iso: string) =>
  iso ? new Date(iso + "T00:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) : "No date"

function signedPrice(e: Expense): number {
  return (e.earned || 0) - (e.amount || 0)
}

function compareValues(a: Expense, b: Expense, key: SortKey, dir: SortDirection): number {
  let cmp = 0
  if (key === "price") {
    cmp = signedPrice(a) - signedPrice(b)
  } else if (key === "date") {
    cmp = (a.date || "").localeCompare(b.date || "")
  } else {
    cmp = (a[key] as string || "").localeCompare((b[key] as string) || "")
  }
  return dir === "ascending" ? cmp : -cmp
}

function DonutChart({ data, total, colors, onClickSegment, activeSegment }: {
  data: [string, number][]
  total: number
  colors: string[]
  onClickSegment: (name: string) => void
  activeSegment: string | null
}) {
  const radius = 40
  const circumference = 2 * Math.PI * radius
  let offset = 0

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      {data.map(([name, amount], i) => {
        const pct = total > 0 ? amount / total : 0
        const dash = pct * circumference
        const gap = circumference - dash
        const currentOffset = offset
        offset += dash
        const dimmed = activeSegment !== null && activeSegment !== name
        return (
          <circle
            key={name}
            cx="50" cy="50" r={radius}
            fill="none"
            stroke={colors[i % colors.length]}
            strokeWidth="14"
            strokeDasharray={`${dash} ${gap}`}
            strokeDashoffset={-currentOffset}
            className="cursor-pointer transition-opacity"
            opacity={dimmed ? 0.25 : 1}
            onClick={() => onClickSegment(name)}
          />
        )
      })}
    </svg>
  )
}

function ExpenseDateCell({ date, dateEnd }: { date: string; dateEnd: string }) {
  if (!date) return <span>—</span>
  if (dateEnd) {
    return <span>{formatDate(date)} – {formatDate(dateEnd)}</span>
  }
  return <span>{formatDate(date)}</span>
}

function PriceCell({ exp }: { exp: Expense }) {
  if (exp.earned > 0) {
    return <span className="text-emerald-600">+{formatAmount(exp.earned)}</span>
  }
  if (exp.amount > 0) {
    return <span className="text-ink">{formatAmount(exp.amount)}</span>
  }
  return <span className="text-faint">—</span>
}

// /expenses: every 2026 expense and income line from the Notion database (via /api/notion/expenses).
// Click a total, country, category or trip to filter; click a column heading to sort.
export function ExpensesView({ trips }: { trips: Trip[] }) {
  const TRIPS = trips.map((t, i) => ({ ...t, id: `trip${i}` }))
  const { allExpenses, loading, error, overviewStats, categoryColorMap } = useExpenses()
  const [sortKey, setSortKey] = useState<SortKey>("date")
  const [sortDirection, setSortDirection] = useState<SortDirection>("descending")
  const [selectedLocations, setSelectedLocations] = useState<Set<string>>(new Set())
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set())
  const [filterType, setFilterType] = useState<"all" | "spent" | "earned">("all")
  const [selectedTrip, setSelectedTrip] = useState<string | null>(null)

  const locations = useMemo(() => {
    const set = new Set<string>()
    allExpenses.forEach(e => { if (e.location) set.add(e.location) })
    return Array.from(set).sort()
  }, [allExpenses])

  const categories = useMemo(() => {
    const set = new Set<string>()
    allExpenses.forEach(e => { if (e.category) set.add(e.category) })
    return Array.from(set).sort()
  }, [allExpenses])

  const filtered = useMemo(() => {
    let items = allExpenses
    if (filterType === "spent") {
      items = items.filter(e => (e.amount || 0) > 0)
    } else if (filterType === "earned") {
      items = items.filter(e => (e.earned || 0) > 0)
    }
    if (selectedTrip) {
      const trip = TRIPS.find(t => t.id === selectedTrip)
      if (trip) {
        items = items.filter(e => e.date && e.date >= trip.start && e.date <= trip.end)
      }
    }
    if (selectedLocations.size > 0) {
      items = items.filter(e => selectedLocations.has(e.location))
    }
    if (selectedCategories.size > 0) {
      items = items.filter(e => selectedCategories.has(e.category))
    }
    return [...items].sort((a, b) => compareValues(a, b, sortKey, sortDirection))
  }, [allExpenses, selectedLocations, selectedCategories, sortKey, sortDirection, filterType, selectedTrip, trips])

  const filteredSpent = useMemo(() =>
    filtered.reduce((s, e) => s + (e.amount || 0), 0)
  , [filtered])

  const filteredEarned = useMemo(() =>
    filtered.reduce((s, e) => s + (e.earned || 0), 0)
  , [filtered])

  const filteredNet = filteredEarned - filteredSpent

  // Sorted by date, the list reads like a stack of daily receipts: a heading per day with its total.
  // Any other sort is one flat list (a single group with no heading).
  const groups = useMemo(() => {
    if (sortKey !== "date") return [{ date: null as string | null, items: filtered, net: 0, places: [] as string[] }]
    const out: { date: string | null; items: Expense[]; net: number; places: string[] }[] = []
    for (const e of filtered) {
      let g = out[out.length - 1]
      if (!g || g.date !== (e.date || "")) out.push((g = { date: e.date || "", items: [], net: 0, places: [] }))
      g.items.push(e)
      g.net += signedPrice(e)
      if (e.location && !g.places.includes(e.location)) g.places.push(e.location)
    }
    return out
  }, [filtered, sortKey])

  function toggleLocation(loc: string) {
    setSelectedLocations(prev => {
      const next = new Set(prev)
      if (next.has(loc)) next.delete(loc)
      else next.add(loc)
      return next
    })
  }

  function toggleTrip(id: string) {
    setSelectedTrip(prev => (prev === id ? null : id))
  }

  function toggleCategory(cat: string) {
    setSelectedCategories(prev => {
      const next = new Set(prev)
      if (next.has(cat)) next.delete(cat)
      else next.add(cat)
      return next
    })
  }

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDirection(d => d === "ascending" ? "descending" : "ascending")
    } else {
      setSortKey(key)
      setSortDirection(key === "date" ? "descending" : "ascending")
    }
  }

  function sortIndicator(key: SortKey) {
    if (key !== sortKey) return null
    return sortDirection === "ascending" ? " ↑" : " ↓"
  }

  const showingFiltered = selectedLocations.size > 0 || selectedCategories.size > 0 || filterType !== "all" || selectedTrip !== null
  const activeCategory = selectedCategories.size === 1 ? Array.from(selectedCategories)[0] : null

  function CategoryTag({ category }: { category: string }) {
    const color = categoryColorMap[category] || "oklch(0.6 0.1 200)"
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs text-subtle"
        style={{ backgroundColor: `color-mix(in oklch, ${color} 14%, white)` }}
      >
        <span className="size-1.5 rounded-full" style={{ backgroundColor: color }} />
        {category}
      </span>
    )
  }

  function SignedAmount({ value, zeroAsDash = false }: { value: number; zeroAsDash?: boolean }) {
    if (value === 0 && zeroAsDash) return <span className="text-faint">—</span>
    if (value > 0) return <span className="text-emerald-600">+{formatAmount(value)}</span>
    if (value < 0) return <span className="text-red-600">−{formatAmount(Math.abs(value))}</span>
    return <span className="text-ink">{formatAmount(0)}</span>
  }

  const pill = (active: boolean) =>
    `h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3 text-[13px] font-medium ${
      active ? "border-ink bg-ink text-white" : "border-line bg-white text-subtle hover:border-rule"
    }`
  const divider = <span aria-hidden="true" className="mx-1 h-4 w-px shrink-0 bg-line" />

  return (
    <>
      {loading && (
        <div className="py-16 text-center">
          <div className="inline-block size-6 animate-spin rounded-full border-2 border-faint border-t-transparent" />
          <p className="mt-3 text-quiet">Loading expenses…</p>
        </div>
      )}

      {error && <p className="py-16 text-center text-red-600">{error}</p>}

      {!loading && !error && (
        <>
          {/* Overview: totals + by country on the left, by category on the right */}
          <div className="mt-8 flex flex-col gap-8 rounded-xl border border-line p-5 sm:p-6 lg:flex-row">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap gap-x-2 gap-y-1">
                <button
                  type="button"
                  onClick={() => setFilterType((prev) => (prev === "spent" ? "all" : "spent"))}
                  className={`cursor-pointer rounded-lg p-3 text-left ${filterType === "spent" ? "bg-tint" : "hover:bg-wash"} ${filterType === "earned" ? "opacity-40" : ""}`}
                >
                  <span className="block text-[13px] font-medium text-quiet">Spent</span>
                  <span className="mt-1 block text-[20px] font-semibold tracking-[-0.02em] tabular-nums">{formatAmount(overviewStats.total)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFilterType((prev) => (prev === "earned" ? "all" : "earned"))}
                  className={`cursor-pointer rounded-lg p-3 text-left ${filterType === "earned" ? "bg-tint" : "hover:bg-wash"} ${filterType === "spent" ? "opacity-40" : ""}`}
                >
                  <span className="block text-[13px] font-medium text-quiet">Earned</span>
                  <span className="mt-1 block text-[20px] font-semibold tracking-[-0.02em] text-emerald-600 tabular-nums">
                    +{formatAmount(overviewStats.totalEarned)}
                  </span>
                </button>
                <div className="p-3">
                  <span className="block text-[13px] font-medium text-quiet">Net</span>
                  <span
                    className={`mt-1 block text-[20px] font-semibold tracking-[-0.02em] tabular-nums ${overviewStats.net >= 0 ? "text-emerald-600" : "text-red-600"}`}
                  >
                    {overviewStats.net >= 0 ? "+" : "−"}
                    {formatAmount(Math.abs(overviewStats.net))}
                  </span>
                </div>
              </div>

              {overviewStats.byCountry.length > 0 && (
                <div className="mt-5 flex flex-col gap-1.5 border-t border-hairline pt-5">
                  {overviewStats.byCountry.map(([country, amount]) => {
                    const pct = overviewStats.total > 0 ? (amount / overviewStats.total) * 100 : 0
                    const active = selectedLocations.has(country)
                    return (
                      <button
                        type="button"
                        key={country}
                        onClick={() => toggleLocation(country)}
                        className={`group flex w-full cursor-pointer items-center gap-3 text-left ${selectedLocations.size > 0 && !active ? "opacity-40" : ""}`}
                      >
                        <span className="w-28 shrink-0 truncate text-[13px] text-subtle group-hover:text-ink">{country}</span>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-hairline">
                          <span className="block h-full rounded-full bg-ink" style={{ width: `${pct}%` }} />
                        </span>
                        <span className="w-20 shrink-0 text-right text-[13px] tabular-nums">{formatAmount(amount)}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-6 border-t border-hairline pt-6 lg:border-0 lg:border-l lg:pl-8 lg:pt-0">
              <div className="size-28 shrink-0 lg:size-32">
                <DonutChart
                  data={overviewStats.byCategory}
                  total={overviewStats.total}
                  colors={CATEGORY_COLORS}
                  onClickSegment={toggleCategory}
                  activeSegment={activeCategory}
                />
              </div>
              <div className="grid min-w-0 flex-1 grid-cols-1 gap-x-8 gap-y-1.5 sm:grid-cols-2 lg:flex-none lg:grid-cols-1">
                {overviewStats.byCategory.map(([cat, amount]) => {
                  const active = selectedCategories.has(cat)
                  return (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => toggleCategory(cat)}
                      className={`flex cursor-pointer items-center gap-2 text-left ${selectedCategories.size > 0 && !active ? "opacity-40" : ""}`}
                    >
                      <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: categoryColorMap[cat] }} />
                      <span className="min-w-0 flex-1 truncate text-[13px] text-subtle hover:text-ink lg:w-28 lg:flex-none">{cat}</span>
                      <span className="ml-auto shrink-0 text-[13px] tabular-nums">{formatAmount(amount)}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Filters: phones get one row that swipes sideways; desktop wraps */}
          <div className="mt-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [mask-image:linear-gradient(to_right,#000_85%,transparent)] md:overflow-visible md:[mask-image:none]">
            <div className="flex min-w-max items-center gap-1.5 py-0.5 md:min-w-0 md:flex-wrap md:gap-y-2">
              {TRIPS.map((trip) => {
                const active = selectedTrip === trip.id
                return (
                  <button
                    type="button"
                    key={trip.id}
                    onClick={() => toggleTrip(trip.id)}
                    title={`${formatDateFull(trip.start)} – ${formatDateFull(trip.end)}`}
                    className={pill(active)}
                  >
                    {trip.label} <span className={active ? "opacity-60" : "text-quiet"}>{trip.when}</span>
                  </button>
                )
              })}
              {divider}
              {filterType !== "all" && (
                <button type="button" onClick={() => setFilterType("all")} className={pill(true)}>
                  {filterType === "spent" ? "Spent" : "Earned"} ✕
                </button>
              )}
              {locations.map((loc) => (
                <button type="button" key={loc} onClick={() => toggleLocation(loc)} className={pill(selectedLocations.has(loc))}>
                  {loc}
                </button>
              ))}
              {locations.length > 0 && categories.length > 0 && divider}
              {categories.map((cat) => (
                <button type="button" key={cat} onClick={() => toggleCategory(cat)} className={pill(selectedCategories.has(cat))}>
                  {cat}
                </button>
              ))}
              {showingFiltered && (
                <>
                  {divider}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLocations(new Set())
                      setSelectedCategories(new Set())
                      setFilterType("all")
                      setSelectedTrip(null)
                    }}
                    className="h-8 shrink-0 cursor-pointer px-2 text-[13px] text-quiet hover:text-ink"
                  >
                    Clear
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Desktop table */}
          <div className="mt-4 hidden overflow-x-auto rounded-xl border border-line md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-wash">
                  {COLUMNS.map((col) => (
                    <th
                      key={col.key}
                      onClick={() => handleSort(col.key)}
                      className={`cursor-pointer select-none whitespace-nowrap px-4 py-2.5 text-xs font-medium text-quiet hover:text-ink ${
                        col.key === "price" ? "text-right" : "text-left"
                      }`}
                    >
                      {col.label}
                      {sortIndicator(col.key)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groups.map((g) => [
                  g.date !== null && (
                    <tr key={`day-${g.date}`} className="border-b border-hairline">
                      <td colSpan={3} className="px-4 pb-1.5 pt-5 text-[11px] font-semibold uppercase tracking-[0.15em] text-quiet">
                        {dayHeading(g.date)}
                        {g.places.length > 0 && <span className="font-normal normal-case tracking-normal text-quiet"> · {g.places.join(", ")}</span>}
                      </td>
                      <td className="px-4 pb-1.5 pt-5 text-right text-[12px] tabular-nums">
                        <SignedAmount value={g.net} />
                      </td>
                      <td />
                    </tr>
                  ),
                  ...g.items.map((exp) => (
                    <tr key={exp.id} className="border-b border-hairline hover:bg-wash">
                      <td className="px-4 py-2 font-medium text-ink">{exp.expense || "—"}</td>
                      <td className="whitespace-nowrap px-4 py-2 text-quiet">
                        {g.date !== null && !exp.dateEnd ? null : <ExpenseDateCell date={exp.date} dateEnd={exp.dateEnd} />}
                      </td>
                      <td className="px-4 py-2">{exp.category ? <CategoryTag category={exp.category} /> : "—"}</td>
                      <td className="whitespace-nowrap px-4 py-2 text-right tabular-nums">
                        <PriceCell exp={exp} />
                      </td>
                      <td className="px-4 py-2 text-quiet">{exp.location || "—"}</td>
                    </tr>
                  )),
                ])}
              </tbody>
              <tfoot>
                <tr className="border-t border-line bg-wash">
                  <td className="px-4 py-3 font-semibold" colSpan={3}>
                    {showingFiltered ? `Filtered (${filtered.length})` : `Total (${filtered.length})`}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums">
                    <SignedAmount value={filteredNet} />
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Phones: one card per day */}
          <div className="mt-4 flex flex-col gap-3 md:hidden">
            <div className="flex items-center gap-2 text-[13px] text-quiet">
              <span>Sort by</span>
              <select
                value={sortKey}
                onChange={(e) => {
                  setSortKey(e.target.value as SortKey)
                  setSortDirection(e.target.value === "date" ? "descending" : "ascending")
                }}
                className="h-8 rounded-lg border border-line bg-white px-2 text-ink"
              >
                {COLUMNS.map((col) => (
                  <option key={col.key} value={col.key}>
                    {col.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setSortDirection((d) => (d === "ascending" ? "descending" : "ascending"))}
                className="h-8 cursor-pointer rounded-lg border border-line px-2.5 text-ink hover:bg-tint"
              >
                {sortDirection === "ascending" ? "↑ Asc" : "↓ Desc"}
              </button>
            </div>

            {groups.map((g) => (
              <div key={g.date ?? "all"} className="rounded-xl border border-line">
                {g.date !== null && (
                  <div className="flex items-baseline justify-between gap-3 border-b border-hairline px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-quiet">
                    <span className="truncate">
                      {dayHeading(g.date)}
                      {g.places.length > 0 && <span className="font-normal normal-case tracking-normal text-quiet"> · {g.places.join(", ")}</span>}
                    </span>
                    <span className="shrink-0 text-[12px] tracking-normal tabular-nums">
                      <SignedAmount value={g.net} />
                    </span>
                  </div>
                )}
                <ul className="m-0 list-none divide-y divide-hairline p-0">
                  {g.items.map((exp) => (
                    <li key={exp.id} className="px-4 py-2.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="flex min-w-0 items-center gap-2 text-ink">
                          <span
                            className="size-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: categoryColorMap[exp.category] || "oklch(0.6 0.1 200)" }}
                            title={exp.category}
                          />
                          <span className="truncate">{exp.expense || "—"}</span>
                        </span>
                        <span className="shrink-0 tabular-nums">
                          <PriceCell exp={exp} />
                        </span>
                      </div>
                      {(g.date === null || exp.dateEnd || exp.notes) && (
                        <div className="mt-0.5 pl-3.5 text-xs text-quiet">
                          {(g.date === null || exp.dateEnd) && (
                            <span>
                              <ExpenseDateCell date={exp.date} dateEnd={exp.dateEnd} />
                              {g.date === null && exp.location && ` · ${exp.location}`}
                            </span>
                          )}
                          {exp.notes && <span className="block text-quiet">{exp.notes}</span>}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <div className="flex items-center justify-between border-t border-line pt-3">
              <span className="font-semibold">{showingFiltered ? `Filtered (${filtered.length})` : `Net (${filtered.length})`}</span>
              <span className="font-semibold tabular-nums">
                <SignedAmount value={filteredNet} />
              </span>
            </div>
          </div>
        </>
      )}
    </>
  )
}
