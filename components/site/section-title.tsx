import { eyebrow } from "./site-config"

export function SectionTitle({ as: Tag = "h2", className = "", children, id }: { as?: "h1" | "h2" | "h3"; className?: string; children: React.ReactNode; id?: string }) {
  return (
    <Tag id={id} className={`m-0 text-sm ${eyebrow} ${className}`}>
      {children}
    </Tag>
  )
}

// A grey box standing in for a photo or screenshot that hasn't been added yet.
export function Placeholder({ label, className = "" }: { label: string; className?: string }) {
  return <div className={`flex items-center justify-center text-xs text-quiet ${className}`}>{label}</div>
}
