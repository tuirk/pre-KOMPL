// The checks code runs on every tag the agent sends (PRD Amendment 2 Change 1 step 5,
// FR-25 and FR-26; docs/decisions/subject-design.md): a subject counts only with a
// quote found in the save's own text, and a save with too little evidence is stored
// as unsure whatever the agent answered. Pure functions plus one read-only loader, no
// database writes, so FEATURE-008 runs the same rules on every batch tag. No network,
// no LLM, no embedding (NFR-1).
import type { DB } from "./db.js";
import { folderPaths, payloadOf, strings } from "./subject-sample.js";

// FU-012: "own text" under 15 letters and digits is thin. On the FU-003 dry run the
// shortest own text, counting the address and video tags, was 17 (react.dev/learn
// titled "Home", tagged right), so 15 marked none of its 60 saves; on the owner's
// catalog it marks 2 brand-only front pages. One small synthetic catalog and one real
// distribution, so it stays a setting (`--min-own-text`), and FEATURE-016 measures it.
export const DEFAULT_MIN_OWN_TEXT = 15;

// A quote of one or two characters is found almost anywhere, so it proves nothing.
export const QUOTE_MIN_CHARS = 3;

export interface SaveEvidence {
  id: string;
  source: string;
  title: string | null;
  description: string | null;
  address: string;
  video_tags: string[];
  folder_words: string[];
  // Whole paths too, so a quote spanning two folder levels is still seen as a
  // folder name rather than "nowhere".
  folder_paths: string[];
  ingest_status: string;
  partial_reason: string | null;
}

export function loadSaveEvidence(db: DB, ids: Iterable<string>): Map<string, SaveEvidence> {
  const paths = folderPaths(db);
  const get = db.prepare(
    `SELECT id, source, title, description, url_canonical, source_payload_json, ingest_status, partial_reason
     FROM instances WHERE id = ?`
  );
  const out = new Map<string, SaveEvidence>();
  for (const id of ids) {
    const r = get.get(id) as
      | { id: string; source: string; title: string | null; description: string | null; url_canonical: string;
          source_payload_json: string | null; ingest_status: string; partial_reason: string | null }
      | undefined;
    if (!r) continue;
    const own = paths.get(r.id) ?? [];
    const words: string[] = [];
    for (const p of own) for (const seg of p.split("|").map((s) => s.trim())) if (seg && !words.includes(seg)) words.push(seg);
    out.set(r.id, {
      id: r.id,
      source: r.source,
      title: r.title,
      description: r.description,
      address: r.url_canonical,
      video_tags: r.source === "youtube" ? strings(payloadOf(r.source_payload_json).tags) : [],
      folder_words: words,
      folder_paths: own,
      ingest_status: r.ingest_status,
      partial_reason: r.partial_reason,
    });
  }
  return out;
}

// Case, accents written as composed or decomposed, and punctuation are forgiven: an
// agent retyping a title's em dash as a hyphen, or its capitals in lower case, quoted
// the save faithfully.
export function loose(s: string): string {
  return s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
}

function letterDigitCount(s: string): number {
  return (s.match(/[\p{L}\p{N}]/gu) ?? []).length;
}

export function quoteChars(quote: string): number {
  return letterDigitCount(quote);
}

// Whole words only, padded with spaces on both sides, so "rust" is not found inside
// "trust". Each field on its own, so a quote can't be stitched across two fields.
function holds(field: string | null | undefined, q: string): boolean {
  if (!field) return false;
  return ` ${loose(field)} `.includes(` ${q} `);
}

export type FoundIn = "title" | "description" | "address" | "video_tags";

export function checkQuote(quote: string, save: SaveEvidence): { found_in: FoundIn | null; in_folder: boolean } {
  const q = loose(quote);
  if (q === "") return { found_in: null, in_folder: false };
  if (holds(save.title, q)) return { found_in: "title", in_folder: false };
  if (holds(save.description, q)) return { found_in: "description", in_folder: false };
  if (holds(save.address, q)) return { found_in: "address", in_folder: false };
  if (save.video_tags.some((t) => holds(t, q))) return { found_in: "video_tags", in_folder: false };
  // A folder name is the user's filing, not the save's own text (AC-003), so it only
  // changes how the refusal reads.
  return { found_in: null, in_folder: save.folder_paths.some((p) => holds(p.split("|").join(" "), q)) };
}

// D-026: a quote found but made only of stopwords, address parts or the save's own
// host ("com", "the github") is found on almost every save, so it proves nothing.
// A path word is not a host label, so "react" for github.com/facebook/react passes.
export const QUOTE_STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "with", "by", "at", "from", "is", "are", "be", "this",
  "that", "it", "its", "as", "how", "what", "why", "your", "you", "my", "our", "we", "i", "s", "t", "vs", "de", "la",
  "le", "el",
]);
const ADDRESS_WORDS = new Set(["www", "com", "org", "net", "io", "http", "https"]);

function hostLabels(address: string): string[] {
  try {
    return new URL(address).hostname.toLowerCase().split(".").filter(Boolean);
  } catch {
    return [];
  }
}

export function weakQuote(quote: string, save: SaveEvidence): boolean {
  const words = loose(quote).split(" ").filter(Boolean);
  const host = new Set(hostLabels(save.address));
  return words.length > 0 && words.every((w) => QUOTE_STOPWORDS.has(w) || ADDRESS_WORDS.has(w) || host.has(w));
}

