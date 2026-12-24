// After an import, once the list is set (PRD FR-14 and FR-15, UJ-2; FEATURE-010;
// docs/decisions/subject-design.md). A later ingest brings new GitHub topic words and
// new saves; this step runs once at the end of every ingest, after every pipeline has
// written its rows, so the set list stays true without anyone acting:
// - a word already stored as a variant maps through the live join (`subjectLinksSql`)
//   and needs nothing;
// - a new word in the same spelling group as a set subject's stored words joins that
//   stored group, because holding one word holds its whole spelling group (FEATURE-005).
//   Each import that joins words logs one `import_join` row, which `subjects undo`
//   reverses; an undone word is never joined again (undoing it counts as the review);
// - other topic groups that reached the threshold after the list was set wait on the
//   review list, computed live, for the next list proposal;
// - new saves no topic mapping covers wait in the live tagging queue.
// Writes go only to topic_group_variants, subject_changes and the subject_names column
// of instances_fts. No network, no LLM (NFR-1).
import type { DB } from "./db.js";
import { hasSubjectTables, openDb, syncSubjectFts } from "./db.js";
import { loadConfig } from "./config.js";
import { DEFAULT_MIN_SAVES } from "./subject-gather.js";
import { buildTopicIndex, norm, type TopicIndex } from "./subject-list.js";
import { payloadOf, strings } from "./subject-sample.js";
import { saveSubjectStates } from "./subject-tagging.js";
import { listProblems } from "./subject-corrections.js";
import type { Problem } from "./subject-trial.js";
import type { SubjectImportSummary } from "./types.js";

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

function setCount(db: DB): number {
  return (db.prepare("SELECT COUNT(*) AS n FROM subjects WHERE state = 'set'").get() as { n: number }).n;
}

// The review list's baseline: the newest `list_set` row. A catalog set before that row
// existed falls back to its oldest set subject. Null when no list is set.
export function listSetAt(db: DB): number | null {
  const row = db.prepare("SELECT changed_at FROM subject_changes WHERE action = 'list_set' ORDER BY id DESC LIMIT 1").get() as
    | { changed_at: number }
    | undefined;
  if (row) return row.changed_at;
  return (db.prepare("SELECT MIN(created_at) AS t FROM subjects WHERE state = 'set'").get() as { t: number | null }).t;
}

// The sync mark that upkeep and the band history share (FEATURE-035). An ingest writes
// or re-files items, so the newest `ingested_at` moving is the sign a sync happened; an
// ingest that adds nothing is not a new sync, so it counts no run.
export function lastImportAt(db: DB): number {
  return (db.prepare("SELECT COALESCE(MAX(ingested_at), 0) AS t FROM items").get() as { t: number }).t;
}

export interface JoinResult {
  joins: Array<{ subject_id: string; subject_name: string; group_id: string; words: string[] }>;
  not_joined: string[];
}

