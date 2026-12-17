// "Copy for Claude": the prompt Parker pastes into claude.ai with the raw transcript, and the parser for the
// reply he pastes back. The reply comes in three marked parts so it can be split into the editor's fields.

export function claudePrompt(title: string, transcript: string) {
  return `You edit transcripts of my podcast for the episode's public page. Below is a raw machine transcript (Whisper) of the episode "${title}". Paragraphs start with a timestamp like [12:34].

Give me three things:

TRANSCRIPT: the same conversation, cleaned up to read well on a web page.
- Keep the conversational structure and my own voice, words and order. This is a transcript, not a rewrite or a summary: don't cut any idea, story, example or detail.
- Remove filler (um, uh, like, you know), false starts and stutters; fix punctuation, capitalisation and obvious mis-hearings. If you're unsure what a word was, keep it.
- Break it into short paragraphs at natural turns. Start each paragraph with the timestamp of where it begins in the original, in the same [m:ss] form.
- Where the topic clearly changes, add a short plain heading on its own line starting with "## ". Use only a few.
- Separate paragraphs and headings with one blank line. Plain text: no other markdown, no bold, no lists.

SUMMARY: exactly two sentences on what the episode is about, for someone deciding whether to listen. Plain and specific, no hype.

TAKEAWAYS: 3 to 6 key points, one short sentence each, specific to this episode.

Reply with exactly this layout and nothing before or after it (no code block):

=== SUMMARY ===
(the two sentences)

=== TAKEAWAYS ===
- (one point per line)

=== TRANSCRIPT ===
(the cleaned transcript)

<transcript>
${transcript.trim()}
</transcript>`
}

export type ClaudeReply = { summary: string; takeaways: string; transcript: string }

// Splits a pasted reply on its "=== NAME ===" markers. Returns null if a part is missing.
export function parseClaudeReply(text: string): ClaudeReply | null {
  const clean = text.replace(/^```\w*\n?|```\s*$/g, "")
  const part = (name: string) => {
    const m = clean.match(new RegExp(`===\\s*${name}\\s*===\\s*\\n([\\s\\S]*?)(?=\\n===\\s*[A-Z]+\\s*===|$)`, "i"))
    return m ? m[1].trim() : null
  }
  const summary = part("SUMMARY")
  const takeaways = part("TAKEAWAYS")
  const transcript = part("TRANSCRIPT")
  if (summary == null || takeaways == null || !transcript) return null
  return {
    summary,
    takeaways: takeaways
      .split("\n")
      .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
      .filter(Boolean)
      .join("\n"),
    transcript,
  }
}
