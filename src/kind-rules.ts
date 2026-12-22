// Kind rules for web saves: one pure function of the save's canonical address and
// the page labels stored with it.
//
// The order is fixed (PRD Amendment 2 Change 3, FR-1 amended; decision record
// docs/decisions/kind-rule-order.md) and the first sure answer wins:
//   1. file type (the address ends in a file extension whose format is plain)
//   2. known site (a widely known platform whose address shape names the format)
//   3. the page's own label (stored og:type / JSON-LD types that name a format)
//   4. a document file with no other answer -> `document`
//   5. address shape (local host, front page, /docs/, /blog/, /pricing ...)
//   6. nothing sure -> `webpage`, the honest "not identified yet"
// `other` is reserved for saves judged to fit no value: local and private-network
// hosts, and archive, installer and feed files.
//
// Ingest and `reclassify` both call kindForWebSave, so a re-sort always agrees with
// ingest and never needs the network. A rule that is not sure returns null, so the
// save falls through to the next step: a sure-but-wrong kind is worse than `webpage`
// (precision over coverage, RA-4). Known sites must be widely known public platforms
// for any user, never a host taken from one person's catalog (RA-1, NFR-4).

import type { Kind } from "./kinds.js";

export interface WebSaveFacts {
  // The canonical address (canonicalizeWeb output) and the page labels stored in
  // the save's payload, so ingest and re-sort read the same facts. Saves stored
  // before labels were kept have none, and step 3 stays silent for them.
  url: string;
  labels?: PageLabels;
}

// The page's own type labels, as og-peek read them at ingest. Stored under
// `page_labels` in a web save's source_payload_json, so a later change to the
// label rules re-sorts saves with no fetch.
export interface PageLabels {
  og_type: string | null;
  json_ld_types: string[];
}

// Reads `page_labels` from a stored payload. A missing key, bad JSON or a wrong
// shape gives undefined (no labels), never a guess.
export function pageLabelsFromPayload(json: string | null): PageLabels | undefined {
  if (!json) return undefined;
  let payload: unknown;
  try { payload = JSON.parse(json); } catch { return undefined; }
  const p = (payload as Record<string, unknown> | null)?.page_labels as Record<string, unknown> | undefined;
  if (!p || typeof p !== "object" || !Array.isArray(p.json_ld_types)) return undefined;
  if (p.og_type !== null && typeof p.og_type !== "string") return undefined;
  return { og_type: p.og_type, json_ld_types: p.json_ld_types.filter((t): t is string => typeof t === "string") };
}

interface Addr {
  host: string;      // lower-cased, without "www."
  labels: string[];  // host split on "."
  s: string[];       // path segments, decoded and lower-cased
  rest: string[];    // s without a leading locale segment ("/en-us/app/x" -> app, x)
  query: string;     // "?id=1" or ""
  ext: string | null;
}

type Rule = (a: Addr) => Kind | null;

export function kindForWebSave(save: WebSaveFacts): Kind {
  const a = parseAddress(save.url);
  // An address we can't read as an http(s) page is judged: it is not a web page.
  if (!a) return "other";
  const file = fileKind(a.ext);
  if (file) return file;
  const site = knownSiteKind(a);
  if (site) return site;
  const label = labelKind(a, save.labels);
  if (label) return label;
  // A file's folders name the site section, not the file's format, so a document
  // file skips the address-shape step.
  if (a.ext && DOCUMENT_EXT.has(a.ext)) return "document";
  return shapeKind(a) ?? "webpage";
}

const LOCALE = /^[a-z]{2}(?:[-_](?:[a-z]{2}|\d{3}))?$/;

function parseAddress(url: string): Addr | null {
  let u: URL;
  try { u = new URL(url); } catch { return null; }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  const s = u.pathname.split("/").filter(Boolean).map(decodeSegment);
  const last = s[s.length - 1] ?? "";
  const dot = last.lastIndexOf(".");
  const ext = dot > 0 && dot < last.length - 1 ? last.slice(dot + 1) : null;
  const rest = s.length > 0 && LOCALE.test(s[0]) ? s.slice(1) : s;
  return { host, labels: host.split("."), s, rest, query: u.search, ext };
}

function decodeSegment(seg: string): string {
  try { return decodeURIComponent(seg).toLowerCase(); } catch { return seg.toLowerCase(); }
}

// ── 1. File type ─────────────────────────────────────────────────────────
// A plain media or e-book file is that format wherever it lives. Archives,
// installers, disk images and feeds are judged `other`: a file that is none of
// the formats. Document files are not a sure answer (a PDF can be a paper), so
// they wait for the known-site and label steps.
const FILE_EXT: ReadonlyArray<[Kind, string]> = [
  ["image", "png jpg jpeg gif webp svg avif bmp tif tiff heic"],
  ["video", "mp4 webm mov m4v mkv avi"],
  ["audio", "mp3 m4a wav ogg oga opus flac aac"],
  ["book", "epub mobi azw azw3 fb2"],
  ["other", "zip tar gz tgz 7z rar exe msi dmg pkg deb rpm apk appimage iso rss atom"],
];
const EXT_KIND = new Map<string, Kind>(FILE_EXT.flatMap(([k, list]) => list.split(" ").map((e): [string, Kind] => [e, k])));
const DOCUMENT_EXT = new Set("pdf doc docx odt rtf ppt pptx pps ppsx odp key xls xlsx ods".split(" "));

