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

// The partial reasons that mean the page itself is gone or isn't the saved page.
// Today only `dead_link` is written: by src/sources/web.ts (a hard HTTP 400+ or a
// soft dead-page title) and by src/reclassify.ts (a recorded upstream 400+). No
// ingest path writes `parked` or `taken_over` yet; FEATURE-015's loader and
// FEATURE-027's recheck are where those signals come from (FU-016).
// `video_not_returned_by_api` is left out on purpose: `fetchVideos` in
// src/sources/youtube.ts also writes it for every video of a batch whose API call
// failed, and those saves keep their bookmark title, so it doesn't mean "dead".
export const DEAD_PAGE_REASONS = new Set(["dead_link", "parked", "taken_over"]);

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

export type UnsureReason = "dead_page" | "thin_text";

export function thinEvidence(save: SaveEvidence, minOwnText: number): UnsureReason | null {
  if (save.ingest_status === "partial" && save.partial_reason !== null && DEAD_PAGE_REASONS.has(save.partial_reason)) {
    return "dead_page";
  }
  return ownTextLength(save) < minOwnText ? "thin_text" : null;
}

export type TagCheck = "quote_found" | "quote_only_in_folder" | "quote_not_found" | "agent_no_fit";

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
