// Tagging the whole catalog in batches (PRD Amendment 2 Change 1 step 8, FR-26 and
// FR-27; Amendment 1 FR-16 and FR-22; docs/decisions/subject-design.md): once the
// two-run trial is recorded and the list is set, the agent reads the saves still to
// tag, sends its tags in batches, and code runs FEATURE-007's quote check and thin
// rule on every one. Saves the two trial runs disagreed on are stored as unsure. Each
// batch is one change-log row and can be undone as a whole. No network, no LLM, no
// embedding (NFR-1): the agent's answers arrive as files.
//
// Tag intake writes subject_tags and subject_changes rows, plus the subject_names
// column of the FTS rows a batch or its undo touches, so sure tags show in keyword
// search at once (FEATURE-009). No save, item, title, folder path or topic word is
// touched. FEATURE-013 adds the re-tag offer (`queue --retag`, `tag --retag`): a re-tag
// replaces the save's live tag, and undoing it puts the replaced tag back.
import { randomUUID } from "node:crypto";
import type { DB } from "./db.js";
import { openDb, syncSubjectFts } from "./db.js";
import { loadConfig } from "./config.js";
import { readInput } from "./subject-sample.js";
import {
  checkQuote, checkTag, DEFAULT_MIN_OWN_TEXT, loadSaveEvidence, longestMatch, placeholderWish, QUOTE_MIN_CHARS, quoteChars, saveFields, shortWish, weakQuote,
  type CheckedTag, type SaveEvidence,
} from "./subject-checks.js";
import { coveredByTopicMapping, findTrialSample, trialAnswers, trialState, type Problem } from "./subject-trial.js";
import { norm } from "./subject-list.js";

// A batch size the agent can take in one go, not a rule.
export const DEFAULT_QUEUE_LIMIT = 50;

// ---- shared reads (FEATURE-012, FEATURE-015 and FEATURE-006 reuse them) ----------

// The gates run in a fixed order; the first that holds is the only message.
export function tagGate(db: DB): Problem | null {
  // A set list is in use, whatever the newest trial is: during FEATURE-013's
  // re-proposal the newest trial is the new list's, and the old list keeps working.
  if (db.prepare("SELECT 1 FROM subjects WHERE state = 'set' LIMIT 1").get()) return null;
  const sample = findTrialSample(db);
  // D-029: the trial is optional, so with no trial drawn the one thing missing is a set list.
  if (!sample) {
    return {
      rule: "list_not_set",
      message:
        "The list is not set yet; store a proposed list with `pre-kompl subjects propose` and set it with `pre-kompl subjects set` (the trial is optional).",
    };
  }
  const state = trialState(db, sample);
  if (state === "waiting_for_runs") {
    return { rule: "trial_not_complete", message: "The trial is not complete; send both runs, or run 1 and `pre-kompl subjects single-run`." };
  }
  if (state !== "list_set") {
    return {
      rule: "list_not_set",
      message: "The list is not set yet; submit the one fix round with `pre-kompl subjects propose`, or keep the list with `pre-kompl subjects set`.",
    };
  }
  return null;
}

// The trial behind the set list: the one the newest `list_set` row names, so a later
// trial (FEATURE-013's re-proposal) can't change which disagreements count. A row with
// `trial: null` (a list set without a trial, FEATURE-032) means no disagreements: after
// a re-proposal set that way, the old list's trial must not mark saves unsure again. The
// newest trial is the fallback only when no list was ever set.
function setListTrial(db: DB): string | null {
  const row = db
    .prepare("SELECT json_extract(new_json, '$.trial') AS trial FROM subject_changes WHERE action = 'list_set' ORDER BY id DESC LIMIT 1")
    .get() as { trial: string | null } | undefined;
  if (row) return row.trial ?? null;
  return findTrialSample(db)?.id ?? null;
}

// The saves the two trial runs answered differently. The answers compare the checked
// subjects (or "no_fit") with the thin rule set aside, the same definition as the
// trial's agreement figure. A single run has no second answer, so it disagrees on
// nothing and no save is made unsure by this rule. After a fix round the answers still
// name the retired subjects' ids, which is what the runs said.
export function trialDisagreed(db: DB): Set<string> {
  const out = new Set<string>();
  const trial = setListTrial(db);
  if (!trial) return out;
  for (const [save, a] of trialAnswers(db, trial)) {
    if (a.run1 !== null && a.run2 !== null && a.run1 !== a.run2) out.add(save);
  }
  return out;
}

export interface SaveSubjectState {
  instance_id: string;
  state: "topic" | "subject" | "unsure" | "no_fit" | "untagged";
  subject_id: string | null;
  batch_id: string | null;
}

// One entry per instance, whatever its ingest status. A live batch tag decides first,
// then a topic mapping, else the save is not yet tagged. Trial tags (`trial_run_id`
// set, `batch_id` NULL) never count: they are trial evidence (FU-018), and trial saves
// are tagged again in batches.
export function saveSubjectStates(db: DB): Map<string, SaveSubjectState> {
  const live = new Map<string, { outcome: string; subject_id: string | null; batch_id: string }>();
  for (const t of db
    .prepare("SELECT instance_id, outcome, subject_id, batch_id FROM subject_tags WHERE batch_id IS NOT NULL ORDER BY created_at, id")
    .all() as Array<{ instance_id: string; outcome: string; subject_id: string | null; batch_id: string }>) {
    live.set(t.instance_id, t);
  }
  const covered = coveredByTopicMapping(db);
  const out = new Map<string, SaveSubjectState>();
  for (const r of db.prepare("SELECT id FROM instances ORDER BY id").all() as Array<{ id: string }>) {
    const t = live.get(r.id);
    if (t) {
      const state = t.outcome === "subject" || t.outcome === "unsure" || t.outcome === "no_fit" ? t.outcome : "untagged";
      out.set(r.id, { instance_id: r.id, state, subject_id: t.subject_id, batch_id: t.batch_id });
    } else if (covered.has(r.id)) {
      out.set(r.id, { instance_id: r.id, state: "topic", subject_id: null, batch_id: null });
    } else {
      out.set(r.id, { instance_id: r.id, state: "untagged", subject_id: null, batch_id: null });
    }
  }
  return out;
}

export interface SubjectCounts {
  with_subject: number;
  through_topics: number;
  tagged: number;
  unsure: number;
  no_fit: number;
  not_yet_tagged: number;
  saves: number;
}

// An exact partition: with_subject + unsure + no_fit + not_yet_tagged = saves.
export function subjectCounts(db: DB): SubjectCounts {
  const c = { topic: 0, subject: 0, unsure: 0, no_fit: 0, untagged: 0 };
  const states = saveSubjectStates(db);
  for (const s of states.values()) c[s.state]++;
  return {
    with_subject: c.topic + c.subject,
    through_topics: c.topic,
    tagged: c.subject,
    unsure: c.unsure,
    no_fit: c.no_fit,
    not_yet_tagged: c.untagged,
    saves: states.size,
  };
}