// Joins new spellings of words a set subject already holds, in one transaction. A
// computed spelling group gets joins only when every stored word in it belongs to one
// set subject: a group bridging two subjects (or touching one that is not set) is left
// to the list-rule report, never resolved by guessing (FU-027). A word whose `norm`
// is another subject's name or stored word would make the rules refuse every later
// correction (duplicate_variant), so it is reported, not joined.
export function joinKnownSpellings(db: DB, now: number, topics: TopicIndex = buildTopicIndex(db)): JoinResult {
  const out: JoinResult = { joins: [], not_joined: [] };
  db.transaction(() => {
    const stored = new Map(
      (db
        .prepare(
          `SELECT v.variant, v.group_id, g.subject_id, s.state, s.name FROM topic_group_variants v
           JOIN topic_groups g ON g.id = v.group_id LEFT JOIN subjects s ON s.id = g.subject_id`
        )
        .all() as Array<{ variant: string; group_id: string; subject_id: string | null; state: string | null; name: string | null }>).map((r) => [r.variant, r])
    );
    const refused = new Set<string>();
    for (const r of db.prepare("SELECT new_json FROM subject_changes WHERE action = 'import_join' AND undone_at IS NOT NULL").all() as Array<{ new_json: string }>) {
      for (const j of (JSON.parse(r.new_json).joins ?? []) as Array<{ words: string[] }>) for (const w of j.words) refused.add(w);
    }
    const owners = new Map<string, Set<string>>();
    const own = (w: string, id: string) => {
      const s = owners.get(norm(w)) ?? new Set<string>();
      s.add(id);
      owners.set(norm(w), s);
    };
    for (const r of stored.values()) if (r.subject_id) own(r.variant, r.subject_id);
    for (const s of db.prepare("SELECT id, name FROM subjects WHERE state = 'set'").all() as Array<{ id: string; name: string }>) own(s.name, s.id);

    const ins = db.prepare("INSERT INTO topic_group_variants (variant, group_id) VALUES (?, ?)");
    for (const g of topics.groups.values()) {
      const held = g.words.map((w) => stored.get(w)).filter((r) => r !== undefined);
      if (held.length === 0) continue;
      const subjectIds = new Set(held.map((r) => r.subject_id));
      const first = [...held].sort((a, b) => (a.group_id < b.group_id ? -1 : a.group_id > b.group_id ? 1 : 0))[0];
      if (subjectIds.size !== 1 || first.subject_id === null || first.state !== "set") continue;
      const words: string[] = [];
      for (const w of g.words) {
        if (stored.has(w) || refused.has(w)) continue;
        if ([...(owners.get(norm(w)) ?? [])].some((id) => id !== first.subject_id)) {
          out.not_joined.push(w);
          continue;
        }
        ins.run(w, first.group_id);
        stored.set(w, { ...first, variant: w });
        own(w, first.subject_id);
        words.push(w);
      }
      if (words.length) out.joins.push({ subject_id: first.subject_id, subject_name: first.name ?? first.subject_id, group_id: first.group_id, words });
    }
    if (out.joins.length === 0) return;
    db.prepare(
      `INSERT INTO subject_changes (changed_at, action, subject_id, old_json, new_json, asked_by, batch_id)
       VALUES (?, 'import_join', NULL, NULL, ?, 'run', NULL)`
    ).run(now, JSON.stringify({ joins: out.joins.map((j) => ({ subject: j.subject_id, group: j.group_id, words: j.words })) }));
    // The saves carrying a joined word show under their subject in keyword search at once.
    syncSubjectFts(db);
  })();
  return out;
}

export interface ReviewGroup { key: string; label: string; saves: number; new_saves: number; variants: Array<{ word: string; saves: number }> }
export interface ReviewList { list_set_at: string | null; min_saves: number; words: number; groups: ReviewGroup[] }