function fileKind(ext: string | null): Kind | null {
  return ext ? EXT_KIND.get(ext) ?? null : null;
}

// ── 2. Known sites ───────────────────────────────────────────────────────
// Each row: hosts ("x.com" matches exactly, "*.x.com" matches any subdomain), then
// a rule over the path that returns null for pages it doesn't know (a front page,
// a settings page), so they fall through to the address-shape step. Subdomains
// match only where the platform hands them to users or mirrors, so a product's
// own docs.x.com or discuss.x.com is never read as the platform's content.
const SITES: ReadonlyArray<{ hosts: string[]; rule: Rule }> = [
  // Papers: preprint servers, DOI resolvers and scholarly indexes.
  { hosts: ["doi.org", "dx.doi.org"], rule: (a) => (a.s.length > 0 ? "paper" : null) },
  { hosts: ["arxiv.org", "export.arxiv.org"], rule: (a) => (at(a, 0, "abs", "pdf", "html") && a.s.length > 1 ? "paper" : null) },
  { hosts: ["ssrn.com", "papers.ssrn.com"], rule: (a) => (a.s.includes("papers.cfm") || a.s[0]?.startsWith("abstract=") ? "paper" : null) },
  { hosts: ["biorxiv.org", "medrxiv.org"], rule: (a) => (at(a, 0, "content") && a.s.length > 1 ? "paper" : null) },
  { hosts: ["openreview.net"], rule: (a) => (at(a, 0, "forum", "pdf") ? "paper" : null) },
  { hosts: ["aclanthology.org"], rule: (a) => (/^(\d{4}\.[a-z0-9-]+\.\d+|[a-z]\d{2}-\d{4})(\.pdf)?$/.test(a.s[0] ?? "") ? "paper" : null) },
  { hosts: ["semanticscholar.org"], rule: (a) => (at(a, 0, "paper") ? "paper" : null) },
  { hosts: ["pubmed.ncbi.nlm.nih.gov"], rule: (a) => (/^\d+$/.test(a.s[0] ?? "") ? "paper" : null) },
  { hosts: ["ncbi.nlm.nih.gov"], rule: (a) => (at(a, 0, "pmc") && at(a, 1, "articles") ? "paper" : null) },
  { hosts: ["pmc.ncbi.nlm.nih.gov"], rule: (a) => (at(a, 0, "articles") ? "paper" : null) },
  { hosts: ["researchgate.net"], rule: (a) => (at(a, 0, "publication") ? "paper" : null) },
  { hosts: ["dl.acm.org"], rule: (a) => (at(a, 0, "doi") ? "paper" : null) },
  { hosts: ["ieeexplore.ieee.org"], rule: (a) => (at(a, 0, "document") ? "paper" : null) },
  { hosts: ["jstor.org"], rule: (a) => (at(a, 0, "stable") ? "paper" : null) },

  // Hugging Face: models live at /<owner>/<name>, so every other first segment is reserved.
  { hosts: ["huggingface.co", "hf.co"], rule: huggingFace },

  // Code hosts: /<owner>/<repo> is a repository, /<owner> a profile.
  { hosts: ["gitlab.com", "codeberg.org", "bitbucket.org", "gitee.com"], rule: (a) => ownerRepo(a, CODE_HOST_RESERVED, "repository") },
  { hosts: ["git.sr.ht"], rule: (a) => (a.s[0]?.startsWith("~") ? (a.s.length === 1 ? "profile" : "repository") : null) },

  // Social platforms: a post is social-post, the account page is profile.
  { hosts: ["bsky.app"], rule: (a) => (at(a, 0, "profile") ? (at(a, 2, "post") && a.s.length > 3 ? "social-post" : a.s.length === 2 ? "profile" : null) : null) },
  { hosts: ["mastodon.social"], rule: mastodon },
  { hosts: ["threads.net", "threads.com"], rule: (a) => (a.s[0]?.startsWith("@") ? (at(a, 1, "post") && a.s.length > 2 ? "social-post" : a.s.length === 1 ? "profile" : null) : null) },
  { hosts: ["linkedin.com", "*.linkedin.com"], rule: linkedIn },
  { hosts: ["facebook.com", "m.facebook.com"], rule: (a) => (at(a, 1, "posts") ? "social-post" : at(a, 0, "profile.php") ? "profile" : single(a, FACEBOOK_RESERVED) ? "profile" : null) },
  { hosts: ["instagram.com"], rule: (a) => (at(a, 0, "p") && a.s.length > 1 ? "social-post" : at(a, 0, "reel", "reels") && a.s.length > 1 ? "video" : single(a, INSTAGRAM_RESERVED) ? "profile" : null) },
  { hosts: ["tiktok.com"], rule: (a) => (a.s[0]?.startsWith("@") ? (at(a, 1, "video") && a.s.length > 2 ? "video" : a.s.length === 1 ? "profile" : null) : null) },

  // Link-in-bio pages are a person's profile.
  { hosts: ["linktr.ee", "linkin.bio", "bio.link", "beacons.ai", "lnk.bio", "about.me"], rule: (a) => (single(a, LINK_IN_BIO_RESERVED) ? "profile" : null) },

  // Blog platforms: a post is blog-post; Medium author and publication pages are profiles.
  { hosts: ["medium.com"], rule: medium },
  { hosts: ["*.medium.com"], rule: (a) => (PLATFORM_LABELS.has(a.labels[0]) ? null : a.s.length === 0 ? "profile" : "blog-post") },
  { hosts: ["substack.com"], rule: (a) => (a.s[0]?.startsWith("@") && a.s.length === 1 ? "profile" : null) },
  { hosts: ["*.substack.com"], rule: (a) => (!PLATFORM_LABELS.has(a.labels[0]) && at(a, 0, "p") && a.s.length > 1 ? "blog-post" : null) },
  { hosts: ["*.wordpress.com", "*.blogspot.com", "*.ghost.io", "*.hashnode.dev", "*.bearblog.dev", "*.tumblr.com", "*.beehiiv.com"], rule: hostedBlog },
  { hosts: ["dev.to"], rule: (a) => ownerRepo(a, DEV_TO_RESERVED, "blog-post") },
  { hosts: ["mirror.xyz"], rule: (a) => (a.s.length > 1 ? "blog-post" : null) },

  // Forums and Q&A sites.
  { hosts: ["reddit.com", "*.reddit.com"], rule: (a) => (at(a, 0, "r") && a.s.length > 1 ? "forum-post" : at(a, 0, "user", "u") && a.s.length > 1 ? "profile" : null) },
  { hosts: ["redd.it"], rule: (a) => (a.s.length === 1 ? "forum-post" : null) },
  { hosts: ["news.ycombinator.com"], rule: (a) => (at(a, 0, "item") ? "forum-post" : at(a, 0, "user") ? "profile" : null) },
  { hosts: ["stackoverflow.com", "*.stackoverflow.com", "*.stackexchange.com", "superuser.com", "serverfault.com", "askubuntu.com", "mathoverflow.net"],
    rule: (a) => (at(a, 0, "questions", "q") && a.s.length > 1 && /^\d+$/.test(a.s[1]) ? "forum-post" : at(a, 0, "users") && a.s.length > 1 ? "profile" : null) },
  { hosts: ["lobste.rs"], rule: (a) => (at(a, 0, "s") && a.s.length > 1 ? "forum-post" : null) },
  { hosts: ["quora.com"], rule: (a) => (at(a, 0, "profile") && a.s.length > 1 ? "profile" : a.s.length > 0 && !QUORA_RESERVED.has(a.s[0]) ? "forum-post" : null) },

  // Video hosts.
  { hosts: ["vimeo.com"], rule: vimeo },
  { hosts: ["player.vimeo.com"], rule: (a) => (at(a, 0, "video") ? "video" : null) },
  { hosts: ["dailymotion.com"], rule: (a) => (at(a, 0, "video") ? "video" : at(a, 0, "playlist") ? "video-playlist" : null) },
  { hosts: ["dai.ly"], rule: (a) => (a.s.length === 1 ? "video" : null) },
  { hosts: ["twitch.tv", "m.twitch.tv"], rule: (a) => (at(a, 0, "videos") || at(a, 1, "clip") ? "video" : single(a, TWITCH_RESERVED) ? "profile" : null) },
  { hosts: ["clips.twitch.tv"], rule: (a) => (a.s.length > 0 ? "video" : null) },
  { hosts: ["ted.com"], rule: (a) => (at(a, 0, "talks") && a.s.length > 1 ? "video" : at(a, 0, "playlists") && a.s.length > 1 ? "video-playlist" : null) },
  { hosts: ["loom.com"], rule: (a) => (at(a, 0, "share", "embed") ? "video" : null) },
  { hosts: ["bilibili.com", "m.bilibili.com"], rule: (a) => (at(a, 0, "video") ? "video" : null) },

  // Podcast and audio hosts: an episode or a show page is audio.
  { hosts: ["podcasts.apple.com"], rule: (a) => (a.s.includes("podcast") ? "audio" : null) },
  { hosts: ["open.spotify.com"], rule: spotify },
  { hosts: ["soundcloud.com", "m.soundcloud.com"], rule: soundcloud },
  { hosts: ["overcast.fm"], rule: (a) => (a.s[0]?.startsWith("+") || a.s[0]?.startsWith("itunes") ? "audio" : null) },
  { hosts: ["pca.st"], rule: (a) => (a.s.length > 0 ? "audio" : null) },
  { hosts: ["pocketcasts.com", "play.pocketcasts.com"], rule: (a) => (at(a, 0, "podcast", "podcasts", "episode") ? "audio" : null) },
  { hosts: ["podcasts.google.com"], rule: (a) => (a.s.length > 0 ? "audio" : null) },
  { hosts: ["*.bandcamp.com"], rule: (a) => (at(a, 0, "track", "album") ? "audio" : null) },
  { hosts: ["anchor.fm"], rule: (a) => (at(a, 1, "episodes") || single(a, PODCAST_HOST_RESERVED) ? "audio" : null) },
  { hosts: ["podcasters.spotify.com"], rule: (a) => (at(a, 0, "pod") ? "audio" : null) },
  { hosts: ["buzzsprout.com"], rule: (a) => (/^\d+$/.test(a.s[0] ?? "") ? "audio" : null) },
  { hosts: ["*.podbean.com", "*.buzzsprout.com", "*.transistor.fm"],
    rule: (a) => (PLATFORM_LABELS.has(a.labels[0]) ? null : a.s.length === 0 || at(a, 0, "e", "episodes", "s") ? "audio" : null) },
  { hosts: ["castbox.fm"], rule: (a) => (at(a, 0, "episode", "channel", "ep", "ch") ? "audio" : null) },

  // Image hosts.
  { hosts: ["imgur.com", "m.imgur.com"], rule: (a) => (at(a, 0, "a", "gallery") || (a.s.length === 1 && /^[a-z0-9]{5,10}$/.test(a.s[0])) ? "image" : at(a, 0, "user") && a.s.length > 1 ? "profile" : null) },
  { hosts: ["flickr.com"], rule: (a) => (at(a, 0, "photos") && a.s.length > 2 && /^\d+$/.test(a.s[2]) ? "image" : at(a, 0, "photos") && a.s.length === 2 ? "profile" : null) },
  { hosts: ["flic.kr"], rule: (a) => (at(a, 0, "p") ? "image" : null) },
  { hosts: ["unsplash.com"], rule: (a) => (at(a, 0, "photos") && a.s.length > 1 ? "image" : a.s[0]?.startsWith("@") && a.s.length === 1 ? "profile" : null) },
  { hosts: ["pexels.com"], rule: (a) => (at(a, 0, "photo") || (a.rest[0] === "photo" && a.rest.length > 1) ? "image" : null) },
  { hosts: ["pinterest.com", "*.pinterest.com"], rule: (a) => (at(a, 0, "pin") && a.s.length > 1 ? "image" : null) },
  { hosts: ["pin.it"], rule: (a) => (a.s.length === 1 ? "image" : null) },
  { hosts: ["giphy.com"], rule: (a) => (at(a, 0, "gifs") && a.s.length > 1 ? "image" : null) },
  { hosts: ["dribbble.com"], rule: (a) => (at(a, 0, "shots") && a.s.length > 1 ? "image" : null) },
  { hosts: ["behance.net"], rule: (a) => (at(a, 0, "gallery") && a.s.length > 1 ? "image" : null) },
  { hosts: ["artstation.com"], rule: (a) => (at(a, 0, "artwork") && a.s.length > 1 ? "image" : null) },
  { hosts: ["deviantart.com"], rule: (a) => (at(a, 1, "art") && a.s.length > 2 ? "image" : null) },
  { hosts: ["commons.wikimedia.org"], rule: (a) => (at(a, 0, "wiki") && a.s[1]?.startsWith("file:") ? "image" : null) },

  // Books: catalogue, library and publisher pages for one book.
  { hosts: ["goodreads.com"], rule: (a) => (at(a, 0, "book") && at(a, 1, "show") ? "book" : null) },
  { hosts: ["openlibrary.org"], rule: (a) => (at(a, 0, "works", "books") && a.s.length > 1 ? "book" : null) },
  { hosts: ["books.google.com"], rule: (a) => (at(a, 0, "books") && (a.s.length > 1 || /[?&]id=/.test(a.query)) ? "book" : null) },
  { hosts: ["gutenberg.org"], rule: (a) => (at(a, 0, "ebooks") && /^\d+$/.test(a.s[1] ?? "") ? "book" : null) },
  { hosts: ["standardebooks.org"], rule: (a) => (at(a, 0, "ebooks") && a.s.length > 1 ? "book" : null) },
  { hosts: ["worldcat.org", "search.worldcat.org"], rule: (a) => (at(a, 0, "title") ? "book" : null) },
  { hosts: ["oreilly.com", "learning.oreilly.com"], rule: (a) => (at(a, 0, "library") && at(a, 1, "view") ? "book" : null) },
  { hosts: ["manning.com"], rule: (a) => (at(a, 0, "books") && a.s.length > 1 ? "book" : null) },
  { hosts: ["pragprog.com"], rule: (a) => (at(a, 0, "titles") && a.s.length > 1 ? "book" : null) },

  // Course platforms: one course or programme page.
  { hosts: ["coursera.org"], rule: (a) => (at(a, 0, "learn", "specializations", "professional-certificates") && a.s.length > 1 ? "course" : null) },
  { hosts: ["edx.org"], rule: (a) => (at(a, 0, "course", "learn") && a.s.length > 1 ? "course" : null) },
  { hosts: ["udemy.com"], rule: (a) => (at(a, 0, "course") && a.s.length > 1 ? "course" : null) },
  { hosts: ["khanacademy.org"], rule: (a) => (a.s.length > 0 && !KHAN_RESERVED.has(a.s[0]) ? "course" : null) },
  { hosts: ["udacity.com"], rule: (a) => (at(a, 0, "course") && a.s.length > 1 ? "course" : null) },
  { hosts: ["futurelearn.com", "pluralsight.com", "egghead.io", "frontendmasters.com"], rule: (a) => (at(a, 0, "courses") && a.s.length > 1 ? "course" : null) },
  { hosts: ["codecademy.com"], rule: (a) => (at(a, 0, "learn") && a.s.length > 1 ? "course" : null) },
  { hosts: ["ocw.mit.edu"], rule: (a) => (at(a, 0, "courses") && a.s.length > 1 ? "course" : null) },
  { hosts: ["freecodecamp.org"], rule: (a) => (at(a, 0, "learn") ? "course" : null) },
  { hosts: ["deeplearning.ai", "learn.deeplearning.ai"], rule: (a) => (at(a, 0, "courses", "short-courses") && a.s.length > 1 ? "course" : null) },

  // Documentation hosts (their front pages stay `website`, like any site's).
  { hosts: ["*.readthedocs.io", "readthedocs.org", "*.gitbook.io", "developer.mozilla.org", "devdocs.io"], rule: (a) => (a.rest.length > 0 ? "docs" : null) },
  { hosts: ["learn.microsoft.com"], rule: (a) => (a.rest[0] === "training" ? "course" : a.rest.length > 0 ? "docs" : null) },
  { hosts: ["man7.org"], rule: (a) => (at(a, 0, "linux") && at(a, 1, "man-pages") ? "docs" : null) },

  // Document hosts: an office file or slide deck shown in the browser.
  { hosts: ["docs.google.com"], rule: (a) => (at(a, 0, "document", "presentation", "spreadsheets") ? "document" : at(a, 0, "forms") ? "tool" : null) },
  { hosts: ["drive.google.com"], rule: (a) => (at(a, 0, "file") ? "document" : null) },
  { hosts: ["slideshare.net", "*.slideshare.net"], rule: (a) => (a.s.length > 1 && !DECK_HOST_RESERVED.has(a.s[0]) ? "document" : null) },
  { hosts: ["speakerdeck.com"], rule: (a) => (a.s.length === 2 && !DECK_HOST_RESERVED.has(a.s[0]) ? "document" : null) },
  { hosts: ["scribd.com"], rule: (a) => (at(a, 0, "document", "presentation") ? "document" : null) },

  // Software stores: an app or extension listing is the tool's page.
  { hosts: ["apps.apple.com"], rule: (a) => (a.rest[0] === "app" ? "tool" : null) },
  { hosts: ["play.google.com"], rule: (a) => (at(a, 0, "store") && at(a, 1, "apps") && at(a, 2, "details") ? "tool" : null) },
  { hosts: ["chromewebstore.google.com"], rule: (a) => (at(a, 0, "detail") ? "tool" : null) },
  { hosts: ["chrome.google.com"], rule: (a) => (at(a, 0, "webstore") && at(a, 1, "detail") ? "tool" : null) },
  { hosts: ["addons.mozilla.org"], rule: (a) => (a.s.includes("addon") ? "tool" : null) },
  { hosts: ["marketplace.visualstudio.com"], rule: (a) => (at(a, 0, "items") ? "tool" : null) },

  // News, magazine and reference publishers. The paywalled hosts are never fetched,
  // so this row is the only way they get a format. stratechery.com is a newsletter.
  { hosts: ["stratechery.com"], rule: (a) => (publisherPage(a) ? "blog-post" : null) },
  { hosts: ["nytimes.com", "ft.com", "wsj.com", "bloomberg.com", "wired.com", "newyorker.com", "economist.com",
    "britannica.com", "theguardian.com", "bbc.com", "reuters.com", "apnews.com", "washingtonpost.com", "theatlantic.com",
    "theverge.com", "arstechnica.com", "techcrunch.com", "cnn.com", "edition.cnn.com", "vox.com", "axios.com", "quantamagazine.org"],
    rule: (a) => (publisherPage(a) ? "article" : null) },
  { hosts: ["bbc.co.uk"], rule: (a) => (at(a, 0, "news") && publisherPage(a) ? "article" : null) },
  { hosts: ["wikipedia.org", "*.wikipedia.org"], rule: (a) => (at(a, 0, "wiki") && a.s.length === 2 && !a.s[1].includes(":") ? "article" : null) },
];

