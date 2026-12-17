# Admin dashboard + leaving Substack: plan

Written 2026-12-17. Nothing here is built yet.

## Goal

parkerdemelia.com becomes the home for the writing and the email list. A private `/admin` is where Parker writes, publishes, emails the list, uploads episodes and edits page copy. Substack stays as a **copy**: a post goes up on the site first, then gets pasted into Substack with a link back.

## Decisions so far

- **There are two kinds of writing.** The **Journal** is a dated stream, and essays go in it too. The **Shelf** holds fiction, shown as book spines. There's no separate Essays section.
- **101s / case studies are on hold.** Parker isn't sure "101" is the right form. The data model leaves room to add a third kind later.
- **Email goes through Resend.** Parker writes and sends each email himself. Publishing never sends anything automatically.
- **Admin is Parker only**, signed in with an emailed link.
- **Podcast:** transcripts and summaries aren't needed now.
- **Private entries:** maybe later. The model supports it from the start.
- **Style:** keep the site's look (Geist, uppercase spaced titles, gold accent) everywhere. Reading a piece and the emails get the Substack treatment (below).

## The Substack look, and where it goes

Parker's Substack theme uses:
- body text in **Spectral** (a serif) at 400 weight
- headings in a bold **system sans** (SF Pro)
- a single narrow column, about 680px
- large body text, around 19–20px with roughly 1.6 line height
- a byline row with avatar, name and date
- a lot of white space
- Substack's orange (#FF6719) as the accent

Where to use it:
1. **Single journal entry and fiction reading pages** (`/journal/<slug>`, `/shelf/<slug>`). Spectral body, bold sans title, a quiet grey subtitle and a byline row (avatar · Parker Demelia · date · minutes to read). The orange is swapped for the site's gold #C7861A. The site header and footer stay as they are, so the page still feels like the rest of the site.
2. **The journal stream** (`/journal`). The same type, one entry after another, each separated by its date. This reads like scrolling a Substack archive with every post expanded.
3. **The emails.** The same type in the email template (Spectral loads in most clients, with Georgia as the fallback), the same width and byline, and a "Read on parkerdemelia.com" link at the top.

All of it lives in one `.reading` style block, so it can be adjusted in one place.

## How it's built

### Storage
- **Neon Postgres** (Vercel Marketplace, free tier) holds posts, episode details and settings.
- **Vercel Blob** holds images and audio, and already holds the episodes.
- **Pages stay as markdown in `content/`** for now, because Obsidian and the JOURNE sync write there. Editing pages from `/admin` is the last phase; see open question 2.

### Tables

`posts`
| field | notes |
|---|---|
| id, slug | slug is unique within its kind |
| kind | `journal` \| `fiction` (later maybe others) |
| title, subtitle | |
| body_html | sanitized HTML from the editor or the Substack import |
| status | `draft` \| `scheduled` \| `published` \| `unlisted` (only people with the link) \| `private` (only Parker) |
| published_at, updated_at | published_at is the date shown, and can be set |
| series | e.g. "Habitat Highlights" |
| labels | text[], e.g. `essay`, `poem`, `trip-2026` |
| cover | Blob URL |
| spine | json for fiction: color, texture, height |
| parent_id | for chapters of a longer fiction work (later) |
| substack_url | the original or copied post, kept for redirects and reference |

`episodes`: blob path, title, date, notes, and later transcript and summary. This replaces how titles and dates are stored now, encoded in filenames plus `content/podcast.md`. Audio files stay where they are.

`emails`: the subject, the Resend broadcast id, and the post it was about (optional), so `/admin` can list what was sent and when.

Subscribers live **only in Resend**. There's no copy in our database.

### Admin sign-in
- `/admin/login` asks for an email. If it matches `ADMIN_EMAIL`, Resend sends a one-time link that expires in 15 minutes.
- Clicking it sets a signed, httpOnly session cookie that lasts 30 days (signed with `ADMIN_SECRET`).
- Middleware protects `/admin/**` and `/api/admin/**`. No auth library is needed.
- This replaces the `UPLOAD_PASSWORD` page at `/audio/upload`.

### Admin pages
- **Posts.** A list with filters (kind, status) and search, plus a "new journal entry" and "new fiction" button.
- **Editor.** A Tiptap rich-text editor. Images are pasted or dropped in and go to Blob. The side panel has kind, status, date, series, labels and the spine settings.
  - Drafts autosave.
  - "Preview" shows the actual reading page.
  - "Copy for Substack" puts clean HTML on the clipboard, ending with "Originally published at parkerdemelia.com/…".
- **Email.**
  - Writing an email: a composer (the same editor, so it uses the same email styling), with "Start from a post" to prefill it from a post.
  - Before sending: a "Send test to me" button, then "Send to list". The send creates a Resend broadcast.
  - After sending: a list of sent emails and the subscriber count.
- **Episodes.** Upload (moved over from `/audio/upload`), plus editing title, date and notes.
- **Pages** (last phase): edit about, home intro, gear and work copy.

