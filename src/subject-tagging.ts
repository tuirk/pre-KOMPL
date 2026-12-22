// Tagging the whole catalog in batches (PRD Amendment 2 Change 1 step 8, FR-26 and
// FR-27; Amendment 1 FR-16 and FR-22; docs/decisions/subject-design.md): once the
// two-run trial is recorded and the list is set, the agent reads the saves still to
// tag, sends its tags in batches, and code runs FEATURE-007's quote check and thin
// rule on every one. Saves the two trial runs disagreed on are stored as unsure. Each
// batch is one change-log row and can be undone as a whole. No network, no LLM, no
// embedding (NFR-1): the agent's answers arrive as files.
//
// Tag intake writes subject_tags and subject_changes rows only. No save, item, title,
// folder path, topic word or FTS row is touched; the search index holds no tags yet
// (FEATURE-009).
import { randomUUID } from "node:crypto";
import type { DB } from "./db.js";
import { openDb } from "./db.js";
import { loadConfig } from "./config.js";
import { readInput } from "./subject-sample.js";
import { checkTag, DEFAULT_MIN_OWN_TEXT, loadSaveEvidence, QUOTE_MIN_CHARS, quoteChars, type CheckedTag, type SaveEvidence } from "./subject-checks.js";
import { coveredByTopicMapping, findTrialSample, trialAnswers, trialState, type Problem } from "./subject-trial.js";
import { norm } from "./subject-list.js";

// A batch size the agent can take in one go, not a rule.
export const DEFAULT_QUEUE_LIMIT = 50;

// ---- shared reads (FEATURE-012, FEATURE-015 and FEATURE-006 reuse them) ----------