// Platform subdomains (help.medium.com, support.wordpress.com) are the platform's
// own pages, not a user's blog or show.
const PLATFORM_LABELS = new Set(["help", "support", "policy", "status", "docs", "developer", "developers", "api", "app", "dashboard", "login", "accounts", "careers", "legal", "en"]);
const CODE_HOST_RESERVED = new Set(["explore", "users", "-", "dashboard", "help", "about", "pricing", "login", "search", "account", "product", "features", "blog"]);
const HF_RESERVED = new Set(["models", "datasets", "spaces", "collections", "organizations", "settings", "posts", "papers",
  "docs", "learn", "blog", "pricing", "login", "join", "enterprise", "chat", "tasks", "welcome", "new", "search", "terms-of-service", "privacy"]);
const FACEBOOK_RESERVED = new Set(["login", "groups", "events", "watch", "marketplace", "share", "sharer.php", "help", "pages", "policies", "privacy", "gaming", "reel", "photo", "photo.php", "story.php", "permalink.php"]);
const INSTAGRAM_RESERVED = new Set(["explore", "accounts", "about", "direct", "stories", "reels", "p", "reel", "legal"]);
const LINK_IN_BIO_RESERVED = new Set(["login", "register", "signup", "pricing", "blog", "help", "about", "admin", "s"]);
const MEDIUM_RESERVED = new Set(["tag", "tags", "m", "search", "topics", "about", "plans", "me", "membership", "creators", "policy"]);
const DEV_TO_RESERVED = new Set(["t", "tags", "search", "settings", "enter", "about", "top", "latest", "videos", "listings", "pod", "podcasts", "privacy", "terms"]);
const QUORA_RESERVED = new Set(["profile", "topic", "search", "about", "careers", "contact", "press", "settings", "spaces", "q"]);
const VIMEO_RESERVED = new Set(["login", "join", "log_in", "upload", "features", "pricing", "blog", "help", "about", "watch", "categories", "channels", "groups", "search", "enterprise", "solutions", "create", "stock", "ott", "settings", "manage", "home"]);
const TWITCH_RESERVED = new Set(["directory", "downloads", "login", "signup", "settings", "p", "search", "jobs", "turbo", "prime", "subscriptions", "inventory", "drops", "wallet", "videos"]);
const SOUNDCLOUD_RESERVED = new Set(["discover", "search", "you", "upload", "charts", "stream", "pages", "pro", "terms-of-use", "signin", "imprint", "jobs", "settings", "messages", "notifications"]);
const SOUNDCLOUD_PROFILE_TABS = new Set(["likes", "followers", "following", "tracks", "albums", "reposts", "popular-tracks", "comments", "sets"]);
const PODCAST_HOST_RESERVED = new Set(["login", "signup", "dashboard", "switch", "features", "about", "privacy", "terms"]);
const KHAN_RESERVED = new Set(["login", "signup", "about", "donate", "profile", "settings", "search", "teacher", "district", "parents", "kids", "khan-labs"]);
const DECK_HOST_RESERVED = new Set(["search", "login", "signup", "upload", "features", "about", "c", "p", "signin", "pro", "category"]);
const HOSTED_BLOG_PAGES = new Set(["about", "contact", "tag", "tags", "category", "categories", "archive", "archives", "search", "page"]);
// Pages on a publisher's site that are not one article: sections, people, sign-in,
// shop, and media sections whose shape rule (video, podcast) knows better.
const PUBLISHER_NOT_ARTICLE = new Set(["section", "sections", "topic", "topics", "tag", "tags", "author", "authors", "by", "profile", "profiles",
  "people", "contributor", "contributors", "subscribe", "subscription", "subscriptions", "account", "login", "signin", "sign-in", "register",
  "newsletters", "search", "video", "videos", "podcast", "podcasts", "audio", "games", "crosswords", "puzzles", "shop", "store",
  "about", "help", "contact", "careers", "jobs", "privacy", "terms"]);

