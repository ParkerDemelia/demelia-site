"use client"

import { useState } from "react"
import type { ArchiveItem, ArchiveType } from "@/lib/archive"

const TABS: [string, ArchiveType | null][] = [
  ["All", null],
  ["Writing", "Writing"],
  ["Videos", "Video"],
  ["Podcast", "Podcast"],
  ["Projects", "Project"],
]

// Types stay grey (the site keeps one accent, gold): a small dot of its own shade tells them apart,
// on the filter tab and on the chip in the list.
const DOTS: Record<ArchiveType, string> = {
  Writing: "bg-ink",
  Video: "bg-subtle",
  Podcast: "bg-quiet",
  Project: "bg-rule",
}

export function ArchiveList({ items }: { items: ArchiveItem[] }) {
  const [filter, setFilter] = useState("All")
  const type = TABS.find(([label]) => label === filter)?.[1] ?? null
  const shown = type ? items.filter((i) => i.type === type) : items

  return (
    <>
      <div role="group" aria-label="Filter by type" className="mt-7 flex flex-wrap gap-1.5">
        {TABS.map(([label, t]) => {
          const on = label === filter
          const count = t ? items.filter((i) => i.type === t).length : items.length
          return (
            <button
              key={label}
              type="button"
              aria-pressed={on}
              onClick={() => setFilter(label)}
              className={`h-8 cursor-pointer rounded-full border px-3 text-[13px] font-medium ${
                on ? "border-ink bg-ink text-white" : "border-line bg-white text-subtle hover:border-rule"
              }`}
            >
              {t && <span aria-hidden="true" className={`mr-1.5 inline-block size-1.5 rounded-full align-middle ${DOTS[t]}`} />}
              {label} <span className={on ? "opacity-60" : "text-quiet"}>{count}</span>
            </button>
          )
        })}
      </div>

      <ul className="mt-6 list-none border-t border-line p-0">
        {shown.map((item) => (
          <li key={`${item.type}-${item.date}-${item.title}`}>
            {item.href ? (
              <a
                href={item.href}
                {...(item.href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
                className="group flex items-baseline justify-between gap-4 border-b border-hairline py-3.5"
              >
                <Row item={item} />
              </a>
            ) : (
              <div className="flex items-baseline justify-between gap-4 border-b border-hairline py-3.5">
                <Row item={item} />
              </div>
            )}
          </li>
        ))}
        {shown.length === 0 && <li className="py-6 text-quiet">Nothing here yet.</li>}
      </ul>
    </>
  )
}

function Row({ item }: { item: ArchiveItem }) {
  return (
    <>
      <span className={`text-[15px] font-medium text-ink ${item.href ? "group-hover:text-subtle" : ""}`}>{item.title}</span>
      <span className="flex flex-none items-baseline gap-3">
        {item.date && <span className="hidden text-xs text-quiet tabular-nums sm:inline">{item.dateLabel}</span>}
        <span className="flex items-center gap-1.5 rounded-md bg-tint px-2 py-0.5 text-xs font-medium text-subtle">
          <span aria-hidden="true" className={`size-1.5 rounded-full ${DOTS[item.type]}`} />
          {item.type}
        </span>
      </span>
    </>
  )
}