// D-027: a wish that names no subject ("unknown", "n/a", the save's own site, no
// letter at all) is the easy way out of no-fit; it would only clutter `subjects wishes`.
// D-039: a short wish ("AI", "UX", "Go") is a real word, so it is no longer refused;
// see `shortWish`.
const PLACEHOLDER_WISHES = new Set(["unknown", "none", "n a", "na", "other", "general", "misc", "video unknown"]);

const letterCount = (wish: string) => (wish.match(/\p{L}/gu) ?? []).length;

export function placeholderWish(wish: string, save: SaveEvidence): boolean {
  const w = loose(wish);
  if (PLACEHOLDER_WISHES.has(w)) return true;
  if (letterCount(wish) === 0) return true;
  const host = hostLabels(save.address).filter((l, i) => !(i === 0 && l === "www"));
  if (host.length === 0) return false;
  return w === loose(host.join(".")) || (host.length > 1 && w === loose(host.slice(0, -1).join(".")));
}

// D-039: a wish with one or two letters ("AI", "UX", "Go", "C++", "3D") stays on its save
// as a tag word, but is too short to name a subject on its own, so `subjects wishes`,
// `add-wished` and upkeep never offer it.
export function shortWish(wish: string): boolean {
  const n = letterCount(wish);
  return n > 0 && n < 3;
}

// The save's own fields, each cut to 200 characters, so a refusal shows the agent
// what it can quote from.
export function saveFields(save: SaveEvidence): { title: string; description: string; address: string; video_tags: string } {
  const cut = (s: string | null) => (s ?? "").slice(0, 200);
  return { title: cut(save.title), description: cut(save.description), address: cut(save.address), video_tags: cut(save.video_tags.join(", ")) };
}

// The longest run of the quote's own words, in order, that one field holds: it shows
// how close the agent came and where.
export function longestMatch(quote: string, save: SaveEvidence): { words: string; field: FoundIn } | null {
  const words = loose(quote).split(" ").filter(Boolean);
  const fields: Array<[FoundIn, string[]]> = [
    ["title", [save.title ?? ""]], ["description", [save.description ?? ""]], ["address", [save.address]], ["video_tags", save.video_tags],
  ];
  for (let len = words.length; len > 0; len--) {
    for (let i = 0; i + len <= words.length; i++) {
      const run = words.slice(i, i + len).join(" ");
      for (const [field, texts] of fields) if (texts.some((t) => holds(t, run))) return { words: run, field };
    }
  }
  return null;
}

// The address counts as host (without `www.`) plus decoded path: the scheme, query
// and fragment are the same noise on every save and would lift a thin save over the
// length.
function addressText(address: string): string {
  try {
    const u = new URL(address);
    let path = u.pathname;
    try {
      path = decodeURIComponent(path);
    } catch {
      // A malformed escape counts as written.
    }
    return u.hostname.replace(/^www\./i, "") + path;
  } catch {
    return address.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "").replace(/^www\./i, "").replace(/[?#].*$/, "");
  }
}

export function ownTextLength(save: SaveEvidence): number {
  const parts = [save.title ?? "", save.description ?? "", addressText(save.address), ...save.video_tags];
  return parts.reduce((n, p) => n + letterDigitCount(p), 0);
}

export type UnsureReason = "thin_text";

// D-025: a dead page no longer makes a tag unsure; dead-page answers were about 90%
// right, and the link state stays visible through `status` and search's status filter.
export function thinEvidence(save: SaveEvidence, minOwnText: number): UnsureReason | null {
  return ownTextLength(save) < minOwnText ? "thin_text" : null;
}

// `quote_too_weak` is set by batch intake (D-026), never by checkTag.
export type TagCheck = "quote_found" | "quote_only_in_folder" | "quote_not_found" | "quote_too_weak" | "agent_no_fit";

export interface TagAnswer { subject_id: string | null; subject_name: string | null; quote: string | null; wish: string | null }

export interface CheckedTag {
  outcome: "subject" | "no_fit" | "unsure";
  subject_id: string | null;
  wish: string | null;
  quote: string | null;
  check: TagCheck;
  found_in: FoundIn | null;
  unsure_reason: UnsureReason | null;
  own_text_length: number;
}

// The quote check first (AC-003), then the thin rule overrides the outcome (AC-004).
// An unsure tag keeps the checked answer, so a later look (FEATURE-008's batches, the
// user's corrections) still sees what the agent said and whether its quote held.
export function checkTag(save: SaveEvidence, answer: TagAnswer, minOwnText: number): CheckedTag {
  let outcome: CheckedTag["outcome"];
  let subject_id: string | null = null;
  let wish: string | null = null;
  let check: TagCheck;
  let found_in: FoundIn | null = null;
  if (answer.subject_id === null) {
    outcome = "no_fit";
    wish = answer.wish;
    check = "agent_no_fit";
  } else {
    const q = checkQuote(answer.quote ?? "", save);
    found_in = q.found_in;
    if (q.found_in !== null) {
      outcome = "subject";
      subject_id = answer.subject_id;
      check = "quote_found";
    } else {
      // The named subject becomes the wish: the agent thought it fit, the save's own
      // text didn't show it.
      outcome = "no_fit";
      wish = answer.subject_name;
      check = q.in_folder ? "quote_only_in_folder" : "quote_not_found";
    }
  }
  const unsure_reason = thinEvidence(save, minOwnText);
  if (unsure_reason !== null) outcome = "unsure";
  return { outcome, subject_id, wish, quote: answer.quote, check, found_in, unsure_reason, own_text_length: ownTextLength(save) };
}