function at(a: Addr, i: number, ...names: string[]): boolean {
  return a.s[i] !== undefined && names.includes(a.s[i]);
}

// One path segment that is not a reserved platform page: an account name.
function single(a: Addr, reserved: Set<string>): boolean {
  return a.s.length === 1 && !reserved.has(a.s[0]);
}

function ownerRepo(a: Addr, reserved: Set<string>, deeper: Kind): Kind | null {
  if (a.s.length === 0 || reserved.has(a.s[0])) return null;
  return a.s.length === 1 ? "profile" : deeper;
}

function huggingFace(a: Addr): Kind | null {
  const [first, second, third] = a.s;
  if (first === "datasets") return second && third ? "dataset" : null;
  if (first === "spaces") return second && third ? "tool" : null;
  if (first === "papers") return second ? "paper" : null;
  if (first === "docs") return "docs";
  if (first === "learn") return "course";
  if (first === "blog") return second ? "blog-post" : null;
  if (first === "pricing" || first === "login" || first === "join") return "tool";
  if (!first || HF_RESERVED.has(first)) return null;
  return second ? "model" : "profile";
}

function mastodon(a: Addr): Kind | null {
  if (!a.s[0]?.startsWith("@") || a.s[0].length < 2) return null;
  if (a.s.length === 1) return "profile";
  return a.s.length === 2 && /^\d+$/.test(a.s[1]) ? "social-post" : null;
}

