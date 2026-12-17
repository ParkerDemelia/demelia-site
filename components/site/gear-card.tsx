import type { GearItem } from "@/lib/gear"

// One product from content/gear.md: photo, sticker (FAVORITE, NEW…), name, why I use it. Opens the (affiliate) link.
// Used on /gear and in the home page's Gear section.
export function GearCard({ item }: { item: GearItem }) {
  return (
    <a href={item.href} target="_blank" rel="sponsored noopener noreferrer" className="group block min-w-0">
      <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-wash">
        {item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image} alt="" loading="lazy" className="size-full object-contain p-5 mix-blend-multiply transition-transform group-hover:scale-[1.03]" />
        ) : (
          <span className="text-[12px] text-faint">{item.name}</span>
        )}
        {item.tags[0] && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-white">
            {item.tags[0]}
          </span>
        )}
      </div>
      <p className="m-0 mt-2.5 text-[14px] font-medium leading-snug text-ink group-hover:text-subtle">{item.name}</p>
      {item.description && <p className="m-0 mt-0.5 line-clamp-2 text-[13px] text-quiet">{item.description}</p>}
      {(item.price || item.code) && (
        <p className="m-0 mt-1.5 flex flex-wrap gap-1.5 text-[12px]">
          {item.price && <span className="rounded-md bg-tint px-2 py-0.5 tabular-nums">{item.price}</span>}
          {item.code && <span className="rounded-md border border-dashed border-rule px-2 py-0.5 font-mono">code {item.code}</span>}
        </p>
      )}
    </a>
  )
}