function remainingCount(db: DB): number {
  let n = 0;
  for (const s of saveSubjectStates(db).values()) if (s.state === "untagged") n++;
  return n;
}

interface BatchRow { id: number; changed_at: number; new_json: string; undone_at: number | null }

function batchRow(db: DB, batchId: string): BatchRow | undefined {
  return db
    .prepare("SELECT id, changed_at, new_json, undone_at FROM subject_changes WHERE action = 'tag_batch' AND batch_id = ? LIMIT 1")
    .get(batchId) as BatchRow | undefined;
}

// ---- re-tags (FEATURE-013, FU-019) --------------------------------------------------

export interface TagRow {
  id: string; instance_id: string; subject_id: string | null; outcome: string; quote: string | null; wish: string | null;
  made_by: string; trial_run_id: string | null; batch_id: string; created_at: number;
}

// A re-tag batch's `old_json` holds the rows it replaced; a plain batch's is NULL.
function replacedRows(db: DB, changeId: number): TagRow[] | null {
  const r = db.prepare("SELECT old_json FROM subject_changes WHERE id = ?").get(changeId) as { old_json: string | null } | undefined;
  if (!r?.old_json) return null;
  const old = JSON.parse(r.old_json) as { replaced?: TagRow[] };
  return Array.isArray(old.replaced) ? old.replaced : null;
}

// FR-31's "at most twice": an answered retry is a live re-tag batch that replaced an
// unsure tag of the save. Listing a save writes nothing, so only answers count, and an
// undone re-tag batch gives its retry back.
export const RETRY_LIMIT = 2;

export function retriesOf(db: DB): Map<string, number> {
  const out = new Map<string, number>();
  const rows = db
    .prepare("SELECT old_json FROM subject_changes WHERE action = 'tag_batch' AND undone_at IS NULL AND old_json IS NOT NULL")
    .all() as Array<{ old_json: string }>;
  for (const r of rows) {
    const old = JSON.parse(r.old_json) as { replaced?: TagRow[] };
    for (const t of old.replaced ?? []) if (t.outcome === "unsure") out.set(t.instance_id, (out.get(t.instance_id) ?? 0) + 1);
  }
  return out;
}

export type RetagReason = "retry" | "no_fit_after_new_subject" | "names_new_subject";

export interface RetagEntry {
  reasons: RetagReason[];
  new_subjects: Array<{ id: string; name: string }>;
  retries: number;
  current: TagRow;
}