function linkedIn(a: Addr): Kind | null {
  if (at(a, 0, "posts") || (at(a, 0, "feed") && at(a, 1, "update"))) return "social-post";
  if (a.s.length < 2) return null;
  if (at(a, 0, "in", "company")) return "profile";
  if (at(a, 0, "pulse")) return "blog-post";
  if (at(a, 0, "learning")) return "course";
  return null;
}

function medium(a: Addr): Kind | null {
  if (a.s.length === 0 || MEDIUM_RESERVED.has(a.s[0])) return null;
  return a.s.length === 1 ? "profile" : "blog-post";
}

function hostedBlog(a: Addr): Kind | null {
  if (a.labels.length < 3 || PLATFORM_LABELS.has(a.labels[0])) return null;
  if (a.s.length === 0 && !a.query) return null;
  return a.s.length > 0 && HOSTED_BLOG_PAGES.has(a.s[0]) ? null : "blog-post";
}

function vimeo(a: Addr): Kind | null {
  if (/^\d+$/.test(a.s[0] ?? "") || (at(a, 0, "channels") && /^\d+$/.test(a.s[2] ?? ""))) return "video";
  if (at(a, 0, "showcase", "album")) return "video-playlist";
  return single(a, VIMEO_RESERVED) ? "profile" : null;
}

