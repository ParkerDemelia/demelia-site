import Link from "next/link"
import { PdMark } from "./pd-mark"
import { eyebrow } from "./site-config"

const NAV = [
  { label: "Work", href: "/work" },
  { label: "Journal", href: "/journal" },
  { label: "Shelf", href: "/shelf" },
  { label: "Archive", href: "/archive" },
] as const

export function Header({ active }: { active?: (typeof NAV)[number]["label"] }) {
  return (
    <header className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-10">
      <Link href="/" className={`flex items-center gap-2.5 text-[13px] text-ink hover:text-subtle ${eyebrow}`}>
        <PdMark width={22} />
        Parker Demelia
      </Link>
      <nav aria-label="Primary" className="flex gap-6 text-sm text-subtle">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active === n.label ? "page" : undefined}
            className={active === n.label ? "font-medium text-ink" : "hover:text-ink"}
          >
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  )
}
