import { existsSync, readdirSync, readFileSync, writeFileSync } from "fs"
import { join } from "path"
import matter from "gray-matter"

// Page copy lives as markdown in content/ (the same files Obsidian edits). /admin/pages edits them:
//  - on the live site (GITHUB_TOKEN set), reads come from GitHub and each save is a commit to main, so
//    Vercel redeploys with the change (about a minute) and the files stay the ones Obsidian has;
//  - in local dev (no token), it reads and writes the files on disk.
// GITHUB_TOKEN: a fine-grained token for this one repository with "Contents: read and write".
const REPO = process.env.GITHUB_REPO ?? "ParkerDemelia/demelia-site"
const BRANCH = process.env.GITHUB_BRANCH ?? "main"
const token = () => process.env.GITHUB_TOKEN
export const viaGitHub = () => Boolean(token())
// On Vercel the files on disk are read-only (and may not be bundled), so editing needs the token there
export const needsToken = () => !viaGitHub() && Boolean(process.env.VERCEL)
export const TOKEN_HELP =
  "Page editing needs a GITHUB_TOKEN on Vercel: a fine-grained GitHub token for ParkerDemelia/demelia-site with Contents: read and write. Add it in the Vercel project's environment variables and redeploy."

// content/<file>.md or content/<folder>/<file>.md; nothing outside content/, no attachments
export const isPagePath = (p: string) => /^content\/(?:[^/]+\/)?[^/]+\.md$/.test(p) && !p.includes("..") && !p.includes("/attachments/")

// Which page each file feeds, for the "View page" link
export function pageUrl(path: string) {
  const name = path.replace(/^content\//, "").replace(/\.md$/, "")
  const top: Record<string, string> = {
    about: "/",
    backpacking: "/travel",
    currently: "/",
    "writing-dump": "/journal/writing-dump",
    build: "/journe#build",
    gear: "/gear",
    journe: "/journe",
    podcast: "/audio",
    travel: "/travel",
    work: "/work",
  }
  if (top[name]) return top[name]
  if (name.startsWith("clients/")) return "/work"
  if (name.startsWith("work/")) return "/work"
  return null
}

async function gh(path: string, init?: RequestInit) {
  const res = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token()}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
    },
    cache: "no-store",
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.message ?? `GitHub ${res.status}`), { status: res.status })
  return data
}

const encodePath = (p: string) => p.split("/").map(encodeURIComponent).join("/")

export async function listPages(): Promise<string[]> {
  if (needsToken()) throw new Error(TOKEN_HELP)
  if (viaGitHub()) {
    const tree = await gh(`/git/trees/${BRANCH}?recursive=1`)
    return (tree.tree as { path: string; type: string }[]).filter((t) => t.type === "blob" && isPagePath(t.path)).map((t) => t.path).sort()
  }
  const root = join(process.cwd(), "content")
  const out: string[] = []
  for (const e of readdirSync(root, { withFileTypes: true })) {
    if (e.isFile() && e.name.endsWith(".md")) out.push(`content/${e.name}`)
    else if (e.isDirectory() && e.name !== "attachments")
      for (const f of readdirSync(join(root, e.name))) if (f.endsWith(".md")) out.push(`content/${e.name}/${f}`)
  }
  return out.filter(isPagePath).sort()
}

// The file's text, and the version it was read at (GitHub's blob sha; "" locally)
export async function readPage(path: string): Promise<{ text: string; sha: string } | null> {
  if (!isPagePath(path)) return null
  if (needsToken()) throw new Error(TOKEN_HELP)
  if (viaGitHub()) {
    try {
      const f = await gh(`/contents/${encodePath(path)}?ref=${BRANCH}`)
      return { text: Buffer.from(f.content, "base64").toString("utf8"), sha: f.sha }
    } catch (e) {
      if ((e as { status?: number }).status === 404) return null
      throw e
    }
  }
  const p = join(process.cwd(), path)
  return existsSync(p) ? { text: readFileSync(p, "utf8"), sha: "" } : null
}

// Throws with a readable message if the frontmatter wouldn't parse (the page would break)
export function checkPage(text: string) {
  try {
    matter(text)
  } catch (e) {
    throw Object.assign(new Error(`The frontmatter (between the --- lines) doesn't parse: ${(e as Error).message.split("\n")[0]}`), { status: 400 })
  }
}

// Saves the file. On GitHub, sha must be the version the editor started from: if the file changed since
// (Obsidian, another tab), GitHub refuses and nothing is overwritten.
export async function writePage(path: string, text: string, sha: string) {
  if (!isPagePath(path)) throw new Error("Not a page file")
  if (needsToken()) throw Object.assign(new Error(TOKEN_HELP), { status: 400 })
  checkPage(text)
  if (viaGitHub()) {
    const res = await gh(`/contents/${encodePath(path)}`, {
      method: "PUT",
      body: JSON.stringify({
        message: `Edit ${path.replace(/^content\//, "")} from /admin`,
        content: Buffer.from(text, "utf8").toString("base64"),
        sha,
        branch: BRANCH,
      }),
    })
    return { sha: res.content.sha as string, commit: res.commit.html_url as string }
  }
  writeFileSync(join(process.cwd(), path), text)
  return { sha: "", commit: null }
}