function spotify(a: Addr): Kind | null {
  // Spotify prefixes some links with a market, as in /intl-de/track/<id>.
  const s = a.s[0]?.startsWith("intl-") ? a.s.slice(1) : a.s;
  if (s.length < 2) return null;
  if (["episode", "show", "track", "album"].includes(s[0])) return "audio";
  if (s[0] === "artist" || s[0] === "user") return "profile";
  return null;
}

function soundcloud(a: Addr): Kind | null {
  if (a.s.length === 0 || SOUNDCLOUD_RESERVED.has(a.s[0])) return null;
  if (a.s.length === 1) return "profile";
  return a.s.length === 2 && SOUNDCLOUD_PROFILE_TABS.has(a.s[1]) ? "profile" : "audio";
}

// One article on a publisher's site: not a section or account page, and the last
// segment looks like an article's slug or id (words joined by hyphens, a number,
// or an .html page) rather than a one-word section name such as /technology.
function publisherPage(a: Addr): boolean {
  if (a.s.length === 0 || a.s.some((x) => PUBLISHER_NOT_ARTICLE.has(x))) return false;
  return /[-\d]|\.html?$/.test(a.s[a.s.length - 1]);
}

function hostMatches(host: string, pattern: string): boolean {
  return pattern.startsWith("*.") ? host.endsWith(pattern.slice(1)) : host === pattern;
}

