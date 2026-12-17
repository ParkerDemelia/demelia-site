import ReactMarkdown from "react-markdown"
import remarkBreaks from "remark-breaks"
import remarkGfm from "remark-gfm"
import { AgentPrompt } from "./agent-prompt"

// Obsidian-written markdown in the white theme: case studies (/work/<slug>) and the /journe story.
//   - single line breaks stay breaks, bare URLs become links (like Obsidian)
//   - ![[file|caption|400]] (already rewritten by lib/vault) → a rounded image, caption under it, capped at 400px
//   - images on consecutive lines sit side by side (they stack on phones)
//   - a ```agent fence → a copyable "send this to your agent" prompt
//   - [$2,000](#price) → a price chip; [x](#stat:totalmiles) → stats[totalmiles]
//   - links can be remapped (/build → #build on /journe)
type MdNode = { type: string; tagName?: string; value?: string; children?: MdNode[]; properties?: Record<string, unknown> }

export function Prose({
  children,
  stats = {},
  links = {},
  captionPrefix,
}: {
  children: string
  stats?: Record<string, string>
  links?: Record<string, string>
  captionPrefix?: RegExp // dropped from captions, e.g. /^stamp\s+/ for JOURNE's "photo.jpg|stamp made dinner"
}) {
  return (
    <div className="text-[16px] leading-[1.7] text-subtle">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        components={{
          h2: ({ children }) => <h2 className="mb-3 mt-10 text-xl font-semibold tracking-[-0.01em] text-ink">{children}</h2>,
          h3: ({ children }) => <h3 className="mb-2 mt-8 text-[17px] font-semibold text-ink">{children}</h3>,
          p: ({ node, children }) => {
            const kids = (node?.children as MdNode[] | undefined)?.filter((c) => !(c.type === "text" && !c.value?.trim())) ?? []
            const images = kids.filter((c) => c.type === "element" && c.tagName === "img").length
            if (images > 1 && kids.every((c) => c.type === "element" && (c.tagName === "img" || c.tagName === "br")))
              return (
                <div className="my-8 grid grid-cols-1 items-start gap-4 sm:grid-flow-col sm:auto-cols-fr [&>br]:hidden [&>span]:my-0">
                  {children}
                </div>
              )
            return <p className="mb-4 last:mb-0">{children}</p>
          },
          ul: ({ children }) => <ul className="mb-4 list-disc space-y-1 pl-5 marker:text-faint">{children}</ul>,
          ol: ({ children }) => <ol className="mb-4 list-decimal space-y-1 pl-5 marker:text-faint">{children}</ol>,
          blockquote: ({ children }) => <blockquote className="mb-4 border-l-2 border-line pl-4 text-quiet">{children}</blockquote>,
          code: ({ children }) => <code className="rounded bg-tint px-1 py-0.5 font-mono text-[13px] text-ink">{children}</code>,
          pre: ({ node, children }) => {
            const code = (node?.children as MdNode[] | undefined)?.[0]
            const lang = String((code?.properties?.className as string[] | undefined)?.[0] ?? "")
            if (lang === "language-agent") {
              const text = (code?.children ?? []).map((c) => (c.type === "text" ? c.value : "")).join("").trim()
              return <AgentPrompt text={text} />
            }
            return <pre className="mb-6 overflow-x-auto rounded-xl bg-wash p-4 [&_code]:bg-transparent [&_code]:p-0">{children}</pre>
          },
          img: ({ src, alt }) => {
            const url = typeof src === "string" ? src : undefined
            const width = Number(url?.match(/#w=(\d+)$/)?.[1]) || undefined
            const caption = captionPrefix ? alt?.replace(captionPrefix, "") : alt
            return (
              <span className="mx-auto my-8 block" style={width ? { maxWidth: width } : undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={caption ?? ""} loading="lazy" className="block w-full rounded-xl border border-line" />
                {caption && <span className="mt-2 block text-center text-[12px] text-faint">{caption}</span>}
              </span>
            )
          },
          strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
          a: ({ href = "", children }) => {
            if (href === "#price")
              return <span className="rounded-md bg-tint px-1.5 py-0.5 text-[14px] font-medium text-ink tabular-nums">{children}</span>
            if (href.startsWith("#stat:")) return <strong className="font-semibold text-ink">{stats[href.slice(6)] ?? children}</strong>
            if (href === "#stat-value") return <strong className="font-semibold text-ink">{children}</strong>
            const to = links[href] ?? href
            const external = /^https?:/.test(to)
            return (
              <a
                href={to}
                {...(external && { target: "_blank", rel: "noopener noreferrer" })}
                className="font-medium text-ink underline decoration-rule underline-offset-[3px] hover:decoration-ink"
              >
                {children}
              </a>
            )
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