// The set subjects new on the list, each with the time it became new: one added from
// wishes or by a split is new from its creation; one a re-proposal brought is new from
// the `list_set` row that set it, since it was stored (and created) at propose time and
// tags written between then and the set never saw it.
function newSubjects(db: DB): Array<{ id: string; name: string; created_at: number }> {
  const at = new Map<string, number>();
  for (const s of db.prepare("SELECT id, created_at FROM subjects WHERE state = 'set' AND origin IN ('wish', 'split')").all() as Array<{ id: string; created_at: number }>) {
    at.set(s.id, s.created_at);
  }
  for (const r of db.prepare("SELECT changed_at, new_json FROM subject_changes WHERE action = 'list_set' ORDER BY id").all() as Array<{ changed_at: number; new_json: string | null }>) {
    let ids: unknown = null;
    try {
      ids = r.new_json ? (JSON.parse(r.new_json) as { replaced?: { new?: unknown } }).replaced?.new : null;
    } catch {
      // A row that is not JSON names no subject.
    }
    if (Array.isArray(ids)) for (const id of ids) if (typeof id === "string") at.set(id, r.changed_at);
  }
  if (at.size === 0) return [];
  const set = db.prepare("SELECT id, name FROM subjects WHERE state = 'set'").all() as Array<{ id: string; name: string }>;
  return set
    .filter((s) => at.has(s.id))
    .map((s) => ({ id: s.id, name: s.name, created_at: at.get(s.id)! }))
    .sort((a, b) => a.created_at - b.created_at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

// The re-tag offer, over live batch tags only (FU-019: one per save). "New subject"
// means a set subject new on the list (`newSubjects`: from wishes, a split or a
// re-proposal) after the save's tag was written; corrections other than a split create
// no subject (FU-042 item 2). A save names a new subject when the subject's name or one
// of its topic words passes the quote check's whole-word loose match in the save's own
// text, so a folder name never counts. An unsure save already retried twice is left out
// for every reason and counted instead: it stays unsure (FR-31).
export function retagOffer(db: DB): { offer: Map<string, RetagEntry>; retry_limit: number } {
  const offer = new Map<string, RetagEntry>();
  let retryLimit = 0;
  const live = db.prepare("SELECT * FROM subject_tags WHERE batch_id IS NOT NULL ORDER BY instance_id").all() as TagRow[];
  const fresh = newSubjects(db);
  const wordsOf = db.prepare("SELECT v.variant FROM topic_group_variants v JOIN topic_groups g ON g.id = v.group_id WHERE g.subject_id = ?");
  const subjectsNew = fresh.map((w) => ({ ...w, words: [w.name, ...(wordsOf.all(w.id) as Array<{ variant: string }>).map((r) => r.variant)] }));
  const retries = retriesOf(db);
  const evidence = subjectsNew.length ? loadSaveEvidence(db, live.map((t) => t.instance_id)) : new Map<string, SaveEvidence>();
  for (const t of live) {
    const reasons: RetagReason[] = [];
    const named = new Map<string, { id: string; name: string }>();
    const newer = subjectsNew.filter((w) => w.created_at > t.created_at && w.id !== t.subject_id);
    if (t.outcome === "unsure") reasons.push("retry");
    if (t.outcome === "no_fit" && newer.length) {
      reasons.push("no_fit_after_new_subject");
      for (const w of newer) named.set(w.id, { id: w.id, name: w.name });
    }
    const ev = evidence.get(t.instance_id);
    if (ev) {
      const hits = newer.filter((w) => w.words.some((word) => checkQuote(word, ev).found_in !== null));
      if (hits.length) {
        reasons.push("names_new_subject");
        for (const w of hits) named.set(w.id, { id: w.id, name: w.name });
      }
    }
    if (reasons.length === 0) continue;
    const n = retries.get(t.instance_id) ?? 0;
    if (t.outcome === "unsure" && n >= RETRY_LIMIT) {
      retryLimit++;
      continue;
    }
    offer.set(t.instance_id, { reasons, new_subjects: [...named.values()], retries: n, current: t });
  }
  return { offer, retry_limit: retryLimit };
}

// Removes a whole batch's tags, so its saves are "not yet tagged" again, marks the
// batch undone and logs the undo, in one transaction (nested in the caller's when
// there is one). The tag rows go, but the `tag_batch` row keeps a full copy, so every
// reader of live tags uses one rule (`batch_id IS NOT NULL`) with no "undone" filter
// to forget. A plain batch only ever took untagged, uncovered saves, so removing its
// rows is exactly the state before it. Since FEATURE-010 a split or retire can return a
// batch's saves to the queue and a later batch may tag them again; deleting by
// `batch_id` still removes only this batch's rows, and the correction's undo skips the
// tags of a batch undone in the meantime. A merge moves rows to another subject with
// their batch_id, so they still go with their batch.
//
// A re-tag batch (FEATURE-013) replaced live tags, one per save (FU-019), and its
// `old_json.replaced` keeps those rows in full. Undo puts each back with its own id,
// unless its own batch was undone in the meantime or the save has a live tag again;
// those are counted as not restored rather than guessed at.
export function undoBatch(
  db: DB,
  batchId: string,
  askedBy: "user" | "agent"
):
  | { undone: true; tags_removed: number; saves: string[]; restored: number; not_restored: number }
  | { undone: false; problem: Problem } {
  const row = batchRow(db, batchId);
  if (!row) return { undone: false, problem: { rule: "unknown_batch", message: `There is no tag batch "${batchId}".` } };
  if (row.undone_at !== null) {
    return {
      undone: false,
      problem: { rule: "batch_already_undone", message: `Batch ${batchId} was already undone on ${new Date(row.undone_at).toISOString()}.` },
    };
  }
  let result = { tags_removed: 0, saves: [] as string[], restored: 0, not_restored: 0 };
  db.transaction(() => {
    const now = Date.now();
    const saves = (db.prepare("SELECT instance_id FROM subject_tags WHERE batch_id = ? ORDER BY instance_id").all(batchId) as Array<{ instance_id: string }>)
      .map((r) => r.instance_id);
    const removed = db.prepare("DELETE FROM subject_tags WHERE batch_id = ?").run(batchId).changes;
    const replaced = replacedRows(db, row.id);
    let restored = 0;
    let notRestored = 0;
    if (replaced) {
      const undoneBatch = db.prepare("SELECT 1 FROM subject_changes WHERE action = 'tag_batch' AND batch_id = ? AND undone_at IS NOT NULL LIMIT 1");
      const liveTag = db.prepare("SELECT 1 FROM subject_tags WHERE instance_id = ? AND batch_id IS NOT NULL LIMIT 1");
      const subjectExists = db.prepare("SELECT 1 FROM subjects WHERE id = ?");
      const ins = db.prepare(
        `INSERT INTO subject_tags (id, instance_id, subject_id, outcome, quote, wish, made_by, trial_run_id, batch_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const t of replaced) {
        if (undoneBatch.get(t.batch_id) || liveTag.get(t.instance_id) || (t.subject_id !== null && !subjectExists.get(t.subject_id))) {
          notRestored++;
          continue;
        }
        ins.run(t.id, t.instance_id, t.subject_id, t.outcome, t.quote, t.wish, t.made_by, t.trial_run_id, t.batch_id, t.created_at);
        restored++;
      }
    }
    db.prepare("UPDATE subject_changes SET undone_at = ? WHERE id = ?").run(now, row.id);
    const record: Record<string, unknown> = { batch: batchId, undoes_change_id: row.id, tags_removed: removed, saves };
    if (replaced) Object.assign(record, { restored, not_restored: notRestored });
    db.prepare(
      `INSERT INTO subject_changes (changed_at, action, subject_id, old_json, new_json, asked_by, batch_id)
       VALUES (?, 'tag_batch_undo', NULL, NULL, ?, ?, ?)`
    ).run(now, JSON.stringify(record), askedBy, batchId);
    result = { tags_removed: removed, saves, restored, not_restored: notRestored };
    // Nested inside undoLast this runs twice; the second finds nothing to change.
    syncSubjectFts(db);
  })();
  return { undone: true, ...result };
}

// ---- option parsing and output helpers -------------------------------------------

// subject-trial.ts keeps its own copy unexported; this is the same rule.
function wholeNumber(flag: string, v: string, min: number): number {
  const n = /^\d+$/.test(v.trim()) ? Number(v.trim()) : NaN;
  if (!Number.isSafeInteger(n) || n < min) {
    console.error(`${flag} must be a whole number of ${min} or more (got "${v}").`);
    process.exit(1);
  }
  return n;
}

// `key` names the false flag under --json: `stored` for a batch, `undone` for an
// undo, `shown` for the read commands.
function refuse(problems: Problem[], json: boolean | undefined, what: string, key: "stored" | "undone" | "shown"): never {
  if (json) console.log(JSON.stringify({ [key]: false, problems }, null, 2));
  else {
    console.error(`Refused; ${what} (${problems.length} problem${problems.length === 1 ? "" : "s"}):`);
    for (const p of problems) console.error(`  ${p.rule}: ${p.message}`);
  }
  process.exit(1);
}

interface ListSubject { id: string; name: string; for: string | null; not_for: string | null }

function setSubjects(db: DB): ListSubject[] {
  return (db.prepare("SELECT id, name, for_note, not_for_note FROM subjects WHERE state = 'set'").all() as Array<{
    id: string; name: string; for_note: string | null; not_for_note: string | null;
  }>)
    .map((s) => ({ id: s.id, name: s.name, for: s.for_note, not_for: s.not_for_note }))
    .sort((a, b) => (norm(a.name) < norm(b.name) ? -1 : norm(a.name) > norm(b.name) ? 1 : 0));
}

const iso = (ms: number) => new Date(ms).toISOString();

// ---- `pre-kompl subjects queue` ---------------------------------------------------

interface QueueSave {
  id: string;
  source: string;
  kind: string;
  title: string | null;
  description: string | null;
  address: string;
  folder_words: string[];
  video_tags: string[];
  ingest_status: string;
  partial_reason: string | null;
}

// The evidence the queue shows for each save, in the order given.
function queueEvidence(db: DB, ids: string[]): Array<QueueSave & { folder: string }> {
  const evidence = loadSaveEvidence(db, ids);
  const kindOf = db.prepare("SELECT kind FROM instances WHERE id = ?");
  return ids
    .map((id) => evidence.get(id))
    .filter((e): e is SaveEvidence => e !== undefined)
    .map((e) => ({
      id: e.id,
      source: e.source,
      kind: (kindOf.get(e.id) as { kind: string }).kind,
      title: e.title,
      description: e.description,
      address: e.address,
      folder_words: e.folder_words,
      video_tags: e.video_tags,
      ingest_status: e.ingest_status,
      partial_reason: e.partial_reason,
      folder: e.folder_paths[0]?.split("|").join(" > ") || "(no folder)",
    }));
}

// The unsure reason lives in the batch's log row; read each batch once.
function unsureReasons(db: DB): (batch: string, save: string) => BatchUnsureReason {
  const reasons = new Map<string, Map<string, BatchUnsureReason>>();
  return (batch, save) => {
    if (!reasons.has(batch)) {
      const row = batchRow(db, batch);
      reasons.set(batch, new Map(row ? parseBatchRow(row).tags.map((t) => [t.save, t.unsure_reason]) : []));
    }
    return reasons.get(batch)!.get(save) ?? null;
  };
}

// `pre-kompl subjects queue --retag [--limit <n>] [--json]` (FEATURE-013): the re-tag
// offer, in instance-id order, with the queue's evidence and each save's live tag.
function retagQueue(opts: { limit?: string; json?: boolean }): void {
  const limit = opts.limit === undefined ? DEFAULT_QUEUE_LIMIT : wholeNumber("--limit", opts.limit, 1);
  const db = openDb(loadConfig().dbPath);
  let gate: Problem | null = null;
  let json: Record<string, unknown> | null = null;
  let lines: string[] = [];
  try {
    gate = tagGate(db);
    if (!gate) {
      const { offer, retry_limit } = retagOffer(db);
      const ids = [...offer.keys()];
      const shown = queueEvidence(db, ids.slice(0, limit));
      const subjectName = db.prepare("SELECT name FROM subjects WHERE id = ?");
      const reasonOf = unsureReasons(db);
      const saves = shown.map(({ folder, ...s }) => {
        const e = offer.get(s.id)!;
        const c = e.current;
        return {
          ...s,
          current: {
            outcome: c.outcome,
            subject_id: c.subject_id,
            subject_name: c.subject_id ? (subjectName.get(c.subject_id) as { name: string } | undefined)?.name ?? null : null,
            wish: c.wish,
            unsure_reason: c.outcome === "unsure" ? reasonOf(c.batch_id, c.instance_id) : null,
            batch: c.batch_id,
          },
          reasons: e.reasons,
          new_subjects: e.new_subjects,
          retries: e.retries,
          folder,
        };
      });
      json = {
        list_state: "set",
        offer: "retag",
        remaining: ids.length,
        shown: saves.length,
        limit,
        not_offered: { retry_limit },
        subjects: setSubjects(db),
        saves: saves.map(({ folder: _f, ...s }) => s),
      };
      lines = [`${ids.length} saves offered for re-tagging (showing ${saves.length}); ${retry_limit} unsure saves stay unsure after ${RETRY_LIMIT} retries`];
      for (const s of saves) {
        const now = s.current.subject_name ? `${s.current.outcome} "${s.current.subject_name}"` : s.current.outcome;
        lines.push(`  ${s.id}  ${s.folder}  ${s.title ?? "(no title)"}  [now ${now}; ${s.reasons.join(", ")}]`);
      }
      lines.push(
        "\n`pre-kompl subjects queue --retag --json` gives each save's evidence, its live tag and the set list; " +
          "send the new answers with `pre-kompl subjects tag <file|-> --retag`."
      );
    }
  } finally {
    db.close();
  }
  if (gate || !json) return refuse(gate ? [gate] : [], opts.json, "no queue was shown", "shown");
  if (opts.json) console.log(JSON.stringify(json, null, 2));
  else for (const l of lines) console.log(l);
}

// `pre-kompl subjects queue [--limit <n>] [--json]`
// The saves still to tag, in instance-id order so an agent that stopped sees the same
// order next time. Trial-disagreed saves are not marked: the agent answers them like
// any other save, and code makes them unsure.
export function cmdSubjectsQueue(opts: { limit?: string; json?: boolean; retag?: boolean } = {}): void {
  if (opts.retag) return retagQueue(opts);
  const limit = opts.limit === undefined ? DEFAULT_QUEUE_LIMIT : wholeNumber("--limit", opts.limit, 1);
  const db = openDb(loadConfig().dbPath);
  let gate: Problem | null = null;
  let out: { remaining: number; subjects: ListSubject[]; saves: Array<QueueSave & { folder: string }> } | null = null;
  try {
    gate = tagGate(db);
    if (!gate) {
      const untagged = [...saveSubjectStates(db).values()].filter((s) => s.state === "untagged").map((s) => s.instance_id);
      const shown = untagged.slice(0, limit);
      out = { remaining: untagged.length, subjects: setSubjects(db), saves: queueEvidence(db, shown) };
    }
  } finally {
    db.close();
  }
  if (gate || !out) return refuse(gate ? [gate] : [], opts.json, "no queue was shown", "shown");
  const q = out as { remaining: number; subjects: ListSubject[]; saves: Array<QueueSave & { folder: string }> };
  if (opts.json) {
    console.log(
      JSON.stringify(
        {
          list_state: "set",
          remaining: q.remaining,
          shown: q.saves.length,
          limit,
          subjects: q.subjects,
          saves: q.saves.map(({ folder: _folder, ...s }) => s),
        },
        null,
        2
      )
    );
    return;
  }
  console.log(`${q.remaining} saves still to tag (showing ${q.saves.length})`);
  for (const s of q.saves) console.log(`  ${s.id}  ${s.source}  ${s.folder}  ${s.title ?? "(no title)"}`);
  console.log(
    "\n`pre-kompl subjects queue --json` gives each save's evidence and the set list with its notes; " +
      "send tags with `pre-kompl subjects tag <file|->`."
  );
}

// ---- `pre-kompl subjects tag` -----------------------------------------------------

interface RawTag { save: string; subject: string | null; quote: string | null; wish: string | null }

// The trial run's tag shape without `run` and `fresh_context`; other top-level keys
// are ignored.
function parseBatch(text: string): { tags: RawTag[]; problems: Problem[] } {
  const shape = 'The file must be JSON of the shape { "tags": [ { "save", "subject", "quote" } or { "save", "subject": null, "wish" } ] }.';
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return { tags: [], problems: [{ rule: "bad_shape", message: `The file is not valid JSON: ${(e as Error).message}` }] };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { tags: [], problems: [{ rule: "bad_shape", message: shape }] };
  const o = parsed as Record<string, unknown>;
  if (!Array.isArray(o.tags)) return { tags: [], problems: [{ rule: "bad_shape", message: shape }] };
  if (o.tags.length === 0) return { tags: [], problems: [{ rule: "no_tags", message: 'The batch holds no tags; send at least one in "tags".' }] };
  const problems: Problem[] = [];
  const tags: RawTag[] = [];
  const optStr = (v: unknown) => v === undefined || v === null || typeof v === "string";
  o.tags.forEach((t, i) => {
    const pos = `tag ${i + 1}`;
    if (!t || typeof t !== "object" || Array.isArray(t)) {
      problems.push({ rule: "bad_shape", message: `${pos} is not an object.` });
      return;
    }
    const r = t as Record<string, unknown>;
    const bad: string[] = [];
    if (typeof r.save !== "string" || r.save.trim() === "") bad.push(`"save" must be a save id`);
    for (const f of ["subject", "quote", "wish"]) if (!optStr(r[f])) bad.push(`"${f}" must be a string or null`);
    if (bad.length) {
      problems.push({ rule: "bad_shape", message: `${pos}: ${bad.join("; ")}.` });
      return;
    }
    const s = (v: unknown) => (typeof v === "string" ? v : null);
    tags.push({ save: (r.save as string).trim(), subject: s(r.subject), quote: s(r.quote), wish: s(r.wish) });
  });
  return { tags, problems };
}

// D-026: a save whose quote failed is refused once, then stored as unsure
// (`quote_failed`) under the subject the agent named. The strikes are not undoable
// state, so they sit in meta, not the change log: written only when a batch is
// refused, cleared for every save of a stored batch. A missing or malformed value
// reads as no strikes, so older catalogs need no step.
const STRIKES_KEY = "subject_quote_strikes";
type StrikeKind = "quote" | "wish";
interface Strike { kinds: Set<StrikeKind>; at: number }

// A strike is the memory of one refusal, waiting for its resend; in every recorded run
// the resend came within minutes. Past an hour it is an old answer, and a much later
// batch with that save gets its own first refusal (week-03 review note). The worst case
// of an expired strike is one more refusal. Each strike carries its time; an
// older-shape value (kinds with no time) reads as no strike.
const STRIKE_MAX_AGE_MS = 60 * 60 * 1000;

function readStrikes(db: DB, now: number): Map<string, Strike> {
  const raw = (db.prepare("SELECT value FROM meta WHERE key = ?").get(STRIKES_KEY) as { value: string } | undefined)?.value;
  const out = new Map<string, Strike>();
  if (!raw) return out;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return out;
    for (const [save, v] of Object.entries(parsed as Record<string, unknown>)) {
      const s = v as { kinds?: unknown; at?: unknown } | null;
      if (!s || typeof s !== "object" || !Array.isArray(s.kinds) || typeof s.at !== "number") continue;
      if (now - s.at > STRIKE_MAX_AGE_MS) continue;
      const kinds = new Set(s.kinds.filter((k): k is StrikeKind => k === "quote" || k === "wish"));
      if (kinds.size) out.set(save, { kinds, at: s.at });
    }
  } catch {
    // A malformed value counts as no strikes: the worst case is one more refusal.
  }
  return out;
}

function writeStrikes(db: DB, strikes: Map<string, Strike>): void {
  const live = [...strikes].filter(([, s]) => s.kinds.size > 0);
  if (live.length === 0) db.prepare("DELETE FROM meta WHERE key = ?").run(STRIKES_KEY);
  else
    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)").run(
      STRIKES_KEY,
      JSON.stringify(Object.fromEntries(live.map(([save, s]) => [save, { kinds: [...s.kinds], at: s.at }])))
    );
}

// `dead_page` is no longer written (D-025); it stays in the type so old batch rows
// still print in `review` and `queue --retag`.
type BatchUnsureReason = CheckedTag["unsure_reason"] | "trial_disagreed" | "quote_failed" | "dead_page";

interface BatchTag {
  save: string;
  outcome: CheckedTag["outcome"];
  subject_id: string | null;
  subject_name: string | null;
  quote: string | null;
  wish: string | null;
  check: CheckedTag["check"];
  found_in: CheckedTag["found_in"];
  unsure_reason: BatchUnsureReason;
  own_text_length: number;
  // The placeholder wish a second round stored as no wish (D-027).
  dropped_wish?: string;
  // D-039: a short wish ("AI") kept on its save as a tag word, never offered as a subject.
  short_wish?: true;
}

// `pre-kompl subjects tag <file|-> [--min-own-text <n>] [--json]`
// With `--retag` (FEATURE-013) every save must be on the re-tag offer, and each new tag
// replaces the save's live tag in the same transaction (FU-019: one live batch tag per
// save); the replaced rows are logged in full in `old_json`, so `undo-batch` puts them
// back. A re-tag is a fresh answer with the current list, so the trial-disagreed rule
// is not applied to it.
export function cmdSubjectsTag(file: string, opts: { json?: boolean; minOwnText?: string; retag?: boolean } = {}): void {
  const minOwnText = opts.minOwnText === undefined ? DEFAULT_MIN_OWN_TEXT : wholeNumber("--min-own-text", opts.minOwnText, 0);
  const input = parseBatch(readInput(file));
  if (input.problems.length) refuse(input.problems, opts.json, "the batch was not stored", "stored");
  const retag = opts.retag === true;

  const db = openDb(loadConfig().dbPath);
  let problems: Problem[] = [];
  let out: { batch: string; results: Array<BatchTag & { partial_reason: string | null }>; remaining: number; replaced: number } | null = null;
  try {
    const gate = tagGate(db);
    if (gate) {
      problems = [gate];
    } else {
      const offered = retag ? retagOffer(db).offer : new Map<string, RetagEntry>();
      const retries = retag ? retriesOf(db) : new Map<string, number>();
      const states = saveSubjectStates(db);
      const subjects = setSubjects(db);
      const byId = new Map(subjects.map((s) => [s.id, s]));
      const byName = new Map(subjects.map((s) => [norm(s.name), s]));
      const seen = new Set<string>();
      const answers: Array<{ save: string; subject: ListSubject | null; quote: string | null; wish: string | null }> = [];
      for (const t of input.tags) {
        const state = states.get(t.save);
        if (!state) {
          problems.push({ rule: "unknown_save", message: `"${t.save}" is not a save in the catalog.` });
          continue;
        }
        if (seen.has(t.save)) {
          problems.push({ rule: "duplicate_save", message: `${t.save} is answered more than once; a batch answers each save once.` });
          continue;
        }
        seen.add(t.save);
        if (state.state === "topic") {
          problems.push({ rule: "covered_by_topic", message: `${t.save} already has a subject through its GitHub topic words; it is not tagged.` });
          continue;
        }
        if (retag && !offered.has(t.save)) {
          if (state.state === "unsure" && (retries.get(t.save) ?? 0) >= RETRY_LIMIT) {
            problems.push({ rule: "retry_limit", message: `${t.save} stays unsure: it was retried twice with the list (FR-31).` });
          } else if (state.state === "untagged") {
            problems.push({ rule: "not_offered", message: `${t.save} is not tagged yet, so there is nothing to re-tag; send it in a plain batch (without --retag).` });
          } else {
            problems.push({ rule: "not_offered", message: `${t.save} is not on the re-tag offer; see \`pre-kompl subjects queue --retag\`.` });
          }
          continue;
        }
        if (!retag && state.state !== "untagged") {
          problems.push({
            rule: "already_tagged",
            message:
              `${t.save} is already tagged in batch ${state.batch_id}; undo that batch first with \`pre-kompl subjects undo-batch ${state.batch_id}\`, ` +
              "or, if it is offered for re-tagging, answer it again through `pre-kompl subjects queue --retag` and `subjects tag --retag`.",
          });
          continue;
        }
        if (t.subject !== null) {
          const subject = byId.get(t.subject.trim()) ?? byName.get(norm(t.subject));
          if (!subject) {
            problems.push({
              rule: "unknown_subject",
              message:
                `Tag for ${t.save}: "${t.subject}" is not a subject on the set list. Name a subject by its id or name from ` +
                '`pre-kompl subjects queue --json`, or send "subject": null with a "wish" for "no subject fits".',
            });
            continue;
          }
          if (t.quote === null || t.quote.trim() === "") {
            problems.push({ rule: "missing_quote", message: `Tag for ${t.save} names "${subject.name}" but has no quote from the save.` });
            continue;
          }
          if (quoteChars(t.quote) < QUOTE_MIN_CHARS) {
            problems.push({
              rule: "quote_too_short",
              message: `Tag for ${t.save}: the quote "${t.quote}" has under ${QUOTE_MIN_CHARS} letters or digits; quote more words from the save.`,
            });
            continue;
          }
          answers.push({ save: t.save, subject, quote: t.quote.trim(), wish: null });
        } else {
          if (t.wish === null || t.wish.trim() === "") {
            problems.push({ rule: "missing_wish", message: `Tag for ${t.save} says no subject fits but names no wished-for subject ("wish").` });
            continue;
          }
          answers.push({ save: t.save, subject: null, quote: t.quote?.trim() || null, wish: t.wish.trim() });
        }
      }

      let checked: Array<BatchTag & { partial_reason: string | null }> = [];
      if (problems.length === 0) {
        const evidence = loadSaveEvidence(db, answers.map((a) => a.save));
        const disagreed = retag ? new Set<string>() : trialDisagreed(db);
        const readAt = Date.now();
        const strikes = readStrikes(db, readAt);
        const struck = (save: string, kind: StrikeKind) => strikes.get(save)?.kinds.has(kind) === true;
        const newStrikes: Array<[string, StrikeKind]> = [];
        const results: Array<BatchTag & { partial_reason: string | null }> = answers.map((a) => {
          const ev = evidence.get(a.save)!;
          // FEATURE-007's checks: the quote check, then the thin rule.
          const c = checkTag(ev, { subject_id: a.subject?.id ?? null, subject_name: a.subject?.name ?? null, quote: a.quote, wish: a.wish }, minOwnText);
          let outcome = c.outcome;
          let unsure_reason: BatchUnsureReason = c.unsure_reason;
          let subject_id = c.subject_id;
          let wish = c.wish;
          let check = c.check;
          let dropped_wish: string | undefined;
          // D-026: a missing or weak quote is refused once with the save's fields, then
          // stored as unsure under the named subject. A thin save is not struck: it is
          // unsure anyway, so a resend would buy nothing.
          const failed =
            a.subject === null || c.unsure_reason !== null ? null
            : c.check === "quote_not_found" || c.check === "quote_only_in_folder" ? "missing"
            : c.check === "quote_found" && weakQuote(a.quote ?? "", ev) ? "weak"
            : null;
          if (failed !== null && a.subject !== null) {
            if (failed === "weak") check = "quote_too_weak";
            if (struck(a.save, "quote")) {
              outcome = "unsure";
              unsure_reason = "quote_failed";
              subject_id = a.subject.id;
              wish = null;
            } else {
              const lm = longestMatch(a.quote ?? "", ev);
              const fields = saveFields(ev);
              const why =
                failed === "weak" ? "is found but holds only stopwords or address parts"
                : c.check === "quote_only_in_folder" ? "is found only in a folder name, not in the save's own text"
                : "is not in the save's own text";
              problems.push({
                rule: failed === "weak" ? "quote_too_weak" : "quote_not_found",
                message:
                  `Tag for ${a.save} names "${a.subject.name}", but the quote "${a.quote}" ${why}. ` +
                  `Title: "${fields.title}"; description: "${fields.description}"; address: ${fields.address}` +
                  `${fields.video_tags ? `; video tags: ${fields.video_tags}` : ""}. ` +
                  `Longest match: ${lm ? `"${lm.words}" in the ${lm.field}` : "none"}. ` +
                  `Send this save once more with words copied from these fields, or answer "subject": null with a wish; ` +
                  `a second miss is stored as unsure under "${a.subject.name}".`,
                save: a.save, fields, longest_match: lm,
              } as Problem);
              newStrikes.push([a.save, "quote"]);
            }
          }
          // D-027: a placeholder wish ("unknown", the save's own site) is refused once,
          // then stored with no wish, so it never feeds `subjects wishes`. A thin save's
          // placeholder is dropped at once, as its quote is not struck: it is unsure
          // anyway, so a resend would buy nothing (week-03 review note).
          if (a.subject === null && a.wish !== null && placeholderWish(a.wish, ev)) {
            if (struck(a.save, "wish") || c.unsure_reason !== null) {
              wish = null;
              dropped_wish = a.wish;
            } else {
              problems.push({
                rule: "placeholder_wish",
                message:
                  `Tag for ${a.save}: the wish "${a.wish}" is a placeholder; name the subject you wish for, such as "Board games"; ` +
                  "a second placeholder is stored with no wish.",
                save: a.save,
              } as Problem);
              newStrikes.push([a.save, "wish"]);
            }
          }
          // The trial-disagreed rule comes after the code's own rules, so a thin or
          // quote-failed save keeps `thin_text` or `quote_failed`. The checked subject or
          // wish is kept, as FEATURE-007 keeps it for thin saves.
          if (disagreed.has(a.save) && outcome !== "unsure") {
            outcome = "unsure";
            unsure_reason = "trial_disagreed";
          }
          return {
            save: a.save,
            outcome,
            subject_id,
            subject_name: subject_id ? a.subject!.name : null,
            quote: c.quote,
            wish,
            check,
            found_in: c.found_in,
            unsure_reason,
            own_text_length: c.own_text_length,
            ...(dropped_wish !== undefined ? { dropped_wish } : {}),
            ...(outcome === "no_fit" && wish !== null && shortWish(wish) ? { short_wish: true } : {}),
            partial_reason: ev.partial_reason,
          };
        });
        if (problems.length > 0) {
          // A refused batch stores nothing; its only write is the strike memory.
          for (const [save, kind] of newStrikes) {
            let s = strikes.get(save);
            if (!s) strikes.set(save, (s = { kinds: new Set(), at: readAt }));
            s.kinds.add(kind);
            s.at = readAt;
          }
          db.transaction(() => writeStrikes(db, strikes))();
        }
        checked = results;
      }

      if (problems.length === 0) {
        const results = checked;
        const batch = `bat_${randomUUID().slice(0, 12)}`;
        const count = (o: string) => results.filter((r) => r.outcome === o).length;
        let replacedCount = 0;
        db.transaction(() => {
          const now = Date.now();
          // A re-tag reads and deletes each save's live tag first, inside this
          // transaction, so the save never holds two live tags.
          const replaced = new Map<string, TagRow>();
          if (retag) {
            const liveOf = db.prepare("SELECT * FROM subject_tags WHERE instance_id = ? AND batch_id IS NOT NULL");
            const del = db.prepare("DELETE FROM subject_tags WHERE id = ?");
            for (const r of results) {
              for (const t of liveOf.all(r.save) as TagRow[]) {
                replaced.set(r.save, t);
                del.run(t.id);
              }
            }
            replacedCount = replaced.size;
          }
          // made_by is written explicitly: batch tags are agent-made, apart from topic
          // mappings and from the user's corrections.
          const ins = db.prepare(
            `INSERT INTO subject_tags (id, instance_id, subject_id, outcome, quote, wish, made_by, trial_run_id, batch_id, created_at)
             VALUES (?, ?, ?, ?, ?, ?, 'agent', NULL, ?, ?)`
          );
          for (const r of results) ins.run(`tag_${randomUUID().slice(0, 12)}`, r.save, r.subject_id, r.outcome, r.quote, r.wish, batch, now);
          // A plain batch's old_json is NULL: the state before it is always "not yet
          // tagged" for every save in it (`already_tagged` and `covered_by_topic` make
          // sure of that), so undo only removes the batch's rows. A re-tag batch's holds
          // the rows it replaced. new_json keeps a full copy.
          const record = {
            batch,
            made_by: "agent",
            min_own_text: minOwnText,
            trial: setListTrial(db),
            ...(retag ? { retag: true } : {}),
            tags: results.map(({ partial_reason: _p, ...t }) => {
              if (!retag) return t;
              const old = replaced.get(t.save);
              return {
                ...t,
                replaced: old ? { tag: old.id, outcome: old.outcome, subject_id: old.subject_id } : null,
                offer: offered.get(t.save)?.reasons ?? [],
              };
            }),
            counts: { tags: results.length, subject: count("subject"), no_fit: count("no_fit"), unsure: count("unsure") },
          };
          db.prepare(
            `INSERT INTO subject_changes (changed_at, action, subject_id, old_json, new_json, asked_by, batch_id)
             VALUES (?, 'tag_batch', NULL, ?, ?, 'agent', ?)`
          ).run(now, retag ? JSON.stringify({ replaced: [...replaced.values()] }) : null, JSON.stringify(record), batch);
          // A stored batch ends its saves' strikes.
          const strikes = readStrikes(db, now);
          for (const r of results) strikes.delete(r.save);
          writeStrikes(db, strikes);
          syncSubjectFts(db);
        })();
        out = { batch, results, remaining: remainingCount(db), replaced: replacedCount };
      }
    }
  } finally {
    db.close();
  }
  if (!out) return refuse(problems, opts.json, "the batch was not stored", "stored");

  const { batch, results, remaining, replaced } = out as {
    batch: string; results: Array<BatchTag & { partial_reason: string | null }>; remaining: number; replaced: number;
  };
  const count = (o: string) => results.filter((r) => r.outcome === o).length;
  if (opts.json) {
    // FEATURE-039 (FU-065): `results` lists only the saves where code changed or flagged
    // the answer. Echoing all 50 stored tags (about 19,500 characters) was re-read by every
    // later call of a run, though none of the 41 stored batches of FEATURE-036's 12 runs
    // held an entry needing the agent; the counts and `review` still give the whole batch.
    const flagged = results.filter(
      (r) => (r.check !== "quote_found" && r.check !== "agent_no_fit") || r.outcome === "unsure" || r.dropped_wish !== undefined || r.short_wish
    );
    console.log(
      JSON.stringify(
        {
          stored: true, batch, ...(retag ? { retag: true, replaced } : {}),
          tags: results.length, subject: count("subject"), no_fit: count("no_fit"), unsure: count("unsure"), results: flagged, remaining,
        },
        null,
        2
      )
    );
    return;
  }
  console.log(
    `Stored ${retag ? "re-tag " : ""}batch ${batch}: ${results.length} tags (${count("subject")} with a subject, ${count("no_fit")} no subject fits, ${count("unsure")} unsure)` +
      `${retag ? `, replacing ${replaced} earlier tags` : ""}. ${remaining} saves still to tag.`
  );
  for (const r of results) {
    // Since D-026 these two lines show only for thin saves; any other failed quote is
    // refused or stored as quote_failed.
    if (r.unsure_reason === "quote_failed") {
      console.log(`  ${r.save}: unsure: quote ${r.check === "quote_too_weak" ? "too weak" : "not found"} a second time; kept under "${r.subject_name}" (quote_failed).`);
    } else if (r.check === "quote_only_in_folder") console.log(`  ${r.save}: quote found only in a folder name; no subject fits, wish "${r.wish}" kept.`);
    else if (r.check === "quote_not_found") console.log(`  ${r.save}: quote not found in the save's own text; no subject fits, wish "${r.wish}" kept.`);
    if (r.dropped_wish !== undefined) console.log(`  ${r.save}: no subject fits; placeholder wish "${r.dropped_wish}" dropped.`);
    if (r.short_wish) console.log(`  ${r.save}: no subject fits; short wish "${r.wish}" kept on the save as a tag word, not offered as a subject.`);
    if (r.unsure_reason === "thin_text") console.log(`  ${r.save}: unsure: own text ${r.own_text_length} letters and digits, under ${minOwnText}.`);
    if (r.unsure_reason === "trial_disagreed") console.log(`  ${r.save}: unsure: the two trial runs disagreed on this save; the checked answer is kept.`);
  }
}