function knownSiteKind(a: Addr): Kind | null {
  for (const site of SITES) {
    if (!site.hosts.some((h) => hostMatches(a.host, h))) continue;
    const kind = site.rule(a);
    if (kind) return kind;
  }
  return null;
}

// ── 3. Page labels ───────────────────────────────────────────────────────
// Only labels that name the page's own format answer. Generic `Article` and
// og:type `article` are platform defaults (blogs and docs use them too), and
// WebPage, Organization, ImageObject, VideoObject, Product and the like usually
// describe a part of the page, so they stay silent. Rows are checked in order and
// the first match wins, so scholarly labels beat news and blog labels, and content
// labels beat the app and profile labels a site may add to every page.
type LabelTest = (ld: string[], og: string | null) => boolean;

function labelTest(ldList: string, ogList = ""): LabelTest {
  const ldSet = new Set(ldList.split(" ").filter(Boolean));
  const ogSet = new Set(ogList.split(" ").filter(Boolean));
  return (ld, og) => ld.some((t) => ldSet.has(t)) || (og !== null && ogSet.has(og));
}

const BOOK_LABEL = labelTest("book", "book");
const LABEL_ROWS: ReadonlyArray<[Kind, LabelTest]> = [
  ["paper", labelTest("scholarlyarticle medicalscholarlyarticle thesis")],
  ["article", (ld) => ld.some((t) => t.endsWith("newsarticle"))],
  ["blog-post", labelTest("blogposting")],
  ["forum-post", labelTest("discussionforumposting qapage")],
  ["social-post", labelTest("socialmediaposting")],
  ["docs", labelTest("apireference")],
  ["course", labelTest("course")],
  ["dataset", labelTest("dataset")],
  // A page that also says Product is a shop page, which the `book` note excludes.
  ["book", (ld, og) => BOOK_LABEL(ld, og) && !ld.includes("product")],
  ["audio", labelTest("podcastepisode podcastseries musicrecording musicalbum", "music.song music.album")],
  ["video", labelTest("", "video.movie video.episode video.other")],
  ["tool", labelTest("softwareapplication webapplication mobileapplication")],
  ["profile", labelTest("profilepage", "profile")],
];
const SCHEMA_PREFIX = /^(?:https?:\/\/schema\.org\/|schema:)/i;

