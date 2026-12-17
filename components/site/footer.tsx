import Link from "next/link"
import { PODCAST_URL, SOCIALS, eyebrow } from "./site-config"

const link = "text-quiet hover:text-ink"

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-start justify-between gap-x-8 gap-y-5 px-4 py-7 text-[13px] text-quiet sm:px-10">
        <span className={`text-[11px] text-ink ${eyebrow}`}>Parker Demelia</span>
        <nav aria-label="Site" className="flex flex-col gap-2">
          <Link href="/work" className={link}>Work</Link>
          <Link href="/journal" className={link}>Journal</Link>
          <Link href="/shelf" className={link}>Shelf</Link>
          <Link href="/archive" className={link}>Archive</Link>
          <a href={PODCAST_URL} className={link}>Podcast</a>
          <Link href="/journe" className={link}>JOURNE</Link>
          <Link href="/gear" className={link}>Gear</Link>
          <Link href="/expenses" className={link}>Expenses</Link>
        </nav>
        <nav aria-label="Social" className="flex flex-col gap-2">
          {SOCIALS.map((s) => (
            <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className={link}>
              {s.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  )
}