### Public pages
- `/journal`: the stream, with full entries that keep loading as you scroll. There's a small filter for series and labels (e.g. "essays", "Habitat Highlights").
- `/journal/<slug>`: a single entry, with the next and previous entries.
- `/shelf`: fiction as book spines. Each spine shows the title running vertically, its own color, a height set by length, and the year. Clicking one goes straight to the text.
- `/shelf/<slug>`: the reading page, with chapters if there are any.
- `/blog` and `/blog/<slug>` permanently redirect to the new pages. The home page "Writing" section and `/archive` read from the database instead of the Substack feed.
- `/feed.xml`: RSS for the journal and the shelf.
- On each post page, the canonical URL becomes the site's own page, where it used to point at Substack.
- All new pages use the white theme (see the no-old-page-links rule). `/journal` and `/shelf` get linked from the home page and the header once they exist.

## Moving off Substack

### Posts (28)
A one-time import script:
1. Reads every post through the archive endpoint with its cursor, and the full text through `/api/v1/posts/<slug>`.
2. Copies each image into Blob, so nothing depends on substackcdn.
3. Saves each post with its original date and the suggested kind and labels below.
4. Writes everything as **draft-reviewed**, so Parker can approve the sort in `/admin` in one pass, then publish all.

Suggested sort:
- **Shelf (fiction):** *a foot in the door*.
- **Journal, labelled `poem` (Parker to confirm journal vs shelf):** *dos extranos*, *To the girl in seat 4B*.
- **Journal, labelled `essay`:** *the forks that fall*, *Bike Man Baptiste*, *dreams*, *all in*.
- **Journal, series "Habitat Highlights":** the six `habitat-highlights-*` posts.
- **Journal:** everything else (the Feb 2026 trip entries and the Oct 30 – Nov 23 2025 daily run).

### Subscribers (15)
1. Parker exports the CSV from Substack (Settings → Subscribers → Export).
2. It's imported into Resend as a "Newsletter" segment. The podcast list stays its own segment. That's 2 of the 3 segments on the free plan.
3. The Supascribe widget is replaced with the site's own form, posting to `/api/subscribe`, the same pattern as the audio signup.
4. A welcome email goes out on signup (optional).

### After the move
When pasting a post into Substack, choose **publish without sending email**. Otherwise anyone still subscribed on Substack gets it twice.

## Resend plan check (2026-12-17)
- **Free marketing:** 1,000 contacts, unlimited broadcast sends, 3 segments. No open or click stats.
- **Free transactional:** 3,000 a month and 100 a day. This covers sign-in links and the contact form.
- **Current use:** 1 contact, 1 segment, 2 of 3 domains.
- The next tier is $40/mo, at 5,000 contacts.

## Build order

Each phase is its own PR.

1. **Foundation.** Neon database, tables (Drizzle), admin sign-in, an empty `/admin`.
2. **Editor.** Post list, the Tiptap editor, image upload, preview, "Copy for Substack".
3. **Import.** The Substack import script, plus a review screen in `/admin` to confirm the sort.
4. **Reading pages.**
   - New pages: `/journal`, `/journal/<slug>`, `/shelf`, `/shelf/<slug>`, all in the Substack-style reading type.
   - Existing pages switched over: `/blog` redirects to the new pages, and the home page and `/archive` read from the database.
   - New feed: RSS.
5. **Email.** The site's own signup form, the subscriber import, the composer, test sends, broadcasts and the email template. Supascribe is removed. **4 and 5 ship together**, so signups never land on two different lists.
6. **Episodes in admin.** Built: `/admin/episodes` (upload, title, date, show notes, key takeaways, YouTube link, hide), free in-browser Whisper transcripts, public `/audio/<slug>` pages, notes in the podcast feed. `/audio/upload` redirects to the admin; `/audio` signups join the one Newsletter list. Also the **weekly email** (Modern Wisdom style): a note, this week's episode with takeaways and listen links, then new writing, started from `/admin/emails` or an episode.
7. **Pages.** Built: `/admin/pages` edits the markdown in `content/`; on the live site each save is a commit to main via `GITHUB_TOKEN` (Obsidian keeps working: pull to get the change).

Later, not planned yet:
- Episode summaries.
- The case-study / 101 idea.
- Reader-chosen topics.
- Private journal entries.

## Open questions for Parker

1. **The composer.** Built in `/admin/emails` (phase 5), as assumed. Resend's dashboard still works for one-offs.
2. **Pages.** Markdown in `content/`, edited from `/admin` with commits to GitHub (decided 2026-12-17).
3. **The shelf.** On the home page now, as spines above the journal list (decided 2026-12-17).
4. **The domain.** The two Resend domains are parkerdemelia.com and juegaespanol.com; parkerdemelia.com can send (its inbound MX record failed, which only matters for receiving). Emails come from `Parker Demelia <hello@parkerdemelia.com>`, replies go to Parker's own address; set `NEWSLETTER_FROM` on Vercel to change the sender.
