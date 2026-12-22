// Evidence the agent proposes a subject list from (PRD Amendment 2 Change 1 step 1;
// docs/decisions/subject-design.md). Pure code over existing rows: no network, no
// LLM, no embedding (NFR-1), and no write. Nothing here tags a save.
//
// Two kinds of evidence:
// - topic groups: GitHub topic words joined by spelling rules only. Their words are
//   the only things that can become a subject's variants;
// - clues: recurring video tags, title words, sites and channels. They are counted
//   and shown, and never become variants.
import type { DB } from "./db.js";
import { openDb } from "./db.js";
import { loadConfig } from "./config.js";

// D-004: a group or clue must appear on at least 3 saves. The user changes it through
// `--min-saves`, which the agent passes on her behalf.
export const DEFAULT_MIN_SAVES = 3;

export interface CountedValue { value: string; saves: number }
export interface TopicWord { word: string; saves: number }
export interface TopicGroup { key: string; label: string; saves: number; variants: TopicWord[] }

// The contract FEATURE-005 and FEATURE-014 read; change it only additively.
export interface SubjectEvidence {
  min_saves: number;
  catalog: { saves: number; github_saves_with_topics: number; topic_words: number };
  topic_groups: TopicGroup[];
  ungrouped_topic_words: TopicWord[];
  clues: {
    video_tags: CountedValue[];
    title_words: CountedValue[];
    sites: CountedValue[];
    channels: CountedValue[];
  };
}

// English function words only, never subject words (NFR-4): a subject word dropped
// here would hide evidence from the agent. Tokens under 3 characters are already gone.
const TITLE_STOP_WORDS = new Set([
  "the", "and", "for", "nor", "but", "yet", "not", "are", "was", "were", "been", "being",
  "has", "had", "have", "having", "does", "did", "doing", "will", "would", "shall", "should",
  "can", "could", "may", "might", "must", "you", "your", "yours", "she", "her", "hers",
  "him", "his", "its", "our", "ours", "they", "them", "their", "theirs", "who", "whom",
  "whose", "why", "how", "what", "when", "where", "which", "with", "without", "within",
  "from", "this", "that", "these", "those", "into", "onto", "over", "under", "about",
  "above", "below", "after", "before", "between", "through", "during", "against", "again",
  "than", "then", "there", "here", "also", "just", "very", "too", "more", "most", "some",
  "such", "only", "own", "same", "both", "each", "few", "any", "all", "other", "off",
  "out", "via", "per", "upon", "until", "while", "because", "since", "whether",
]);

// Case, hyphen, underscore and spacing differences vanish (AC-002).
export function compact(word: string): string {
  return word.normalize("NFKC").toLowerCase().replace(/[\s\-_]+/g, "");
}

// One plural ending, and only onto a singular the catalog itself uses. Checking the
// vocabulary keeps "kubernetes" whole instead of inventing "kubernet".
export function singularKey(c: string, vocabulary: Set<string>): string {
  const candidates: string[] = [];
  if (c.endsWith("ies")) candidates.push(c.slice(0, -3) + "y");
  if (c.endsWith("es")) candidates.push(c.slice(0, -2));
  if (c.endsWith("s") && !c.endsWith("ss")) candidates.push(c.slice(0, -1));
  for (const s of candidates) if (s.length > 0 && vocabulary.has(s)) return s;
  return c;
}

function parsePayload(json: string | null): Record<string, unknown> {
  if (!json) return {};
  try {
    const v = JSON.parse(json) as unknown;
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

// String entries only, de-duplicated per save, so a save counts once per value.
function stringArray(v: unknown, map: (s: string) => string = (s) => s): string[] {
  if (!Array.isArray(v)) return [];
  const out = new Set<string>();
  for (const t of v) {
    if (typeof t !== "string") continue;
    const m = map(t);
    if (m.length > 0) out.add(m);
  }
  return [...out];
}

function bySavesThen<T extends { saves: number }>(key: (x: T) => string) {
  return (a: T, b: T) => b.saves - a.saves || (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);
}

class Counter {
  private m = new Map<string, number>();
  addSave(values: Iterable<string>): void {
    for (const v of new Set(values)) this.m.set(v, (this.m.get(v) ?? 0) + 1);
  }
  kept(minSaves: number): CountedValue[] {
    return [...this.m]
      .filter(([, n]) => n >= minSaves)
      .map(([value, saves]) => ({ value, saves }))
      .sort(bySavesThen((x) => x.value));
  }
}

function titleWords(title: string): string[] {
  return title
    .normalize("NFKC")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => Array.from(t).length >= 3 && !/^\p{N}+$/u.test(t) && !TITLE_STOP_WORDS.has(t));
}

function siteOf(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "") || null;
  } catch {
    return null;
  }
}

