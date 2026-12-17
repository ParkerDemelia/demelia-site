import Link from "next/link"
import { listPages, pageUrl, viaGitHub } from "@/lib/admin/pages"

export const dynamic = "force-dynamic"

const label = (p: string) => p.replace(/^content\//, "").replace(/\.md$/, "")

export default async function PagesPage() {
  let files: string[] = []
  let error = ""
  try {
    files = await listPages()
  } catch (e) {
    error = (e as Error).message
  }
  const groups = new Map<string, string[]>()
  for (const f of files) {
    const rest = f.replace(/^content\//, "")
    const g = rest.includes("/") ? rest.split("/")[0] : "Pages"
    groups.set(g, [...(groups.get(g) ?? []), f])
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-lg font-semibold">Pages</h1>
        <p className="mt-1 max-w-xl text-sm text-neutral-500">
          The site&apos;s copy, as the markdown files in <code>content/</code> (the same ones Obsidian edits).{" "}
          {viaGitHub()
            ? "Saving commits the file to GitHub; the site updates about a minute later. Pull in Obsidian to get the change there."
            : "GITHUB_TOKEN isn't set here, so saving writes the file on this computer."}
        </p>
      </div>
      {error && <p className="max-w-xl text-sm text-red-600">{error}</p>}
      {[...groups].map(([g, list]) => (
        <section key={g}>
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">{g}</h2>
          <ul className="mt-2 divide-y divide-neutral-100 border-y border-neutral-200">
            {list.map((f) => (
              <li key={f}>
                <Link href={`/admin/pages/${f.replace(/^content\//, "").split("/").map(encodeURIComponent).join("/")}`} className="flex items-baseline justify-between gap-4 py-2.5 hover:bg-neutral-50">
                  <span className="font-medium">{label(f).replace(/^[^/]+\//, "")}</span>
                  <span className="text-xs text-neutral-400">{pageUrl(f) ?? ""}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
