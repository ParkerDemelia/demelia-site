import Link from "next/link"
import { eyebrow } from "./site-config"

// The top of every inner page (the Gear pattern): "← Home" (or the page it belongs to), a small spaced label, a real heading, one line under it.
export function PageHeader({
  label,
  title,
  back = "/",
  backLabel = "Home",
  children,
}: {
  label: string
  title: React.ReactNode
  back?: string
  backLabel?: string
  children?: React.ReactNode
}) {
  return (
    <div className="relative">
      <Link href={back} className="text-[13px] text-quiet hover:text-ink">
        ← {backLabel}
      </Link>
      <p className={`mt-8 text-[11px] text-quiet ${eyebrow}`}>{label}</p>
      <h1 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.02em] text-ink">{title}</h1>
      {children && <p className="mt-2 max-w-[560px] text-[17px] text-quiet">{children}</p>}
    </div>
  )
}