// ---- `pre-kompl subjects undo-batch` ----------------------------------------------

// `pre-kompl subjects undo-batch <batch-id> [--json]`
export function cmdSubjectsUndoBatch(batchId: string, opts: { json?: boolean } = {}): void {
  const db = openDb(loadConfig().dbPath);
  let res: ReturnType<typeof undoBatch>;
  let remaining = 0;
  try {
    // asked_by is `user`: the CLI undo is the user's correction carried out by their
    // agent (AC-003, FR-22). FEATURE-006 owns marking who asked, and may add a flag
    // (FU-017).
    res = undoBatch(db, batchId.trim(), "user");
    if (res.undone) remaining = remainingCount(db);
  } finally {
    db.close();
  }
  if (!res.undone) return refuse([res.problem], opts.json, "nothing was undone", "undone");
  const r = res;
  const restore = r.restored + r.not_restored > 0;
  if (opts.json) {
    console.log(
      JSON.stringify(
        { undone: true, batch: batchId.trim(), tags_removed: r.tags_removed, ...(restore ? { restored: r.restored, not_restored: r.not_restored } : {}), remaining },
        null,
        2
      )
    );
    return;
  }
  if (restore) {
    console.log(
      `Undid re-tag batch ${batchId.trim()}: ${r.tags_removed} tags removed, ${r.restored} earlier tags restored` +
        `${r.not_restored ? `, ${r.not_restored} left out (their batch was undone or the save is tagged again)` : ""} (${remaining} saves still to tag).`
    );
    return;
  }
  console.log(
    `Undid batch ${batchId.trim()}: ${r.tags_removed} tags removed; those saves are not yet tagged again (${remaining} saves still to tag).`
  );
}