// The gates run in a fixed order; the first that holds is the only message.
export function tagGate(db: DB): Problem | null {
  const sample = findTrialSample(db);
  if (!sample) {
    return {
      rule: "no_trial",
      message:
        "The list is used on the catalog only after the two-run trial; draw it with `pre-kompl subjects trial` (after a proposed list).",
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
// trial (FEATURE-013's re-proposal) can't change which disagreements count.
function setListTrial(db: DB): string | null {
  const row = db
    .prepare("SELECT json_extract(new_json, '$.trial') AS trial FROM subject_changes WHERE action = 'list_set' ORDER BY id DESC LIMIT 1")
    .get() as { trial: string | null } | undefined;
  return row?.trial ?? findTrialSample(db)?.id ?? null;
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

// Removes a whole batch's tags, so its saves are "not yet tagged" again, marks the
// batch undone and logs the undo, in one transaction (nested in the caller's when
// there is one). The tag rows go, but the `tag_batch` row keeps a full copy, so every
// reader of live tags uses one rule (`batch_id IS NOT NULL`) with no "undone" filter
// to forget. A batch only ever took untagged, uncovered saves, so removing its rows is
// exactly the state before it, and no later batch can hold one of its saves.
export function undoBatch(
  db: DB,
  batchId: string,
  askedBy: "user" | "agent"
): { undone: true; tags_removed: number; saves: string[] } | { undone: false; problem: Problem } {
  const row = batchRow(db, batchId);
  if (!row) return { undone: false, problem: { rule: "unknown_batch", message: `There is no tag batch "${batchId}".` } };
  if (row.undone_at !== null) {
    return {
      undone: false,
      problem: { rule: "batch_already_undone", message: `Batch ${batchId} was already undone on ${new Date(row.undone_at).toISOString()}.` },
    };
  }
  let result: { tags_removed: number; saves: string[] } = { tags_removed: 0, saves: [] };
  db.transaction(() => {
    const now = Date.now();
    const saves = (db.prepare("SELECT instance_id FROM subject_tags WHERE batch_id = ? ORDER BY instance_id").all(batchId) as Array<{ instance_id: string }>)
      .map((r) => r.instance_id);
    const removed = db.prepare("DELETE FROM subject_tags WHERE batch_id = ?").run(batchId).changes;
    db.prepare("UPDATE subject_changes SET undone_at = ? WHERE id = ?").run(now, row.id);
    db.prepare(
      `INSERT INTO subject_changes (changed_at, action, subject_id, old_json, new_json, asked_by, batch_id)
       VALUES (?, 'tag_batch_undo', NULL, NULL, ?, ?, ?)`
    ).run(now, JSON.stringify({ batch: batchId, undoes_change_id: row.id, tags_removed: removed, saves }), askedBy, batchId);
    result = { tags_removed: removed, saves };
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

// `pre-kompl subjects queue [--limit <n>] [--json]`
// The saves still to tag, in instance-id order so an agent that stopped sees the same
// order next time. Trial-disagreed saves are not marked: the agent answers them like
// any other save, and code makes them unsure.
export function cmdSubjectsQueue(opts: { limit?: string; json?: boolean } = {}): void {
  const limit = opts.limit === undefined ? DEFAULT_QUEUE_LIMIT : wholeNumber("--limit", opts.limit, 1);
  const db = openDb(loadConfig().dbPath);
  let gate: Problem | null = null;
  let out: { remaining: number; subjects: ListSubject[]; saves: Array<QueueSave & { folder: string }> } | null = null;
  try {
    gate = tagGate(db);
    if (!gate) {
      const untagged = [...saveSubjectStates(db).values()].filter((s) => s.state === "untagged").map((s) => s.instance_id);
      const shown = untagged.slice(0, limit);
      const evidence = loadSaveEvidence(db, shown);
      const kindOf = db.prepare("SELECT kind FROM instances WHERE id = ?");
      const saves = shown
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
      out = { remaining: untagged.length, subjects: setSubjects(db), saves };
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

type BatchUnsureReason = CheckedTag["unsure_reason"] | "trial_disagreed";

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
}

// `pre-kompl subjects tag <file|-> [--min-own-text <n>] [--json]`
export function cmdSubjectsTag(file: string, opts: { json?: boolean; minOwnText?: string } = {}): void {
  const minOwnText = opts.minOwnText === undefined ? DEFAULT_MIN_OWN_TEXT : wholeNumber("--min-own-text", opts.minOwnText, 0);
  const input = parseBatch(readInput(file));
  if (input.problems.length) refuse(input.problems, opts.json, "the batch was not stored", "stored");

  const db = openDb(loadConfig().dbPath);
  let problems: Problem[] = [];
  let out: { batch: string; results: Array<BatchTag & { partial_reason: string | null }>; remaining: number } | null = null;
  try {
    const gate = tagGate(db);
    if (gate) {
      problems = [gate];
    } else {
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
        if (state.state !== "untagged") {
          problems.push({
            rule: "already_tagged",
            message: `${t.save} is already tagged in batch ${state.batch_id}; undo that batch first with \`pre-kompl subjects undo-batch ${state.batch_id}\`.`,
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

      if (problems.length === 0) {
        const evidence = loadSaveEvidence(db, answers.map((a) => a.save));
        const disagreed = trialDisagreed(db);
        const results = answers.map((a) => {
          const ev = evidence.get(a.save)!;
          // FEATURE-007's checks, unchanged: the quote check, then the thin rule.
          const c = checkTag(ev, { subject_id: a.subject?.id ?? null, subject_name: a.subject?.name ?? null, quote: a.quote, wish: a.wish }, minOwnText);
          let outcome = c.outcome;
          let unsure_reason: BatchUnsureReason = c.unsure_reason;
          // The trial-disagreed rule comes after the code's own rules, so a dead or thin
          // save keeps `dead_page` or `thin_text`. The checked subject or wish is kept,
          // as FEATURE-007 keeps it for thin saves.
          if (disagreed.has(a.save) && outcome !== "unsure") {
            outcome = "unsure";
            unsure_reason = "trial_disagreed";
          }
          return {
            save: a.save,
            outcome,
            subject_id: c.subject_id,
            subject_name: c.subject_id ? a.subject!.name : null,
            quote: c.quote,
            wish: c.wish,
            check: c.check,
            found_in: c.found_in,
            unsure_reason,
            own_text_length: c.own_text_length,
            partial_reason: ev.partial_reason,
          };
        });
        const batch = `bat_${randomUUID().slice(0, 12)}`;
        const count = (o: string) => results.filter((r) => r.outcome === o).length;
        db.transaction(() => {
          const now = Date.now();
          // made_by is written explicitly: batch tags are agent-made, apart from topic
          // mappings and from the user's corrections.
          const ins = db.prepare(
            `INSERT INTO subject_tags (id, instance_id, subject_id, outcome, quote, wish, made_by, trial_run_id, batch_id, created_at)
             VALUES (?, ?, ?, ?, ?, ?, 'agent', NULL, ?, ?)`
          );
          for (const r of results) ins.run(`tag_${randomUUID().slice(0, 12)}`, r.save, r.subject_id, r.outcome, r.quote, r.wish, batch, now);
          // old_json is NULL: the state before a batch is always "not yet tagged" for
          // every save in it (`already_tagged` and `covered_by_topic` make sure of that),
          // so undo only removes the batch's rows. new_json keeps a full copy.
          const record = {
            batch,
            made_by: "agent",
            min_own_text: minOwnText,
            trial: setListTrial(db),
            tags: results.map(({ partial_reason: _p, ...t }) => t),
            counts: { tags: results.length, subject: count("subject"), no_fit: count("no_fit"), unsure: count("unsure") },
          };
          db.prepare(
            `INSERT INTO subject_changes (changed_at, action, subject_id, old_json, new_json, asked_by, batch_id)
             VALUES (?, 'tag_batch', NULL, NULL, ?, 'agent', ?)`
          ).run(now, JSON.stringify(record), batch);
        })();
        out = { batch, results, remaining: remainingCount(db) };
      }
    }
  } finally {
    db.close();
  }
  if (!out) return refuse(problems, opts.json, "the batch was not stored", "stored");

  const { batch, results, remaining } = out as { batch: string; results: Array<BatchTag & { partial_reason: string | null }>; remaining: number };
  const count = (o: string) => results.filter((r) => r.outcome === o).length;
  if (opts.json) {
    console.log(
      JSON.stringify(
        { stored: true, batch, tags: results.length, subject: count("subject"), no_fit: count("no_fit"), unsure: count("unsure"), results, remaining },
        null,
        2
      )
    );
    return;
  }
  console.log(
    `Stored batch ${batch}: ${results.length} tags (${count("subject")} with a subject, ${count("no_fit")} no subject fits, ${count("unsure")} unsure). ` +
      `${remaining} saves still to tag.`
  );
  for (const r of results) {
    if (r.check === "quote_only_in_folder") console.log(`  ${r.save}: quote found only in a folder name; no subject fits, wish "${r.wish}" kept.`);
    if (r.check === "quote_not_found") console.log(`  ${r.save}: quote not found in the save's own text; no subject fits, wish "${r.wish}" kept.`);
    if (r.unsure_reason === "dead_page") console.log(`  ${r.save}: unsure: dead page (${r.partial_reason}).`);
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
  if (opts.json) {
    console.log(JSON.stringify({ undone: true, batch: batchId.trim(), tags_removed: res.tags_removed, remaining }, null, 2));
    return;
  }
  console.log(
    `Undid batch ${batchId.trim()}: ${res.tags_removed} tags removed; those saves are not yet tagged again (${remaining} saves still to tag).`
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
          const answer = t.subject_name ? `"${t.subject_name}"` : `no subject fits (wish "${t.wish ?? ""}")`;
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
