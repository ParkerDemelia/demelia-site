import Link from "next/link"
import { PdMark } from "./pd-mark"
import { SOCIALS, eyebrow } from "./site-config"

// Only the pages the header doesn't already link to
const NAV = [
  { href: "/archive", label: "Archive" },
  { href: "/journe", label: "Journe" },
  { href: "/gear", label: "Gear" },
  { href: "/expenses", label: "Expenses" },
  { href: "/audio", label: "Podcast" },
]

export function Footer() {
  return (
    <footer className="border-t border-line bg-wash">
      <div className="mx-auto max-w-[1120px] px-4 pb-8 pt-12 sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
          <div>
            <Link href="/" className={`flex items-center gap-2.5 text-[13px] text-ink hover:text-subtle ${eyebrow}`}>
              <PdMark width={26} />
              Parker Demelia
            </Link>
            <p className="mt-3 text-[14px] text-subtle">Writer · Developer · Wanderer</p>
          </div>

          <div>
            <h2 className={`m-0 text-[11px] text-quiet ${eyebrow}`}>Follow along</h2>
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
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-line pt-6 text-[13px] text-quiet">
          <nav aria-label="Site" className="flex flex-wrap gap-x-5 gap-y-2">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="hover:text-ink">
                {n.label}
              </Link>
            ))}
          </nav>
          <span>Parker Demelia</span>
        </div>
      </div>
    </footer>
  )
}
