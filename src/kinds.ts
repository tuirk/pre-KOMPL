// The kind list: one format value per save, answering only "what format is this?".
// 21 values, each with a "for" and a "not for" scope note (PRD Amendment 1 Change 1,
// Amendment 2 Change 3; decision record docs/decisions/kind-list-format-only.md).
// The code, the person (`pre-kompl kinds`) and the agent (`pre-kompl kinds --json`)
// all read this one list.

export const KINDS = [
  { value: "video", for: "One video, on any site", notFor: "A channel (profile), a playlist (video-playlist)" },
  { value: "video-playlist", for: "An ordered list of videos or episodes", notFor: "A channel (profile)" },
  { value: "profile", for: "A person's or organisation's page on a platform: a YouTube channel, a GitHub account, an X profile, a Medium author page, a link-in-bio page", notFor: "A company's own site (website) or product (tool)" },
  { value: "repository", for: "A code repository on GitHub, GitLab or a similar code host", notFor: "A Hugging Face model or dataset; a project's own site" },
  { value: "social-post", for: "A short post on a social platform: X, Bluesky, Mastodon, Threads, LinkedIn", notFor: "A forum thread (forum-post), a blog post (blog-post)" },
  { value: "article", for: "A news, magazine or reference article from a publisher, including an encyclopedia entry", notFor: "A personal or company blog (blog-post); research (paper)" },
  { value: "blog-post", for: "A post on a blog or newsletter, including a company's own blog", notFor: "A news outlet (article); a product page (tool)" },
  { value: "paper", for: "A research paper, preprint or thesis", notFor: "An article or post about a paper" },
  { value: "docs", for: "Documentation, guides, tutorials and manuals for using something", notFor: "A course with lessons (course); a how-to post on a blog (blog-post)" },
  { value: "course", for: "A course or programme with lessons or modules", notFor: "A single tutorial (docs); one lecture video (video)" },
  { value: "forum-post", for: "A forum thread, a Q&A question or a community board", notFor: "A social post; comments under a blog post" },
  { value: "tool", for: "A page of a software or online product that you use: sign-in, pricing, dashboard, app, download and product pages, and Hugging Face Spaces", notFor: "The tool's blog, docs or code; a site's front page (website); physical goods (webpage)" },
  { value: "website", for: "A whole site, saved by its front page. It is assigned by the shape of the address, not by reading the site, so it can hold publications, shops, forums and tools alike", notFor: "Any deeper page whose format a rule knows" },
  { value: "webpage", for: "An ordinary web page whose format no rule has identified yet", notFor: "A front page (website); a page a rule knows" },
  { value: "model", for: "A page for one AI model", notFor: "The model's paper (paper) or code (repository)" },
  { value: "dataset", for: "A page for one dataset", notFor: "A dashboard over data (tool)" },
  { value: "document", for: "A file rather than a web page (a PDF, a slide deck, an office file), used only when no other format is known", notFor: "A file whose format is known, such as a research paper as a PDF (paper)" },
  { value: "image", for: "A picture, photo, diagram or infographic, as a file or an image page", notFor: "A video (video); a document file (document)" },
  { value: "audio", for: "A podcast episode, a podcast show page or an audio recording", notFor: "A video (video)" },
  { value: "book", for: "A book or e-book: its publisher, library or catalogue page, or the file", notFor: "An online shop's product page; a paper (paper)" },
  { value: "other", for: "Judged, and nothing above fits", notFor: "A save no rule is sure about (webpage)" },
] as const;

export type Kind = (typeof KINDS)[number]["value"];

// Old kind names, kept for one release (PRD FR-18): `reclassify` renames rows that
// still carry them, and the search `--kind` filter accepts them. Remove with FU-010.
// `paywalled` and `gist-stub` are removals, not renames, so they are not in this map.
export const OLD_KIND_NAMES: Readonly<Record<string, Kind>> = {
  "creator-page": "profile",
  "github-creator-page": "profile",
  "github-repo": "repository",
  "tweet": "social-post",
};

// Expands a --kind filter so old and new names match the same saves, before and
// after a re-sort: each requested name becomes its current name plus every old
// name that maps to it.
export function expandKindFilter(kinds: string[]): string[] {
  const out = new Set<string>();
  for (const name of kinds) {
    const current = OLD_KIND_NAMES[name] ?? name;
    out.add(current);
    for (const [oldName, newName] of Object.entries(OLD_KIND_NAMES)) {
      if (newName === current) out.add(oldName);
    }
  }
  return [...out];
}

// `pre-kompl kinds [--json]`: no database access, works without a catalog.
export function cmdKinds(opts: { json?: boolean } = {}): void {
  if (opts.json) {
    console.log(JSON.stringify({
      kinds: KINDS.map((k) => ({ value: k.value, for: k.for, not_for: k.notFor })),
      old_names: OLD_KIND_NAMES,
    }, null, 2));
    return;
  }
  for (const k of KINDS) {
    console.log(k.value);
    console.log(`  For: ${k.for}`);
    console.log(`  Not for: ${k.notFor}`);
  }
  const aliases = Object.entries(OLD_KIND_NAMES).map(([o, n]) => `${o} -> ${n}`).join(", ");
  console.log(`\nOld names still accepted by --kind for one release: ${aliases}`);
}