// Every ingest status counts: a partial save still carries its title, site and topics.
// A "save" is one Instance.
export function gatherSubjectEvidence(db: DB, minSaves: number): SubjectEvidence {
  const rows = db
    .prepare(
      `SELECT i.id, i.source, i.title, i.url_canonical, i.source_payload_json,
              a.preferred AS creator
       FROM instances i
       LEFT JOIN authorities a ON a.id = i.creator_authority_id`
    )
    .all() as Array<{
      id: string; source: string; title: string | null; url_canonical: string;
      source_payload_json: string | null; creator: string | null;
    }>;

  // Topic words: exact stored word -> the saves carrying it.
  const wordSaves = new Map<string, Set<string>>();
  let githubSavesWithTopics = 0;
  const videoTags = new Counter();
  const titles = new Counter();
  const sites = new Counter();
  const channels = new Counter();

  for (const r of rows) {
    const payload = parsePayload(r.source_payload_json);
    if (r.source === "github") {
      const topics = stringArray(payload.topics);
      if (topics.length > 0) githubSavesWithTopics++;
      for (const w of topics) {
        let s = wordSaves.get(w);
        if (!s) wordSaves.set(w, (s = new Set()));
        s.add(r.id);
      }
    }
    if (r.source === "youtube") {
      videoTags.addSave(stringArray(payload.tags, (t) => t.trim().toLowerCase()));
      if (r.creator) channels.addSave([r.creator]);
    }
    if (r.title) titles.addSave(titleWords(r.title));
    const site = siteOf(r.url_canonical);
    if (site) sites.addSave([site]);
  }

  const vocabulary = new Set([...wordSaves.keys()].map(compact).filter((c) => c.length > 0));
  const byKey = new Map<string, string[]>();
  for (const w of wordSaves.keys()) {
    const c = compact(w);
    // A word made only of separators has no compact form; it stays on its own.
    const key = c.length > 0 ? singularKey(c, vocabulary) : w.toLowerCase();
    const list = byKey.get(key);
    if (list) list.push(w);
    else byKey.set(key, [w]);
  }

  const topicGroups: TopicGroup[] = [];
  const ungrouped: TopicWord[] = [];
  for (const [key, words] of byKey) {
    // Coverage counts distinct saves, so a save carrying two variants counts once.
    const covered = new Set<string>();
    for (const w of words) for (const id of wordSaves.get(w)!) covered.add(id);
    const variants = words
      .map((word) => ({ word, saves: wordSaves.get(word)!.size }))
      .sort((a, b) => b.saves - a.saves || a.word.length - b.word.length || (a.word < b.word ? -1 : a.word > b.word ? 1 : 0));
    if (covered.size >= minSaves) {
      topicGroups.push({ key, label: variants[0].word, saves: covered.size, variants });
    } else {
      // Below the threshold: left as they are, still searchable, still open to the agent (D-004).
      ungrouped.push(...variants);
    }
  }
  topicGroups.sort(bySavesThen((g) => g.key));
  ungrouped.sort(bySavesThen((w) => w.word));

  return {
    min_saves: minSaves,
    catalog: { saves: rows.length, github_saves_with_topics: githubSavesWithTopics, topic_words: wordSaves.size },
    topic_groups: topicGroups,
    ungrouped_topic_words: ungrouped,
    clues: {
      video_tags: videoTags.kept(minSaves),
      title_words: titles.kept(minSaves),
      sites: sites.kept(minSaves),
      channels: channels.kept(minSaves),
    },
  };
}

// `pre-kompl subjects gather [--min-saves <n>] [--json]`
export function cmdSubjectsGather(opts: { minSaves?: string; json?: boolean } = {}): void {
  const raw = opts.minSaves ?? String(DEFAULT_MIN_SAVES);
  const minSaves = /^\d+$/.test(raw.trim()) ? Number(raw.trim()) : NaN;
  if (!Number.isSafeInteger(minSaves) || minSaves < 1) {
    console.error(`--min-saves must be a whole number of 1 or more (got "${raw}").`);
    process.exit(1);
  }

  // Read-write open so the first use upgrades the catalog like any other command;
  // the gather itself only reads.
  const db = openDb(loadConfig().dbPath);
  let evidence: SubjectEvidence;
  try {
    evidence = gatherSubjectEvidence(db, minSaves);
  } finally {
    db.close();
  }

  if (opts.json) {
    console.log(JSON.stringify(evidence, null, 2));
    return;
  }

  const c = evidence.catalog;
  console.log(`Subject evidence (groups and clues on at least ${minSaves} saves)`);
  console.log(
    `Catalog: ${c.saves} saves, ${c.github_saves_with_topics} GitHub saves with topics, ${c.topic_words} distinct topic words`
  );

  console.log(`\nTopic groups (spelling rules only): ${evidence.topic_groups.length}`);
  for (const g of evidence.topic_groups) {
    const variants = g.variants.map((v) => `${v.word} (${v.saves})`).join(", ");
    console.log(`  ${g.label}: ${g.saves} saves; variants: ${variants}`);
  }

  console.log(
    `\nUngrouped topic words (below ${minSaves} saves): ${evidence.ungrouped_topic_words.length}. ` +
      `They stay as they are and searchable; --json lists them.`
  );

  console.log(`\nClues (counted, never variants)`);
  const clueLists: Array<[string, CountedValue[]]> = [
    ["Video tags", evidence.clues.video_tags],
    ["Title words", evidence.clues.title_words],
    ["Sites", evidence.clues.sites],
    ["Channels", evidence.clues.channels],
  ];
  for (const [heading, list] of clueLists) {
    console.log(`  ${heading} (${list.length}):`);
    console.log(list.length ? `    ${list.map((x) => `${x.value} (${x.saves})`).join(", ")}` : "    none");
  }
}