function labelKind(a: Addr, labels: PageLabels | undefined): Kind | null {
  // Front pages are judged by the shape of the address, not by reading the site
  // (the `website` note), and local hosts are `other` (step 5).
  if (!labels || isFrontPage(a) || isLocalHost(a.host)) return null;
  const ld = labels.json_ld_types.map((t) => t.trim().replace(SCHEMA_PREFIX, "").toLowerCase()).filter(Boolean);
  const og = labels.og_type?.trim().toLowerCase() || null;
  for (const [kind, test] of LABEL_ROWS) if (test(ld, og)) return kind;
  return null;
}

// ── 5. Address shape ─────────────────────────────────────────────────────
// Generic shapes that name a format on any site. Checked in this order, so a
// site's docs or blog section wins over a sign-in word deeper in the path.
const INDEX_PAGES = new Set(["index.html", "index.htm", "index.php"]);
const DOCS_HOST = new Set(["docs", "doc", "documentation", "help"]);
const DOCS_SEGS = new Set(["docs", "doc", "documentation", "manual", "manuals", "guide", "guides", "tutorial", "tutorials", "handbook", "api-reference"]);
const COURSE_HOST = new Set(["course", "courses"]);
const COURSE_SEGS = new Set(["course", "courses", "lesson", "lessons"]);
const FORUM_HOST = new Set(["forum", "forums", "community", "discuss", "discourse"]);
const FORUM_SEGS = new Set(["forum", "forums", "thread", "threads", "discussion", "discussions", "questions"]);
const BLOG_SEGS = new Set(["blog", "blogs", "post", "posts", "newsletter"]);
const ARTICLE_SEGS = new Set(["article", "articles", "story"]);
const VIDEO_SEGS = new Set(["video", "videos"]);
const AUDIO_SEGS = new Set(["podcast", "podcasts", "episode", "episodes"]);
const TOOL_HOST = new Set(["app", "dashboard", "console"]);
// Not /product(s)/: shops use it for physical goods, which the `tool` note sends to webpage.
const TOOL_SEGS = new Set(["login", "log-in", "signin", "sign-in", "sign_in", "signup", "sign-up", "register", "pricing", "plans",
  "dashboard", "download", "downloads", "account", "checkout"]);

function isLocalHost(host: string): boolean {
  if (host === "localhost" || /\.(localhost|local|internal|lan|home\.arpa)$/.test(host)) return true;
  if (host === "[::1]") return true;
  const m = host.match(/^(\d+)\.(\d+)\.\d+\.\d+$/);
  if (!m) return false;
  const x = Number(m[1]);
  const y = Number(m[2]);
  return x === 127 || x === 10 || (x === 172 && y >= 16 && y <= 31) || (x === 192 && y === 168) || (x === 169 && y === 254);
}

function isFrontPage(a: Addr): boolean {
  const { s } = a;
  return !a.query && (s.length === 0 || (s.length === 1 && (LOCALE.test(s[0]) || INDEX_PAGES.has(s[0]))));
}

function shapeKind(a: Addr): Kind | null {
  const { s } = a;
  const first = a.labels[0];
  const names = a.labels.slice(0, -1); // host labels without the top-level domain
  const has = (set: Set<string>) => s.some((x) => set.has(x));
  // A segment "followed by more": /blog/<post>, not the /blog index itself.
  const before = (set: Set<string>) => s.slice(0, -1).some((x) => set.has(x));

  if (isLocalHost(a.host)) return "other";
  if (isFrontPage(a)) return "website";
  if ((s[0] === "hc" && s.includes("articles")) || DOCS_HOST.has(first) || has(DOCS_SEGS)) return "docs";
  if (COURSE_HOST.has(first) || has(COURSE_SEGS)) return "course";
  if (FORUM_HOST.has(first) || names.some((l) => /forums?$/.test(l)) || before(FORUM_SEGS)
    || (s[0] === "t" && s.length >= 3 && /^\d+$/.test(s[2]))) return "forum-post";
  if (first === "blogs" || names.some((l) => l.endsWith("blog")) || before(BLOG_SEGS)) return "blog-post";
  if (before(ARTICLE_SEGS)) return "article";
  if (before(VIDEO_SEGS)) return "video";
  if (before(AUDIO_SEGS)) return "audio";
  const social = mastodon(a);
  if (social) return social;
  if (TOOL_HOST.has(first) || has(TOOL_SEGS) || s[0] === "app") return "tool";
  return null;
}
