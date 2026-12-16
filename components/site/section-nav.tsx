"use client"

import { useEffect, useRef, useState } from "react"

// Sticky index beside the home page sections. The section whose top has passed 35% of the
// viewport is "in view": bold with the gold dot. On phones it's a horizontal row pinned to the top.
export function SectionNav({ sections }: { sections: { id: string; label: string }[] }) {
  const [active, setActive] = useState(sections[0]?.id)
  const nav = useRef<HTMLElement>(null)

  useEffect(() => {
    const onScroll = () => {
      const line = window.innerHeight * 0.35
      let current = sections[0]?.id
      for (const { id } of sections) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= line) current = id
      }
      setActive(current)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [sections])

  // On phones the row scrolls sideways: keep the active section centred in it. Only the row
  // scrolls (not scrollIntoView, which would also move the page). Does nothing on desktop.
  useEffect(() => {
    const row = nav.current
    const link = row?.querySelector<HTMLElement>('[aria-current="true"]')
    if (!row || !link || row.scrollWidth <= row.clientWidth) return
    const left = link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2
    row.scrollTo({ left: Math.max(0, left), behavior: "smooth" })
  }, [active])

  return (
    <nav
      ref={nav}
      aria-label="Sections"
      className="sticky top-0 z-10 -mx-4 basis-full self-start overflow-x-auto border-b border-line bg-white px-4 py-3 min-[761px]:mx-0 min-[761px]:max-w-[170px] min-[761px]:shrink-0 min-[761px]:grow min-[761px]:basis-[160px] min-[761px]:overflow-visible min-[761px]:border-0 min-[761px]:bg-transparent min-[761px]:px-0 min-[761px]:pb-0 min-[761px]:pt-16"
    >
      <ol className="m-0 flex list-none gap-5 whitespace-nowrap p-0 text-[11px] font-semibold uppercase tracking-[0.25em] min-[761px]:flex-col min-[761px]:gap-3">
        {sections.map(({ id, label }) => {
          const on = id === active
          return (
            <li key={id}>
              <a
                href={`#${id}`}
                onClick={() => setActive(id)}
                aria-current={on ? "true" : undefined}
                className={`flex items-center gap-2 ${on ? "font-bold text-ink" : "font-medium text-faint hover:text-subtle"}`}
              >
                <span className={`size-1.5 rounded-full ${on ? "bg-gold" : ""}`} />
                {label}
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