// Live, and reads only: spelling groups on at least `minSaves` saves (D-004) with none
// of their words stored as a variant, that reached the threshold after the list was
// set. Groups at the threshold back then were in front of the proposal that set the
// list and were left out on purpose, so they don't wait again; one-off words below the
// threshold never do. A save counts once per group, whatever its ingest status, as in
// the gather. `fetched_at` is written once, when the instance is created.
export function reviewList(db: DB, minSaves: number, topics: TopicIndex = buildTopicIndex(db)): ReviewList {
  const setAt = listSetAt(db);
  const stored = new Set((db.prepare("SELECT variant FROM topic_group_variants").all() as Array<{ variant: string }>).map((r) => r.variant));
  const all = new Map<string, number>();
  const before = new Map<string, number>();
  const wordSaves = new Map<string, number>();
  const rows = db.prepare("SELECT id, fetched_at, source_payload_json FROM instances WHERE source = 'github'").all() as Array<{
    id: string; fetched_at: number; source_payload_json: string | null;
  }>;
  for (const r of rows) {
    const keys = new Set<string>();
    for (const w of new Set(strings(payloadOf(r.source_payload_json).topics))) {
      const key = topics.byWord.get(w);
      if (key === undefined) continue;
      wordSaves.set(w, (wordSaves.get(w) ?? 0) + 1);
      keys.add(key);
    }
    for (const k of keys) {
      all.set(k, (all.get(k) ?? 0) + 1);
      if (setAt !== null && r.fetched_at <= setAt) before.set(k, (before.get(k) ?? 0) + 1);
    }
  }
  const groups: ReviewGroup[] = [];
  for (const [key, g] of topics.groups) {
    const n = all.get(key) ?? 0;
    const was = before.get(key) ?? 0;
    if (n < minSaves || was >= minSaves || g.words.some((w) => stored.has(w))) continue;
    const variants = g.words.map((word) => ({ word, saves: wordSaves.get(word) ?? 0 }));
    groups.push({ key, label: g.label, saves: n, new_saves: n - was, variants });
  }
  groups.sort((a, b) => b.saves - a.saves || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  return {
    list_set_at: setAt === null ? null : new Date(setAt).toISOString(),
    min_saves: minSaves,
    words: groups.reduce((n, g) => n + g.variants.length, 0),
    groups,
  };
}

// The whole step, run by `ingestFolder` after the pipelines. Null when no list is set,
// so an ingest before the trial writes nothing and prints no subject block. `since` is
// the ingest's start: a save created by it has `fetched_at` at or after it.
export function afterImport(db: DB, since: number): SubjectImportSummary | null {
  if (!hasSubjectTables(db) || setCount(db) === 0) return null;
  const topics = buildTopicIndex(db);
  const joined = joinKnownSpellings(db, Date.now(), topics);
  const review = reviewList(db, DEFAULT_MIN_SAVES, topics);
  const fresh = new Set(
    (db.prepare("SELECT id FROM instances WHERE fetched_at >= ?").all(since) as Array<{ id: string }>).map((r) => r.id)
  );
  let waiting = 0;
  let fromThisImport = 0;
  for (const s of saveSubjectStates(db).values()) {
    if (s.state !== "untagged") continue;
    waiting++;
    if (fresh.has(s.instance_id)) fromThisImport++;
  }
  return {
    joined: joined.joins.map((j) => ({ subject_id: j.subject_id, subject_name: j.subject_name, words: j.words })),
    not_joined: joined.not_joined,
    review: { words: review.words, groups: review.groups.length },
    queue: { waiting, from_this_import: fromThisImport },
    problems: listProblems(db, topics),
  };
}

// ---- CLI -----------------------------------------------------------------------

function refuse(problems: Problem[], json: boolean | undefined): never {
  if (json) console.log(JSON.stringify({ shown: false, problems }, null, 2));
  else {
    console.error(`Refused; nothing was shown (${problems.length} problem${problems.length === 1 ? "" : "s"}):`);
    for (const p of problems) console.error(`  ${p.rule}: ${p.message}`);
  }
  process.exit(1);
}

// `pre-kompl subjects new-words [--min-saves <n>] [--json]`: reads only.
export function cmdSubjectsNewWords(opts: { minSaves?: string; json?: boolean } = {}): void {
  const raw = opts.minSaves ?? String(DEFAULT_MIN_SAVES);
  const minSaves = /^\d+$/.test(raw.trim()) ? Number(raw.trim()) : NaN;
  if (!Number.isSafeInteger(minSaves) || minSaves < 1) {
    console.error(`--min-saves must be a whole number of 1 or more (got "${raw}").`);
    process.exit(1);
  }
  const db = openDb(loadConfig().dbPath);
  let out: ReviewList | null = null;
  try {
    if (hasSubjectTables(db) && setCount(db) > 0) out = reviewList(db, minSaves);
  } finally {
    db.close();
  }
  if (!out) {
    return refuse(
      [{
        rule: "list_not_set",
        message: "The list is not set yet, so no topic word waits for review; `pre-kompl subjects gather` shows every topic group.",
      }],
      opts.json
    );
  }
  const r = out as ReviewList;
  if (opts.json) {
    console.log(JSON.stringify(r, null, 2));
    return;
  }
  console.log(
    `Topic words waiting for review: ${plural(r.words, "word")} in ${plural(r.groups.length, "group")} ` +
      `(groups on at least ${r.min_saves} saves that reached it after the list was set${r.list_set_at ? ` on ${r.list_set_at}` : ""})`
  );
  for (const g of r.groups) {
    console.log(`  ${g.label}: ${g.saves} saves (${g.new_saves} since the list was set); variants: ${g.variants.map((v) => `${v.word} (${v.saves})`).join(", ")}`);
  }
  if (r.groups.length === 0) return;
  console.log(
    "\nNo subject holds these words yet. They stay searchable as GitHub topics (`pre-kompl search --topic`), " +
      "and the next list proposal takes them up."
  );
}
