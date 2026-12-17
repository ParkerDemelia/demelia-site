import { sql } from "drizzle-orm"
import { bigint, boolean, index, integer, jsonb, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core"

// The site's own content (see docs/admin-plan.md). After a change here: `pnpm db:generate`, then `pnpm db:migrate`.

// journal | fiction. Kept as text so a third kind can be added without a migration.
export type PostKind = "journal" | "fiction"
// draft: only in /admin · scheduled: goes live at published_at · published: public
// unlisted: public by link, left out of lists and feeds · private: only Parker, signed in
export type PostStatus = "draft" | "scheduled" | "published" | "unlisted" | "private"
export type Spine = { color?: string; texture?: string; height?: number }

export const posts = pgTable(
  "posts",
  {
    id: serial("id").primaryKey(),
    kind: text("kind").$type<PostKind>().notNull(),
    slug: text("slug").notNull(),
    title: text("title").notNull().default(""),
    subtitle: text("subtitle"),
    bodyHtml: text("body_html").notNull().default(""),
    status: text("status").$type<PostStatus>().notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }), // the date shown; settable
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    series: text("series"), // e.g. "Habitat Highlights"
    labels: text("labels").array().notNull().default(sql`'{}'::text[]`), // e.g. essay, poem
    cover: text("cover"), // Blob URL
    spine: jsonb("spine").$type<Spine>(), // fiction only
    parentId: integer("parent_id"), // a chapter's work (later)
    substackUrl: text("substack_url"),
  },
  (t) => [uniqueIndex("posts_kind_slug").on(t.kind, t.slug), index("posts_status_published").on(t.status, t.publishedAt)],
)

// Audio stays in Blob; this holds what used to be encoded in the filename and content/podcast.md.
// Podcast episodes. The audio file lives in Vercel Blob (blob_path / url); everything readers see about
// an episode lives here and is edited in /admin/episodes. Hidden episodes stay out of /audio and the feed.
export const episodes = pgTable("episodes", {
  id: serial("id").primaryKey(),
  blobPath: text("blob_path").notNull().unique(),
  url: text("url").notNull().default(""),
  size: bigint("size", { mode: "number" }).notNull().default(0),
  slug: text("slug").notNull().default(""),
  title: text("title").notNull(),
  date: timestamp("date", { withTimezone: true }).notNull(),
  notes: text("notes"),
  takeaways: text("takeaways"),
  youtubeUrl: text("youtube_url"),
  transcript: text("transcript"),
  summary: text("summary"),
  hidden: boolean("hidden").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

// Emails sent to the list. Subscribers themselves live only in Resend.
// Emails to the newsletter list, written in /admin/emails and sent as Resend broadcasts.
// A draft has no sent_at; post_id is set when the email was started from a post.
export const emails = pgTable("emails", {
  id: serial("id").primaryKey(),
  subject: text("subject").notNull().default(""),
  preview: text("preview"),
  bodyHtml: text("body_html").notNull().default(""),
  postId: integer("post_id"),
  resendBroadcastId: text("resend_broadcast_id"),
  recipients: integer("recipients"),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

// One-time sign-in links. Only the SHA-256 of the token is stored.
export const loginTokens = pgTable("login_tokens", {
  tokenHash: text("token_hash").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
})
