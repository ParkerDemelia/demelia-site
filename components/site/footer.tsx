import Link from "next/link"
import { PdMark } from "./pd-mark"
import { SOCIALS, eyebrow } from "./site-config"

// The pages the home page doesn't cover get the spotlight here; everything else is the small row at the bottom.
const MORE = [
  { href: "/gear", title: "Gear", note: "The travel and tech gear I actually use." },
  { href: "/archive", title: "Archive", note: "Everything I've made, newest first." },
  { href: "/expenses", title: "Expenses", note: "Every dollar of 2026, logged the day it happened." },
]

const NAV = [
  { href: "/work", label: "Work" },
  { href: "/journal", label: "Journal" },
  { href: "/media", label: "Media" },
  { href: "/travel", label: "Travel" },
  { href: "/journe", label: "JOURNE" },
]

const label = `m-0 text-[11px] text-quiet ${eyebrow}`

export function Footer() {
  return (
    <footer className="border-t border-line bg-wash">
      <div className="mx-auto max-w-[1120px] px-4 pb-8 pt-12 sm:px-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_2fr]">
          {/* who, and where to follow along */}
          <div>
            <Link href="/" className={`flex items-center gap-2.5 text-[13px] text-ink hover:text-subtle ${eyebrow}`}>
              <PdMark width={26} />
              Parker Demelia
            </Link>
            <p className="mt-3 max-w-[300px] text-[14px] text-subtle">Writer · Developer · Wanderer</p>

            <h2 className={`${label} mt-8`}>Follow along</h2>
            <ul className="mt-3 flex list-none flex-wrap gap-2 p-0">
              {SOCIALS.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-9 items-center rounded-full border border-line bg-white px-4 text-[13px] font-medium text-ink hover:border-rule hover:bg-tint"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* the pages home doesn't talk about */}
          <div>
            <h2 className={label}>More on the site</h2>
            <ul className="mt-3 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-3">
              {MORE.map((m) => (
                <li key={m.href}>
                  <Link
                    href={m.href}
                    className="group flex h-full flex-col gap-1.5 rounded-xl border border-line bg-white p-5 hover:border-rule"
                  >
                    <span className="text-[15px] font-semibold text-ink">{m.title}</span>
                    <span className="text-[13px] leading-relaxed text-quiet">{m.note}</span>
                    <span className="mt-auto pt-2 text-[13px] font-medium text-ink group-hover:text-subtle">Open →</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-line pt-6 text-[13px] text-quiet">
          <nav aria-label="Site" className="flex flex-wrap gap-x-5 gap-y-2">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="hover:text-ink">
                {n.label}
              </Link>
            ))}
          </nav>
          <span>© {new Date().getFullYear()} Parker Demelia</span>
        </div>
      </div>
    </footer>
  )
}