// ---- `pre-kompl subjects review` --------------------------------------------------

interface LoggedBatch {
  batch: string;
  made_by: string;
  tags: BatchTag[];
  counts: { tags: number; subject: number; no_fit: number; unsure: number };
}

function parseBatchRow(row: BatchRow): LoggedBatch {
  return JSON.parse(row.new_json) as LoggedBatch;
}

function countLines(c: SubjectCounts): string[] {
  return [
    `  With a subject:   ${c.with_subject} (${c.through_topics} through topic words, ${c.tagged} tagged)`,
    `  Unsure:           ${c.unsure}`,
    `  No subject fits:  ${c.no_fit}`,
    `  Not yet tagged:   ${c.not_yet_tagged}`,
  ];
}

// `pre-kompl subjects review [--batch <id> | --subject <id|name>] [--json]`
// Reads only; nothing checks whether it ran (AC-004: reviewing is never required).
export function cmdSubjectsReview(opts: { batch?: string; subject?: string; json?: boolean } = {}): void {
  if (opts.batch !== undefined && opts.subject !== undefined) {
    refuse([{ rule: "bad_shape", message: "Review one at a time: give --batch or --subject, not both." }], opts.json, "nothing was shown", "shown");
  }
  const db = openDb(loadConfig().dbPath);
  let problem: Problem | null = null;
  let lines: string[] = [];
  let json: unknown = null;
  try {
    const titleOf = db.prepare("SELECT title FROM instances WHERE id = ?");
    const title = (id: string) => (titleOf.get(id) as { title: string | null } | undefined)?.title ?? "(no title)";
    if (opts.batch !== undefined) {
      const id = opts.batch.trim();
      const row = batchRow(db, id);
      if (!row) {
        problem = { rule: "unknown_batch", message: `There is no tag batch "${id}".` };
      } else {
        const b = parseBatchRow(row);
        const tags = b.tags.map((t) => ({ ...t, title: title(t.save) }));
        const meta = {
          id,
          date: iso(row.changed_at),
          made_by: b.made_by,
          counts: b.counts,
          undone_at: row.undone_at === null ? null : iso(row.undone_at),
        };
        json = { batch: meta, tags };
        lines.push(
          `Batch ${id} (${meta.date}, made by ${meta.made_by}): ${b.counts.tags} tags, ${b.counts.subject} with a subject, ` +
            `${b.counts.no_fit} no subject fits, ${b.counts.unsure} unsure` +
            (meta.undone_at ? `; undone ${meta.undone_at}` : "")
        );
        for (const t of tags) {
          const answer = t.subject_name ? `"${t.subject_name}"` : `no subject fits (${t.wish ? `wish "${t.wish}"` : "no wish"})`;
          const why = t.unsure_reason ? `, unsure: ${t.unsure_reason}` : "";
          lines.push(`  ${t.save}  ${t.title}`);
          lines.push(`    ${t.outcome}: ${answer}; quote ${t.quote === null ? "none" : `"${t.quote}"`}; check ${t.check}${why}`);
        }
      }
    } else if (opts.subject !== undefined) {
      const want = opts.subject.trim();
      const all = db.prepare("SELECT id, name, state FROM subjects ORDER BY (state = 'set') DESC, id").all() as Array<{ id: string; name: string; state: string }>;
      // Any state, so tags naming a retired subject can still be reviewed.
      const subject = all.find((s) => s.id === want) ?? all.find((s) => norm(s.name) === norm(want));
      if (!subject) {
        problem = { rule: "unknown_subject", message: `"${want}" is not a subject; see \`pre-kompl subjects list\`.` };
      } else {
        const tags = db
          .prepare("SELECT instance_id, outcome, quote, batch_id FROM subject_tags WHERE batch_id IS NOT NULL AND subject_id = ? ORDER BY created_at, instance_id")
          .all(subject.id) as Array<{ instance_id: string; outcome: string; quote: string | null; batch_id: string }>;
        // The unsure reason lives in the batch's log row; read each batch once.
        const reasons = new Map<string, Map<string, BatchUnsureReason>>();
        const reasonOf = (batch: string, save: string) => {
          if (!reasons.has(batch)) {
            const row = batchRow(db, batch);
            reasons.set(batch, new Map(row ? parseBatchRow(row).tags.map((t) => [t.save, t.unsure_reason]) : []));
          }
          return reasons.get(batch)!.get(save) ?? null;
        };
        const entry = (t: (typeof tags)[number]) => ({
          save: t.instance_id,
          title: title(t.instance_id),
          quote: t.quote,
          batch: t.batch_id,
          unsure_reason: t.outcome === "unsure" ? reasonOf(t.batch_id, t.instance_id) : null,
        });
        const sure = tags.filter((t) => t.outcome === "subject").map(entry);
        const unsure = tags.filter((t) => t.outcome === "unsure").map(entry);
        json = { subject: { id: subject.id, name: subject.name, state: subject.state }, sure, unsure };
        lines.push(`Subject "${subject.name}" (${subject.id}, ${subject.state}): ${sure.length} sure, ${unsure.length} unsure`);
        for (const t of sure) lines.push(`  ${t.save}  ${t.title}  quote "${t.quote ?? ""}"  (${t.batch})`);
        lines.push("Unsure (shown apart):");
        if (unsure.length === 0) lines.push("  none");
        for (const t of unsure) lines.push(`  ${t.save}  ${t.title}  quote "${t.quote ?? ""}"  (${t.batch}, ${t.unsure_reason ?? "unsure"})`);
      }
    } else {
      const rows = db
        .prepare("SELECT id, changed_at, new_json, undone_at, batch_id FROM subject_changes WHERE action = 'tag_batch' ORDER BY changed_at DESC, id DESC")
        .all() as Array<BatchRow & { batch_id: string }>;
      const batches = rows.map((r) => {
        const b = parseBatchRow(r);
        return { id: r.batch_id, date: iso(r.changed_at), made_by: b.made_by, counts: b.counts, undone_at: r.undone_at === null ? null : iso(r.undone_at) };
      });
      const per = db
        .prepare(
          `SELECT s.id, s.name, s.state,
                  SUM(t.outcome = 'subject') AS sure, SUM(t.outcome = 'unsure') AS unsure
           FROM subject_tags t JOIN subjects s ON s.id = t.subject_id
           WHERE t.batch_id IS NOT NULL GROUP BY s.id ORDER BY sure DESC, s.name`
        )
        .all() as Array<{ id: string; name: string; state: string; sure: number; unsure: number }>;
      const counts = subjectCounts(db);
      json = { batches, subjects: per, counts };
      lines.push(`Batches (${batches.length}, newest first):`);
      if (batches.length === 0) lines.push("  none yet");
      for (const b of batches) {
        lines.push(
          `  ${b.id}  ${b.date}  made by ${b.made_by}  ${b.counts.tags} tags: ${b.counts.subject} with a subject, ` +
            `${b.counts.no_fit} no subject fits, ${b.counts.unsure} unsure${b.undone_at ? `  (undone ${b.undone_at})` : ""}`
        );
      }
      lines.push("", "Tagged saves per subject (sure / unsure shown apart):");
      if (per.length === 0) lines.push("  none yet");
      for (const s of per) lines.push(`  ${s.name}${s.state === "set" ? "" : ` (${s.state})`}: ${s.sure} sure, ${s.unsure} unsure`);
      lines.push("", "Subject tags:", ...countLines(counts));
      lines.push("", "`--batch <id>` shows one batch's tags; `--subject <id|name>` one subject's.");
    }
  } finally {
    db.close();
  }
  if (problem) return refuse([problem], opts.json, "nothing was shown", "shown");
  if (opts.json) {
    console.log(JSON.stringify(json, null, 2));
    return;
  }
  for (const l of lines) console.log(l);
}
