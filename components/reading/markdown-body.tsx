import ReactMarkdown from "react-markdown"
import remarkBreaks from "remark-breaks"
import remarkGfm from "remark-gfm"
import { rewriteEmbeds } from "@/lib/vault"
import { spectral } from "./article"

// A markdown file in the same look as a post's body (used for content/writing-dump.md)
export function MarkdownBody({ children }: { children: string }) {
  return (
    <div className={`reading-body mt-8 border-t border-line pt-8 ${spectral.className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>{rewriteEmbeds(children)}</ReactMarkdown>
    </div>
  )
}
