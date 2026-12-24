"use client"

import { useEffect, useRef, useState } from "react"

// Sticky index of titles beside a long scroll (/journal). The section whose top has passed 35% of the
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

  // The list can be longer than the screen (sideways on phones, down on desktop): keep the active title
  // centred in it. Only the list scrolls (not scrollIntoView, which would also move the page).
  useEffect(() => {
    const row = nav.current
    const link = row?.querySelector<HTMLElement>('[aria-current="true"]')
    if (!row || !link) return
    row.scrollTo({
      left: link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2,
      top: link.offsetTop - (row.clientHeight - link.offsetHeight) / 2,
      behavior: "smooth",
    })
  }, [active])

  return (
    <nav
      ref={nav}
      aria-label="Posts"
      className="sticky top-0 z-10 -mx-4 basis-[calc(100%+2rem)] self-start overflow-x-auto border-b border-line bg-white px-4 py-3 [scrollbar-width:none] min-[761px]:mx-0 min-[761px]:max-h-screen min-[761px]:shrink-0 min-[761px]:basis-[200px] min-[761px]:overflow-y-auto min-[761px]:border-0 min-[761px]:px-0 min-[761px]:py-10 [&::-webkit-scrollbar]:hidden"
    >
      <ol className="m-0 flex list-none gap-5 whitespace-nowrap p-0 text-[13px] min-[761px]:flex-col min-[761px]:gap-2 min-[761px]:whitespace-normal">
        {sections.map(({ id, label }) => {
          const on = id === active
          return (
            <li key={id}>
              <a
                href={`#${id}`}
                onClick={() => setActive(id)}
                aria-current={on ? "true" : undefined}
                className={`flex items-center gap-2 ${on ? "font-bold text-ink" : "font-medium text-quiet hover:text-subtle"}`}
              >
                <span className={`size-1.5 flex-none rounded-full ${on ? "bg-gold" : ""}`} />
                {label}
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
