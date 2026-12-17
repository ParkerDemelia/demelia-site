import Link from "next/link"
import { Spectral } from "next/font/google"
import { cn } from "@/lib/utils"

// The Substack-style reading look (Spectral body, bold sans title, narrow column), used by the admin
// preview, /journal and /shelf. Styles: .reading in app/globals.css.
export const spectral = Spectral({ subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"], display: "swap" })

const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })

export function readingMinutes(html: string) {
  const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 230))
}

export function ReadingArticle({
  title,
  subtitle,
  bodyHtml,
  date,
  className,
  href,
  heading: Heading = "h1",
  tags,
}: {
  title: string
  /** in a list of posts: the title links to the post, and it's an h2 */
  href?: string
  heading?: "h1" | "h2"
  /** series and labels, shown small above the title */
  tags?: string[]
  subtitle?: string | null
  bodyHtml: string
  date?: Date | null
  className?: string
}) {
  return (
    <article className={cn("reading mx-auto w-full max-w-[680px]", className)}>
      {tags && tags.length > 0 && <p className="reading-tags">{tags.join(" · ")}</p>}
      <Heading className="reading-title">{href ? <Link href={href} className="hover:text-neutral-600">{title || "Untitled"}</Link> : title || "Untitled"}</Heading>
      {subtitle && <p className="reading-subtitle">{subtitle}</p>}
      <div className="reading-byline">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/portrait.png" alt="" className="size-9 rounded-full object-cover" />
        <div>
          <p className="font-medium text-neutral-950">Parker Demelia</p>
          <p>
            {date ? fmt(date) : "Not published"} · {readingMinutes(bodyHtml)} min read
          </p>
        </div>
      </div>
      <div className={cn("reading-body", spectral.className)} dangerouslySetInnerHTML={{ __html: bodyHtml }} />
    </article>
  )
}
