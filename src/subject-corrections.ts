// Corrections to the set subject list (PRD FR-10 and FR-16, UJ-5 and UJ-7; FEATURE-006;
// docs/decisions/subject-design.md): once the trial has set the list, the user's agent
// can rename, merge, split or retire a subject and edit its notes from one JSON file.
// Every change is checked against FEATURE-005's list rules, logged with its old and new
// value, the date and who asked, and can be undone newest first. A fact the user set
// can't be changed by a change the user did not ask for. No network, no LLM (NFR-1).
//
// Writes go only to subjects, topic_groups, topic_group_variants, subject_tags and
// subject_changes, plus the subject_names column of the FTS rows the change touches
// (FEATURE-009). Agent tags follow their subject (FEATURE-010, FU-019): a rename needs
// nothing, because tags sit on the subject id; a merge moves the merged subject's live
// batch tags to `into`; a split or a retire removes the live batch tags of that subject,
// so its saves are not yet tagged again. Each such move is its own `tags_follow` row,
// undone together with its correction. No save, item, folder path or topic word is
// touched, so a retired subject's words stay searchable as GitHub topics.
//
// FEATURE-013's upkeep adds subjects from the agent's wish groups through `addSubjects`
// (an `add` row, undoable) and retires empty subjects through `applyChanges` with
// asked_by `run`, so both go through the same rules, log and undo.
import { randomUUID } from "node:crypto";
import type { DB } from "./db.js";
import { openDb, syncSubjectFts } from "./db.js";
import { loadConfig } from "./config.js";
import { readInput } from "./subject-sample.js";
import { buildTopicIndex, checkListRules, genericNameProblem, norm, type TopicIndex } from "./subject-list.js";
import { undoBatch } from "./subject-tagging.js";
import type { Problem } from "./subject-trial.js";

// `run` is for FEATURE-013's upkeep, through the exported functions; the CLI takes
// only `user` and `agent`.
export type AskedBy = "user" | "agent" | "run";
const ACTIONS = ["rename", "notes", "retire", "merge", "split"] as const;
type Action = (typeof ACTIONS)[number];

interface SubjectRow {
  id: string; name: string; for_note: string | null; not_for_note: string | null; state: string; origin: string; created_at: number; updated_at: number;
}
interface LoggedGroup { id: string; label: string; created_at: number; updated_at: number; variants: string[] }
interface ChangeRow {
  id: number; changed_at: number; action: string; subject_id: string | null; old_json: string | null; new_json: string | null;
  asked_by: string; batch_id: string | null; undone_at: number | null;
}
type Json = Record<string, any>;

// Thrown inside a transaction so better-sqlite3 rolls the whole file (or undo) back.
class Refusal extends Error {
  constructor(readonly problems: Problem[]) {
    super("refused");
  }
}
const refusal = (rule: string, message: string) => new Refusal([{ rule, message }]);

const iso = (ms: number) => new Date(ms).toISOString();
const quoted = (s: string) => `"${s}"`;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const parse = (s: string | null): Json => (s ? (JSON.parse(s) as Json) : {});

// ---- reads ---------------------------------------------------------------------

function subjectRow(db: DB, id: string): SubjectRow | undefined {
  return db.prepare("SELECT * FROM subjects WHERE id = ?").get(id) as SubjectRow | undefined;
}

function nameOf(db: DB, id: string | null | undefined): string | null {
  if (!id) return null;
  return (db.prepare("SELECT name FROM subjects WHERE id = ?").get(id) as { name: string } | undefined)?.name ?? null;
}

function subjectLabel(db: DB, id: string | null | undefined): string {
  const n = nameOf(db, id);
  return n === null ? String(id) : `${quoted(n)} (${id})`;
}

function groupsOf(db: DB, subjectId: string): LoggedGroup[] {
  const words = db.prepare("SELECT variant FROM topic_group_variants WHERE group_id = ? ORDER BY variant");
  return (db.prepare("SELECT id, label, created_at, updated_at FROM topic_groups WHERE subject_id = ? ORDER BY id").all(subjectId) as Array<
    Omit<LoggedGroup, "variants">
  >).map((g) => ({ ...g, variants: (words.all(g.id) as Array<{ variant: string }>).map((w) => w.variant) }));
}

function setSubjects(db: DB): SubjectRow[] {
  return db.prepare("SELECT * FROM subjects WHERE state = 'set' ORDER BY id").all() as SubjectRow[];
}

// A subject is named by its id, else by its name (the `norm` match `propose` and `tag`
// use), and only among set subjects: a retired one comes back only through undo.
function resolveSet(db: DB, ref: unknown, pos: string, key: string): SubjectRow {
  if (typeof ref !== "string" || ref.trim() === "") {
    throw refusal("bad_shape", `${pos}: "${key}" must name a subject by its identifier or name.`);
  }
  const r = ref.trim();
  const byId = subjectRow(db, r);
  if (byId) {
    if (byId.state === "set") return byId;
    throw refusal(
      "unknown_subject",
      `${pos}: ${subjectLabel(db, byId.id)} is ${byId.state}, not in the set list; a retired subject comes back only through \`pre-kompl subjects undo\`.`
    );
  }
  const match = setSubjects(db).find((s) => norm(s.name) === norm(r));
  if (match) return match;
  throw refusal("unknown_subject", `${pos}: no subject in the set list has the identifier or name ${quoted(r)}.`);
}

// The whole set list as FEATURE-005's rules read a proposal, every word of each group
// as a variant, in id order. Positions in the rules' messages ("subject 3") are turned
// back into identifiers, because the list here is not a file the agent wrote. Exported
// so the import step (FEATURE-010) reports what its joins left behind.
function setListInput(db: DB): { subjects: SubjectRow[]; input: Array<{ name: string; for: string; not_for: string; variants: string[] }> } {
  const subjects = setSubjects(db);
  const words = db
    .prepare(
      `SELECT g.subject_id, v.variant FROM topic_groups g JOIN topic_group_variants v ON v.group_id = g.id
       JOIN subjects s ON s.id = g.subject_id WHERE s.state = 'set' ORDER BY g.id, v.variant`
    )
    .all() as Array<{ subject_id: string; variant: string }>;
  return {
    subjects,
    input: subjects.map((s) => ({
      name: s.name,
      for: s.for_note ?? "",
      not_for: s.not_for_note ?? "",
      variants: words.filter((w) => w.subject_id === s.id).map((w) => w.variant),
    })),
  };
}

export function listProblems(db: DB, topics: TopicIndex): Problem[] {
  const { subjects, input: list } = setListInput(db);
  const input = { subjects: list };
  return checkListRules(input, topics).problems.map((p) => ({
    rule: p.rule,
    message: p.message.replace(/\bsubject (\d+)\b/g, (m, n: string) => subjects[Number(n) - 1]?.id ?? m),
  }));
}

// ---- the user's mark (AC-007, TASK-030) -------------------------------------------

// A fact is `name:<subject>`, `for:<subject>`, `not_for:<subject>`, `state:<subject>`
// or `owner:<group>` (which subject holds the group). Deliberately strict: any change
// not asked for by the user that touches a fact a live user row set (a correction, or
// an undo of an agent or run change: FEATURE-038) is refused, not
// only an exact reversal. FEATURE-013 narrows it with its own decision if upkeep needs.
export interface UserFact { change_id: number; changed_at: number; action: string }

// Exported for FEATURE-013's re-proposal, which checks the same facts against a whole
// new list.
export function userFacts(db: DB): Map<string, UserFact> {
  const out = new Map<string, UserFact>();
  const rows = db
    .prepare(
      `SELECT * FROM subject_changes WHERE asked_by = 'user' AND undone_at IS NULL
       AND action IN ('rename', 'notes', 'retire', 'merge', 'split', 'undo') ORDER BY id`
    )
    .all() as ChangeRow[];
  const target = db.prepare("SELECT * FROM subject_changes WHERE id = ?");
  for (const r of rows) {
    const f: UserFact = { change_id: r.id, changed_at: r.changed_at, action: r.action };
    const nu = parse(r.new_json);
    const s = r.subject_id;
    if (r.action === "undo") {
      // D-036: what a user undo of an agent or run change restored is the user's, like
      // a correction, so it marks the facts the undone change touched. A user undo of
      // the user's own change marks nothing: it means "as if I had not done it", so the
      // fact is unprotected again, as it was before.
      const t = target.get(nu.undoes_change_id) as ChangeRow | undefined;
      if (!t || (t.asked_by !== "agent" && t.asked_by !== "run")) continue;
      const u: UserFact = { ...f, action: `undo of change #${t.id}, ${t.action}` };
      const told = parse(t.old_json);
      const tnu = parse(t.new_json);
      const ts = t.subject_id;
      if (t.action === "rename") out.set(`name:${ts}`, u);
      if (t.action === "notes") for (const k of tnu.fields as string[]) out.set(`${k}:${ts}`, u);
      if (t.action === "retire") {
        out.set(`state:${ts}`, u);
        for (const g of told.groups as LoggedGroup[]) out.set(`owner:${g.id}`, u);
      }
      if (t.action === "merge") {
        out.set(`state:${ts}`, u);
        for (const g of tnu.groups as string[]) out.set(`owner:${g}`, u);
      }
      // The split's own subject was deleted by the undo, so only the groups need a fact.
      if (t.action === "split") for (const g of tnu.groups as string[]) out.set(`owner:${g}`, u);
      continue;
    }
    if (r.action === "rename") out.set(`name:${s}`, f);
    if (r.action === "notes") for (const k of nu.fields as string[]) out.set(`${k}:${s}`, f);
    if (r.action === "retire") out.set(`state:${s}`, f);
    if (r.action === "merge") {
      out.set(`state:${s}`, f);
      for (const g of nu.groups as string[]) out.set(`owner:${g}`, f);
    }
    if (r.action === "split") {
      const e = nu.new_subject.id as string;
      for (const k of ["state", "name", "for", "not_for"]) out.set(`${k}:${e}`, f);
      for (const g of nu.groups as string[]) out.set(`owner:${g}`, f);
    }
  }
  return out;
}

export function factLabel(db: DB, key: string): string {
  const [kind, id] = [key.slice(0, key.indexOf(":")), key.slice(key.indexOf(":") + 1)];
  if (kind === "owner") {
    const g = db.prepare("SELECT label, subject_id FROM topic_groups WHERE id = ?").get(id) as { label: string; subject_id: string | null } | undefined;
    return g ? `which subject holds the topic group ${quoted(g.label)} (${id}, now under ${subjectLabel(db, g.subject_id)})` : `which subject holds ${id}`;
  }
  const what = kind === "name" ? "the name" : kind === "for" ? 'the "for" note' : kind === "not_for" ? 'the "not for" note' : "the state";
  return `${what} of ${subjectLabel(db, id)}`;
}

function protectedProblems(db: DB, facts: Map<string, UserFact>, keys: string[], pos: string): Problem[] {
  const problems: Problem[] = [];
  for (const k of new Set(keys)) {
    const f = facts.get(k);
    if (!f) continue;
    problems.push({
      rule: "protected_user_change",
      message: `${pos}: the user set ${factLabel(db, k)} in change #${f.change_id} (${f.action}) on ${iso(f.changed_at)}; only a change the user asks for can alter it.`,
    });
  }
  return problems;
}

function guard(db: DB, facts: Map<string, UserFact> | null, keys: string[], pos: string): void {
  if (!facts) return;
  const problems = protectedProblems(db, facts, keys, pos);
  if (problems.length) throw new Refusal(problems);
}

// Retiring or merging a subject away ends its name and notes too, so a user rename or
// note protects the whole subject, as the re-proposal guard already reads it (FU-055,
// AC-002). One key set for retire, merge and upkeep, so the three can't drift.
function subjectKeys(db: DB, subjectId: string): string[] {
  return ["state", "name", "for", "not_for"].map((k) => `${k}:${subjectId}`).concat(groupsOf(db, subjectId).map((g) => `owner:${g.id}`));
}

// Whether a change not asked for by the user may retire or merge away this subject.
// Exported for upkeep, whose retirement rule (FEATURE-035 changes it) must keep calling
// it before each retirement.
export function subjectProtection(db: DB, subjectId: string, facts: Map<string, UserFact> = userFacts(db), pos = "upkeep"): Problem | null {
  const problems = protectedProblems(db, facts, subjectKeys(db, subjectId), pos);
  return problems.length ? { rule: "protected_user_change", message: problems.map((p) => p.message).join(" ") } : null;
}

// ---- applying changes ----------------------------------------------------------

function logRow(db: DB, now: number, action: string, subjectId: string | null, old: Json | null, nu: Json, askedBy: string, batch: string | null): number {
  return Number(
    db
      .prepare(
        `INSERT INTO subject_changes (changed_at, action, subject_id, old_json, new_json, asked_by, batch_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(now, action, subjectId, old === null ? null : JSON.stringify(old), JSON.stringify(nu), askedBy, batch).lastInsertRowid
  );
}

function stringField(c: Json, key: string, pos: string, action: string): string {
  if (typeof c[key] !== "string") throw refusal("bad_shape", `${pos} (${action}): "${key}" must be a string.`);
  return (c[key] as string).trim();
}

const groupTimes = (groups: LoggedGroup[]) => Object.fromEntries(groups.map((g) => [g.id, g.updated_at]));

// One change: resolve, refuse what it can't do, check the user's mark, write, log.
// Returns the log row id. The list rules run after it, in the caller.
function applyOne(db: DB, c: Json, pos: string, askedBy: AskedBy, facts: Map<string, UserFact> | null, batch: string, now: number): number {
  const action = c.action as Action;
  const moveGroup = db.prepare("UPDATE topic_groups SET subject_id = ?, updated_at = ? WHERE id = ?");

  if (action === "rename") {
    const s = resolveSet(db, c.subject, pos, "subject");
    const name = stringField(c, "name", pos, action);
    // D-027: only the user may pick a catch-all name (FU-051).
    const generic = askedBy !== "user" ? genericNameProblem(name, `${pos} (rename)`) : null;
    if (generic) throw new Refusal([generic]);
    if (name === s.name) throw refusal("no_change", `${pos} (rename): ${subjectLabel(db, s.id)} already has that name.`);
    guard(db, facts, [`name:${s.id}`], pos);
    db.prepare("UPDATE subjects SET name = ?, updated_at = ? WHERE id = ?").run(name, now, s.id);
    return logRow(db, now, action, s.id, { name: s.name, updated_at: s.updated_at }, { name }, askedBy, batch);
  }

  if (action === "notes") {
    const s = resolveSet(db, c.subject, pos, "subject");
    const fields = (["for", "not_for"] as const).filter((k) => c[k] !== undefined);
    if (fields.length === 0) throw refusal("bad_shape", `${pos} (notes): give "for", "not_for" or both.`);
    const old = { for: s.for_note, not_for: s.not_for_note };
    const next = { ...old };
    // A key that is there is applied even when empty, so `"for": ""` reaches the list
    // rules and is refused as missing_for_note.
    for (const k of fields) next[k] = stringField(c, k, pos, action);
    if (fields.every((k) => next[k] === old[k])) throw refusal("no_change", `${pos} (notes): ${subjectLabel(db, s.id)} already has those notes.`);
    guard(db, facts, fields.map((k) => `${k}:${s.id}`), pos);
    db.prepare("UPDATE subjects SET for_note = ?, not_for_note = ?, updated_at = ? WHERE id = ?").run(next.for, next.not_for, now, s.id);
    return logRow(db, now, action, s.id, { ...old, updated_at: s.updated_at }, { ...next, fields }, askedBy, batch);
  }

  if (action === "retire") {
    const s = resolveSet(db, c.subject, pos, "subject");
    const groups = groupsOf(db, s.id);
    guard(db, facts, subjectKeys(db, s.id), pos);
    // The group rows go, not just their subject: `topic_group_variants.variant` is a
    // primary key, so a kept row would block the word from any later subject. The log
    // keeps every row in full, so undo puts them back with the same ids.
    db.prepare("DELETE FROM topic_group_variants WHERE group_id IN (SELECT id FROM topic_groups WHERE subject_id = ?)").run(s.id);
    db.prepare("DELETE FROM topic_groups WHERE subject_id = ?").run(s.id);
    db.prepare("UPDATE subjects SET state = 'retired', updated_at = ? WHERE id = ?").run(now, s.id);
    return logRow(db, now, action, s.id, { state: "set", updated_at: s.updated_at, groups }, { state: "retired" }, askedBy, batch);
  }

  if (action === "merge") {
    const d = resolveSet(db, c.subject, pos, "subject");
    const into = resolveSet(db, c.into, pos, "into");
    if (d.id === into.id) throw refusal("same_subject", `${pos} (merge): a subject can't be merged into itself (${subjectLabel(db, d.id)}).`);
    const groups = groupsOf(db, d.id);
    guard(db, facts, subjectKeys(db, d.id), pos);
    // `into` keeps its id, name and notes; the merged subject is retired, not deleted,
    // so its id and its tags stay (FR-10).
    for (const g of groups) moveGroup.run(into.id, now, g.id);
    db.prepare("UPDATE subjects SET state = 'retired', updated_at = ? WHERE id = ?").run(now, d.id);
    return logRow(
      db, now, action, d.id,
      { state: "set", into: into.id, updated_at: d.updated_at, group_updated_at: groupTimes(groups) },
      { state: "retired", into: into.id, groups: groups.map((g) => g.id) },
      askedBy, batch
    );
  }

  // split
  const a = resolveSet(db, c.subject, pos, "subject");
  // A split by meaning needs no topic words (method plan 5.2 step 5): the split review
  // of a large subject tagged by the agent splits saves, not words, so `variants` may
  // be left out or empty. Words that are given must still be held by the subject.
  const variants: unknown = c.variants ?? [];
  if (!Array.isArray(variants) || variants.some((v: unknown) => typeof v !== "string" || v.trim() === "")) {
    throw refusal("bad_shape", `${pos} (split): "variants", when given, must be an array of non-empty strings.`);
  }
  const name = stringField(c, "name", pos, action);
  const generic = askedBy !== "user" ? genericNameProblem(name, `${pos} (split)`) : null;
  if (generic) throw new Refusal([generic]);
  const forNote = stringField(c, "for", pos, action);
  const notFor = stringField(c, "not_for", pos, action);
  const groups = groupsOf(db, a.id);
  // A word moves its whole spelling group, because holding one word holds the group
  // (FEATURE-005). Exact word first, then `norm`, then the group label.
  const find = (v: string): LoggedGroup | undefined =>
    groups.find((g) => g.variants.includes(v)) ??
    groups.find((g) => g.variants.some((w) => norm(w) === norm(v))) ??
    groups.find((g) => g.label === v) ??
    groups.find((g) => norm(g.label) === norm(v));
  const moved: LoggedGroup[] = [];
  const problems: Problem[] = [];
  for (const raw of variants as string[]) {
    const g = find(raw.trim());
    if (!g) problems.push({ rule: "variant_not_held", message: `${pos} (split): ${quoted(raw.trim())} is not a word or group label of ${subjectLabel(db, a.id)}.` });
    else if (!moved.includes(g)) moved.push(g);
  }
  if (problems.length) throw new Refusal(problems);
  guard(db, facts, moved.map((g) => `owner:${g.id}`), pos);
  const id = `sub_${randomUUID().slice(0, 12)}`;
  db.prepare(
    `INSERT INTO subjects (id, name, for_note, not_for_note, state, origin, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'set', 'split', ?, ?)`
  ).run(id, name, forNote, notFor, now, now);
  for (const g of moved) moveGroup.run(id, now, g.id);
  return logRow(
    db, now, action, a.id,
    { groups: moved.map((g) => g.id), group_updated_at: groupTimes(moved) },
    { new_subject: { id, name, for: forNote, not_for: notFor }, groups: moved.map((g) => g.id), words: moved.flatMap((g) => g.variants) },
    askedBy, batch
  );
}

// ---- tags follow the list (FEATURE-010, FU-019) ---------------------------------

interface TagRow {
  id: string; instance_id: string; subject_id: string | null; outcome: string; quote: string | null; wish: string | null;
  made_by: string; trial_run_id: string | null; batch_id: string; created_at: number;
}

// Live batch tags only, the rule every reader of tags uses (`batch_id IS NOT NULL`).
// Trial tags are trial evidence and stay where they are (FU-018); a no-fit tag has no
// subject to follow.
function liveTagsOf(db: DB, subjectId: string): TagRow[] {
  return db
    .prepare("SELECT * FROM subject_tags WHERE batch_id IS NOT NULL AND outcome IN ('subject', 'unsure') AND subject_id = ? ORDER BY id")
    .all(subjectId) as TagRow[];
}

// Right after a merge, split or retire, inside its transaction: a merge moves the merged
// subject's tags to `into`, because the saves still have that meaning; a split or a
// retire can't say which half (or which other subject) a save now belongs to, so its
// tags go and the saves return to the tagging queue. The move is logged as its own
// `tags_follow` row with the correction's batch and asked_by, so the correction's row
// keeps its FEATURE-006 shape. A merge logs tag ids (the rows stay); a split or retire
// logs the full rows, so undo puts them back with their ids, batches and times.
// Returns the row id, or null when no tag moved.
function followTags(db: DB, changeId: number, now: number, askedBy: AskedBy, batch: string): number | null {
  const r = db.prepare("SELECT * FROM subject_changes WHERE id = ?").get(changeId) as ChangeRow;
  if ((r.action !== "merge" && r.action !== "split" && r.action !== "retire") || !r.subject_id) return null;
  const tags = liveTagsOf(db, r.subject_id);
  if (tags.length === 0) return null;
  const saves = [...new Set(tags.map((t) => t.instance_id))].sort();
  if (r.action === "merge") {
    const into = parse(r.new_json).into as string;
    const move = db.prepare("UPDATE subject_tags SET subject_id = ? WHERE id = ?");
    for (const t of tags) move.run(into, t.id);
    return logRow(
      db, now, "tags_follow", r.subject_id, null,
      {
        follows_change_id: r.id, action: r.action, from: r.subject_id, into, how: "moved",
        tags: tags.map((t) => t.id), tag_batches: Object.fromEntries(tags.map((t) => [t.id, t.batch_id])), saves,
      },
      askedBy, batch
    );
  }
  const del = db.prepare("DELETE FROM subject_tags WHERE id = ?");
  for (const t of tags) del.run(t.id);
  return logRow(
    db, now, "tags_follow", r.subject_id, null,
    { follows_change_id: r.id, action: r.action, from: r.subject_id, into: null, how: "returned", tags, saves },
    askedBy, batch
  );
}

function followRowOf(db: DB, changeId: number): ChangeRow | undefined {
  return db
    .prepare(
      `SELECT * FROM subject_changes WHERE action = 'tags_follow' AND undone_at IS NULL
       AND json_extract(new_json, '$.follows_change_id') = ? ORDER BY id LIMIT 1`
    )
    .get(changeId) as ChangeRow | undefined;
}

// A tag whose batch was undone in the meantime (`subjects undo-batch`, out of order)
// is gone for good: undo leaves it out rather than bring back a batch the user undid.
function batchUndone(db: DB, batchId: string | undefined): boolean {
  if (!batchId) return false;
  const b = db.prepare("SELECT undone_at FROM subject_changes WHERE action = 'tag_batch' AND batch_id = ? LIMIT 1").get(batchId) as
    | { undone_at: number | null }
    | undefined;
  return b !== undefined && b.undone_at !== null;
}

// The tags must still sit where the follow left them; otherwise undo refuses
// (`state_changed`) rather than guess, like the correction's own check.
function followCheck(db: DB, f: ChangeRow): string | null {
  const nu = parse(f.new_json);
  if (nu.how === "moved") {
    for (const id of nu.tags as string[]) {
      if (batchUndone(db, nu.tag_batches?.[id])) continue;
      const t = db.prepare("SELECT subject_id FROM subject_tags WHERE id = ?").get(id) as { subject_id: string | null } | undefined;
      if (!t || t.subject_id !== nu.into) return `the tag ${id} the merge moved is no longer on ${nu.into}`;
    }
    return null;
  }
  for (const t of nu.tags as TagRow[]) {
    if (batchUndone(db, t.batch_id)) continue;
    if (db.prepare("SELECT 1 FROM subject_tags WHERE id = ?").get(t.id)) return `the tag ${t.id} exists again`;
    if (db.prepare("SELECT 1 FROM subject_tags WHERE instance_id = ? AND batch_id IS NOT NULL").get(t.instance_id)) {
      return `the save ${t.instance_id} the ${nu.action} returned has a tag again`;
    }
  }
  return null;
}

// Runs before the correction's own reversal, so a merge's tags go back to a subject
// that still exists and a split's or retire's rows go back under their old subject id.
function reverseFollow(db: DB, f: ChangeRow): number {
  const nu = parse(f.new_json);
  let n = 0;
  if (nu.how === "moved") {
    const move = db.prepare("UPDATE subject_tags SET subject_id = ? WHERE id = ?");
    for (const id of nu.tags as string[]) {
      if (batchUndone(db, nu.tag_batches?.[id])) continue;
      n += move.run(nu.from, id).changes;
    }
    return n;
  }
  const ins = db.prepare(
    `INSERT INTO subject_tags (id, instance_id, subject_id, outcome, quote, wish, made_by, trial_run_id, batch_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const t of nu.tags as TagRow[]) {
    if (batchUndone(db, t.batch_id)) continue;
    ins.run(t.id, t.instance_id, t.subject_id, t.outcome, t.quote, t.wish, t.made_by, t.trial_run_id, t.batch_id, t.created_at);
    n++;
  }
  return n;
}

export interface AppliedChange {
  position: number; change_id: number; action: string; subject_id: string | null; subject_name: string | null; summary: string; old: Json; new: Json;
  tags_follow: { change_id: number; summary: string } | null;
}

// Applies a file's changes in one transaction (a savepoint inside the caller's, when
// there is one, like `undoBatch`): each change sees the earlier ones, the list rules run
// after every change, and any problem rolls the whole file back. FEATURE-009 refreshes
// the search index at the end; FEATURE-010's tags follow each change as it is applied.
export function applyChanges(
  db: DB,
  changes: unknown,
  askedBy: AskedBy
): { changed: true; batch: string; changes: AppliedChange[] } | { changed: false; problems: Problem[] } {
  if (!Array.isArray(changes)) {
    return { changed: false, problems: [{ rule: "bad_shape", message: 'The file must be JSON of the shape { "asked_by": "user" | "agent", "changes": [ ... ] }.' }] };
  }
  if (changes.length === 0) return { changed: false, problems: [{ rule: "no_changes", message: "The file holds no changes." }] };
  // Corrections apply to the set list only. Before the trial a new proposal is the
  // change, and in the fix round that round's proposal is.
  if (setSubjects(db).length === 0) {
    return {
      changed: false,
      problems: [{
        rule: "list_not_set",
        message:
          "The list is not set yet, so there is nothing to correct. Before the trial, send a new list with `pre-kompl subjects propose`; in the trial's fix round, put the change in that round's proposal.",
      }],
    };
  }
  const batch = `chg_${randomUUID().slice(0, 12)}`;
  const ids: number[] = [];
  const follows = new Map<number, number>();
  try {
    db.transaction(() => {
      const now = Date.now();
      const topics = buildTopicIndex(db);
      const facts = askedBy === "user" ? null : userFacts(db);
      changes.forEach((raw: unknown, i: number) => {
        const pos = `change ${i + 1}`;
        if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw refusal("bad_shape", `${pos} is not an object.`);
        const c = raw as Json;
        if (!ACTIONS.includes(c.action)) {
          throw refusal("bad_shape", `${pos}: "action" must be one of ${ACTIONS.join(", ")}.`);
        }
        const id = applyOne(db, c, pos, askedBy, facts, batch, now);
        ids.push(id);
        const f = followTags(db, id, now, askedBy, batch);
        if (f !== null) follows.set(id, f);
        const problems = listProblems(db, topics);
        if (problems.length) {
          // A refused split's new id is rolled back with it, so the message names it
          // as "the new subject" rather than an id that will never exist.
          const row = db.prepare("SELECT action, new_json FROM subject_changes WHERE id = ?").get(id) as { action: string; new_json: string };
          const fresh = row.action === "split" ? (parse(row.new_json).new_subject.id as string) : null;
          throw new Refusal(
            problems.map((p) => ({ rule: p.rule, message: `${pos} (${c.action}): ${fresh ? p.message.split(fresh).join("the new subject") : p.message}` }))
          );
        }
      });
      // FEATURE-009: the change shows in keyword search at once.
      syncSubjectFts(db);
    })();
  } catch (e) {
    if (e instanceof Refusal) return { changed: false, problems: e.problems };
    throw e;
  }
  const rowOf = (id: number) => db.prepare("SELECT * FROM subject_changes WHERE id = ?").get(id) as ChangeRow;
  const rows = ids.map(rowOf);
  return {
    changed: true,
    batch,
    changes: rows.map((r, i) => ({
      position: i + 1,
      change_id: r.id,
      action: r.action,
      subject_id: r.subject_id,
      subject_name: nameOf(db, r.subject_id),
      summary: describe(db, r),
      old: parse(r.old_json),
      new: parse(r.new_json),
      tags_follow: follows.has(r.id) ? { change_id: follows.get(r.id)!, summary: describe(db, rowOf(follows.get(r.id)!)) } : null,
    })),
  };
}

// ---- new subjects from wishes (FEATURE-013) -------------------------------------

export interface NewSubject {
  name: string; for: string; not_for: string; variants: string[];
  from_wishes: Array<{ save: string; tag: string; wish: string }>; min_saves: number;
}

// Adds set subjects (origin `wish`) in one transaction, each logged as its own `add`
// row in one `chg_` batch. The whole set list plus the new subjects must pass
// FEATURE-005's list rules first: a wish group can't bring back a name or word the list
// already has. Undone by `subjects undo` like a correction (REVERSALS.add).
export function addSubjects(
  db: DB,
  entries: NewSubject[],
  askedBy: AskedBy
): { changed: true; batch: string; added: Array<{ id: string; name: string; change_id: number }> } | { changed: false; problems: Problem[] } {
  if (entries.length === 0) return { changed: false, problems: [{ rule: "no_changes", message: "No subject to add." }] };
  if (askedBy !== "user") {
    const generic = entries.flatMap((e) => genericNameProblem(e.name, "the new subjects") ?? []);
    if (generic.length) return { changed: false, problems: generic };
  }
  const topics = buildTopicIndex(db);
  const { subjects, input } = setListInput(db);
  const all = [...input, ...entries.map((e) => ({ name: e.name, for: e.for, not_for: e.not_for, variants: e.variants }))];
  const checked = checkListRules({ subjects: all }, topics);
  // Positions past the set list are the new subjects; name them, not "subject 7".
  const label = (n: number) => (n <= subjects.length ? subjects[n - 1]?.id : `the new subject ${quoted(entries[n - subjects.length - 1]?.name ?? "")}`);
  if (checked.problems.length) {
    return {
      changed: false,
      problems: checked.problems.map((p) => ({ rule: p.rule, message: p.message.replace(/\bsubject (\d+)\b/g, (m, n: string) => label(Number(n)) ?? m) })),
    };
  }
  const fresh = checked.subjects.slice(subjects.length);
  const batch = `chg_${randomUUID().slice(0, 12)}`;
  const added: Array<{ id: string; name: string; change_id: number }> = [];
  try {
    db.transaction(() => {
      const now = Date.now();
      const insGroup = db.prepare("INSERT INTO topic_groups (id, label, subject_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)");
      const insWord = db.prepare("INSERT INTO topic_group_variants (variant, group_id) VALUES (?, ?)");
      fresh.forEach((s, i) => {
        const e = entries[i];
        const id = `sub_${randomUUID().slice(0, 12)}`;
        db.prepare(
          `INSERT INTO subjects (id, name, for_note, not_for_note, state, origin, created_at, updated_at)
           VALUES (?, ?, ?, ?, 'set', 'wish', ?, ?)`
        ).run(id, s.name, s.for, s.not_for, now, now);
        // Holding one word of a spelling group holds the whole group, as in a proposal.
        const groups: string[] = [];
        const words: string[] = [];
        for (const key of s.groups) {
          const g = topics.groups.get(key)!;
          const gid = `tg_${randomUUID().slice(0, 12)}`;
          insGroup.run(gid, g.label, id, now, now);
          for (const w of g.words) insWord.run(w, gid);
          groups.push(gid);
          words.push(...g.words);
        }
        const changeId = logRow(
          db, now, "add", id, null,
          { name: s.name, for: s.for, not_for: s.not_for, groups, words, from_wishes: e.from_wishes, min_saves: e.min_saves },
          askedBy, batch
        );
        added.push({ id, name: s.name, change_id: changeId });
      });
      // A safety net: the rules passed above on the same list.
      const problems = listProblems(db, topics);
      if (problems.length) throw new Refusal(problems);
      syncSubjectFts(db);
    })();
  } catch (e) {
    if (e instanceof Refusal) return { changed: false, problems: e.problems };
    throw e;
  }
  return { changed: true, batch, added };
}

// ---- describing log rows -------------------------------------------------------

function describe(db: DB, r: ChangeRow): string {
  const old = parse(r.old_json);
  const nu = parse(r.new_json);
  const s = r.subject_id;
  switch (r.action) {
    case "rename":
      return `rename ${s}: ${quoted(old.name)} -> ${quoted(nu.name)}`;
    case "notes":
      return `notes ${subjectLabel(db, s)}: ${(nu.fields as string[]).map((f) => (f === "for" ? '"for"' : '"not for"')).join(" and ")} edited`;
    case "retire": {
      const words = (old.groups as LoggedGroup[]).flatMap((g) => g.variants);
      return `retire ${subjectLabel(db, s)}: ${plural(words.length, "word")} unmapped${words.length ? ` (${words.join(", ")})` : ""}`;
    }
    case "merge":
      return `merge ${subjectLabel(db, s)} into ${subjectLabel(db, nu.into)}: ${plural((nu.groups as string[]).length, "topic group")} moved`;
    case "split": {
      const words = nu.words as string[];
      const took = words.length ? `took ${plural(words.length, "word")} (${words.join(", ")})` : "took no words";
      return `split ${subjectLabel(db, s)}: new subject ${nu.new_subject.id} ${quoted(nu.new_subject.name)} ${took}`;
    }
    case "undo":
      return `undo of change #${nu.undoes_change_id} (${nu.action})${nu.tags_follow_id ? ` with its tag moves (change #${nu.tags_follow_id})` : ""}`;
    case "tags_follow":
      return nu.how === "moved"
        ? `tags_follow: ${plural((nu.tags as unknown[]).length, "tag")} moved from ${subjectLabel(db, nu.from)} to ${subjectLabel(db, nu.into)} (with change #${nu.follows_change_id}, ${nu.action})`
        : `tags_follow: ${plural((nu.saves as unknown[]).length, "save")} returned to the tagging queue from ${subjectLabel(db, nu.from)} (with change #${nu.follows_change_id}, ${nu.action})`;
    case "import_join": {
      const joins = (nu.joins ?? []) as Array<{ subject: string; words: string[] }>;
      const n = joins.reduce((k, j) => k + j.words.length, 0);
      return `import_join: ${plural(n, "topic word")} joined by spelling: ${joins.map((j) => `${j.words.join(", ")} -> ${subjectLabel(db, j.subject)}`).join("; ")}`;
    }
    case "tag_batch":
      return `tag_batch ${nu.batch}: ${nu.counts?.tags} ${nu.retag ? "re-tags" : "tags"} (${nu.counts?.subject} with a subject, ${nu.counts?.no_fit} no subject fits, ${nu.counts?.unsure} unsure)`;
    case "tag_batch_undo":
      return (
        `tag_batch_undo ${nu.batch}: ${nu.tags_removed} tags removed` +
        (typeof nu.restored === "number" ? `, ${nu.restored} earlier tags restored` : "") +
        ` (undoes change #${nu.undoes_change_id})`
      );
    case "list_set": {
      const n = (nu.subject_ids as string[] | undefined)?.length ?? 0;
      const base = nu.trial === null ? `list_set: ${n} subjects set without a trial` : `list_set: ${n} subjects set after trial ${nu.trial}`;
      if (!nu.reproposal || !nu.replaced) return base;
      const r = nu.replaced as Json;
      return `${base}, replacing the list (${(r.kept as unknown[]).length} kept, ${(r.new as unknown[]).length} new, ${(r.dropped as unknown[]).length} dropped; ${plural((r.tags_returned as unknown[]).length, "tag")} returned to the queue)`;
    }
    case "add": {
      const n = ((nu.from_wishes ?? []) as unknown[]).length;
      return `add ${s} ${quoted(nu.name)}: new subject from ${n} ${n === 1 ? "wish" : "wishes"} of no-fit saves`;
    }
    case "reproposal":
      return `reproposal: a new list of ${plural((nu.subjects as unknown[]).length, "subject")} proposed (${nu.kept} kept, ${nu.new} new, ${(nu.dropped as unknown[]).length} to drop); the set list stays in use until it is set`;
    case "fix_round":
      return `fix_round: the trial's one fix round (trial ${nu.trial})`;
    default:
      return r.action;
  }
}

// ---- undo ----------------------------------------------------------------------

// Before a reversal, the touched rows must still look like the change left them;
// otherwise undo refuses (`state_changed`) rather than guess. Newest-first undo and no
// other writer of the set list (FEATURE-006 plan) make this hold in normal use.
interface Reversal { check(db: DB, r: ChangeRow, old: Json, nu: Json): string | null; apply(db: DB, r: ChangeRow, old: Json, nu: Json, askedBy: AskedBy): Json }

const groupOwner = (db: DB, gid: string) =>
  (db.prepare("SELECT subject_id FROM topic_groups WHERE id = ?").get(gid) as { subject_id: string | null } | undefined)?.subject_id;

const REVERSALS: Record<string, Reversal> = {
  rename: {
    check(db, r, _old, nu) {
      const s = subjectRow(db, r.subject_id!);
      if (!s || s.state !== "set") return `${r.subject_id} is no longer a set subject`;
      return s.name === nu.name ? null : `${r.subject_id} is now named ${quoted(s.name)}, not ${quoted(nu.name)}`;
    },
    apply(db, r, old) {
      db.prepare("UPDATE subjects SET name = ?, updated_at = ? WHERE id = ?").run(old.name, old.updated_at, r.subject_id);
      return { name: old.name };
    },
  },
  notes: {
    check(db, r, _old, nu) {
      const s = subjectRow(db, r.subject_id!);
      if (!s || s.state !== "set") return `${r.subject_id} is no longer a set subject`;
      const cur: Json = { for: s.for_note, not_for: s.not_for_note };
      const differ = (nu.fields as string[]).filter((f) => cur[f] !== nu[f]);
      return differ.length ? `the ${differ.join(" and ")} note of ${r.subject_id} changed since` : null;
    },
    apply(db, r, old, nu) {
      const s = subjectRow(db, r.subject_id!)!;
      const next: Json = { for: s.for_note, not_for: s.not_for_note };
      for (const f of nu.fields as string[]) next[f] = old[f];
      db.prepare("UPDATE subjects SET for_note = ?, not_for_note = ?, updated_at = ? WHERE id = ?").run(next.for, next.not_for, old.updated_at, r.subject_id);
      return { for: next.for, not_for: next.not_for };
    },
  },
  retire: {
    check(db, r, old) {
      const s = subjectRow(db, r.subject_id!);
      if (!s || s.state !== "retired") return `${r.subject_id} is no longer retired`;
      for (const g of old.groups as LoggedGroup[]) {
        if (db.prepare("SELECT 1 FROM topic_groups WHERE id = ?").get(g.id)) return `the topic group ${g.id} exists again`;
        for (const w of g.variants) {
          if (db.prepare("SELECT 1 FROM topic_group_variants WHERE variant = ?").get(w)) return `the word ${quoted(w)} is mapped again`;
        }
      }
      return null;
    },
    // The logged group rows go back with their ids, labels, timestamps and words.
    apply(db, r, old) {
      const insGroup = db.prepare("INSERT INTO topic_groups (id, label, subject_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)");
      const insWord = db.prepare("INSERT INTO topic_group_variants (variant, group_id) VALUES (?, ?)");
      for (const g of old.groups as LoggedGroup[]) {
        insGroup.run(g.id, g.label, r.subject_id, g.created_at, g.updated_at);
        for (const w of g.variants) insWord.run(w, g.id);
      }
      db.prepare("UPDATE subjects SET state = 'set', updated_at = ? WHERE id = ?").run(old.updated_at, r.subject_id);
      return { state: "set", groups: (old.groups as LoggedGroup[]).map((g) => g.id) };
    },
  },
  merge: {
    check(db, r, _old, nu) {
      const d = subjectRow(db, r.subject_id!);
      if (!d || d.state !== "retired") return `${r.subject_id} is no longer retired`;
      const into = subjectRow(db, nu.into);
      if (!into || into.state !== "set") return `${nu.into} is no longer a set subject`;
      const off = (nu.groups as string[]).filter((g) => groupOwner(db, g) !== nu.into);
      return off.length ? `the topic groups ${off.join(", ")} are no longer under ${nu.into}` : null;
    },
    apply(db, r, old, nu) {
      const move = db.prepare("UPDATE topic_groups SET subject_id = ?, updated_at = ? WHERE id = ?");
      for (const g of nu.groups as string[]) move.run(r.subject_id, old.group_updated_at[g], g);
      db.prepare("UPDATE subjects SET state = 'set', updated_at = ? WHERE id = ?").run(old.updated_at, r.subject_id);
      return { state: "set", groups: nu.groups };
    },
  },
  split: {
    check(db, r, _old, nu) {
      const a = subjectRow(db, r.subject_id!);
      if (!a || a.state !== "set") return `${r.subject_id} is no longer a set subject`;
      const e = subjectRow(db, nu.new_subject.id);
      if (!e || e.state !== "set" || e.origin !== "split") return `the split's subject ${nu.new_subject.id} is no longer a set subject`;
      const held = (db.prepare("SELECT id FROM topic_groups WHERE subject_id = ? ORDER BY id").all(e.id) as Array<{ id: string }>).map((g) => g.id);
      const logged = [...(nu.groups as string[])].sort();
      if (held.length !== logged.length || held.some((g, i) => g !== logged[i])) return `${e.id} no longer holds exactly the groups the split moved`;
      if (db.prepare("SELECT 1 FROM subject_tags WHERE subject_id = ? LIMIT 1").get(e.id)) return `${e.id} has tags`;
      return null;
    },
    // Only the subject the split created is deleted; its groups go back first, because
    // foreign keys are on.
    apply(db, r, old, nu) {
      const move = db.prepare("UPDATE topic_groups SET subject_id = ?, updated_at = ? WHERE id = ?");
      for (const g of nu.groups as string[]) move.run(r.subject_id, old.group_updated_at[g], g);
      db.prepare("DELETE FROM subjects WHERE id = ?").run(nu.new_subject.id);
      return { deleted_subject: nu.new_subject.id, groups: nu.groups };
    },
  },
  // FEATURE-010: the words an import joined by spelling leave their group again. The
  // join step reads undone `import_join` rows and never joins those words again.
  import_join: {
    check(db, _r, _old, nu) {
      for (const j of (nu.joins ?? []) as Array<{ group: string; words: string[] }>) {
        for (const w of j.words) {
          const v = db.prepare("SELECT group_id FROM topic_group_variants WHERE variant = ?").get(w) as { group_id: string } | undefined;
          if (!v || v.group_id !== j.group) return `the word ${quoted(w)} is no longer in the topic group ${j.group}`;
        }
      }
      return null;
    },
    apply(db, _r, _old, nu) {
      const del = db.prepare("DELETE FROM topic_group_variants WHERE variant = ? AND group_id = ?");
      const words: string[] = [];
      for (const j of (nu.joins ?? []) as Array<{ group: string; words: string[] }>) {
        for (const w of j.words) {
          del.run(w, j.group);
          words.push(w);
        }
      }
      return { words_unjoined: words };
    },
  },
  // FEATURE-013: a subject added from wishes is deleted again, with its topic groups.
  // Tags on it block the undo; newest-first undo reverses the newer batches first.
  add: {
    check(db, r, _old, nu) {
      const s = subjectRow(db, r.subject_id!);
      if (!s || s.state !== "set" || s.origin !== "wish") return `${r.subject_id} is no longer a set subject added from wishes`;
      if (db.prepare("SELECT 1 FROM subject_tags WHERE subject_id = ? LIMIT 1").get(s.id)) return `${s.id} has tags`;
      const held = (db.prepare("SELECT id FROM topic_groups WHERE subject_id = ? ORDER BY id").all(s.id) as Array<{ id: string }>).map((g) => g.id);
      const logged = [...((nu.groups ?? []) as string[])].sort();
      if (held.length !== logged.length || held.some((g, i) => g !== logged[i])) return `${s.id} no longer holds exactly the topic groups it was added with`;
      return null;
    },
    apply(db, r) {
      db.prepare("DELETE FROM topic_group_variants WHERE group_id IN (SELECT id FROM topic_groups WHERE subject_id = ?)").run(r.subject_id);
      db.prepare("DELETE FROM topic_groups WHERE subject_id = ?").run(r.subject_id);
      db.prepare("DELETE FROM subjects WHERE id = ?").run(r.subject_id);
      return { deleted_subject: r.subject_id };
    },
  },
  tag_batch: {
    check: () => null,
    // undoBatch writes its own `tag_batch_undo` row and only records `asked_by`, so
    // `run` (not reachable from the CLI) passes through as written.
    apply(db, _r, _old, nu, askedBy) {
      const res = undoBatch(db, nu.batch, askedBy as "user" | "agent");
      if (!res.undone) throw new Refusal([res.problem]);
      return {
        batch: nu.batch, tags_removed: res.tags_removed, saves: res.saves.length,
        ...(nu.retag ? { restored: res.restored, not_restored: res.not_restored } : {}),
      };
    },
  },
};

// The newest change not yet undone, skipping the undo records themselves, so repeated
// undos walk back through the log. A `tags_follow` row is skipped too: it is undone
// with its correction, in the same step.
function undoTarget(db: DB): { row: ChangeRow; problem: Problem | null } | { row: null; problem: Problem } {
  const row = db
    .prepare("SELECT * FROM subject_changes WHERE undone_at IS NULL AND action NOT IN ('undo', 'tag_batch_undo', 'tags_follow') ORDER BY id DESC LIMIT 1")
    .get() as ChangeRow | undefined;
  if (!row) return { row: null, problem: { rule: "nothing_to_undo", message: "The change log holds no change that can still be undone." } };
  if (!REVERSALS[row.action]) {
    // FEATURE-013: a re-proposal belongs to its trial, like the first list's.
    const history = row.action === "list_set" || row.action === "fix_round" || row.action === "reproposal";
    const why = history ? "it is list history (the set list and its trial, when one was drawn), which undo does not reverse" : "undo can't reverse that action";
    return {
      row,
      problem: { rule: "cannot_undo", message: `The newest change not yet undone is change #${row.id} (${row.action}, ${iso(row.changed_at)}); ${why}.` },
    };
  }
  const why = REVERSALS[row.action].check(db, row, parse(row.old_json), parse(row.new_json));
  if (why !== null) return { row, problem: stateChanged(row, why) };
  // Checked here too, so `subjects log` names a refused next undo truthfully.
  const follow = followRowOf(db, row.id);
  const fwhy = follow ? followCheck(db, follow) : null;
  return { row, problem: fwhy === null ? null : stateChanged(row, fwhy) };
}

const stateChanged = (r: ChangeRow, why: string): Problem => ({
  rule: "state_changed",
  message: `Change #${r.id} (${r.action}, ${iso(r.changed_at)}) can't be undone exactly: ${why}. Nothing was changed.`,
});

export interface UndoResult { undone: true; change_id: number; action: string; undo_id: number | null; subject_id: string | null; summary: string; restored: Json }

// Reverses the newest change not yet undone, in one transaction (a savepoint inside
// the caller's, when there is one). An undo not asked for by the user can't reverse a
// change the user asked for (AC-007).
export function undoLast(db: DB, askedBy: AskedBy): UndoResult | { undone: false; problems: Problem[] } {
  const t = undoTarget(db);
  if (t.problem) return { undone: false, problems: [t.problem] };
  const row = t.row!;
  if (askedBy !== "user" && row.asked_by === "user") {
    return {
      undone: false,
      problems: [{
        rule: "protected_user_change",
        message: `The newest change, #${row.id} (${describe(db, row)}, ${iso(row.changed_at)}), was asked for by the user; only a change the user asks for can alter it.`,
      }],
    };
  }
  const summary = describe(db, row);
  let restored: Json = {};
  let undoId: number | null = null;
  try {
    db.transaction(() => {
      const old = parse(row.old_json);
      const nu = parse(row.new_json);
      const rev = REVERSALS[row.action];
      const why = rev.check(db, row, old, nu);
      if (why !== null) throw new Refusal([stateChanged(row, why)]);
      // FEATURE-010: the correction's tag moves go back first, in the same step.
      const follow = followRowOf(db, row.id);
      let tagsRestored: number | null = null;
      if (follow) {
        const fwhy = followCheck(db, follow);
        if (fwhy !== null) throw new Refusal([stateChanged(row, fwhy)]);
        tagsRestored = reverseFollow(db, follow);
      }
      restored = rev.apply(db, row, old, nu, askedBy);
      if (tagsRestored !== null) restored = { ...restored, tags_restored: tagsRestored };
      if (row.action !== "tag_batch") {
        const now = Date.now();
        db.prepare("UPDATE subject_changes SET undone_at = ? WHERE id = ?").run(now, row.id);
        if (follow) db.prepare("UPDATE subject_changes SET undone_at = ? WHERE id = ?").run(now, follow.id);
        undoId = logRow(
          db, now, "undo", row.subject_id, null,
          { undoes_change_id: row.id, action: row.action, ...(follow ? { tags_follow_id: follow.id } : {}) },
          askedBy, row.batch_id
        );
      }
      syncSubjectFts(db);
    })();
  } catch (e) {
    if (e instanceof Refusal) return { undone: false, problems: e.problems };
    throw e;
  }
  return { undone: true, change_id: row.id, action: row.action, undo_id: undoId, subject_id: row.subject_id, summary, restored };
}

// ---- the log -------------------------------------------------------------------

export interface LogEntry {
  id: number; changed_at: string; action: string; asked_by: string; batch_id: string | null; subject_id: string | null; subject_name: string | null;
  summary: string; old: Json | null; new: Json | null; undone_at: string | null;
}
export interface NextUndo {
  change_id: number | null; action: string | null; asked_by: string | null; changed_at: string | null; summary: string | null; problem: Problem | null;
}

// Every row of every action, newest first. A tag batch shows its counts, not every
// tag: `subjects review --batch` shows those.
export function readLog(db: DB, limit?: number): { changes: LogEntry[]; next_undo: NextUndo } {
  const rows = (limit === undefined
    ? db.prepare("SELECT * FROM subject_changes ORDER BY id DESC").all()
    : db.prepare("SELECT * FROM subject_changes ORDER BY id DESC LIMIT ?").all(limit)) as ChangeRow[];
  const changes = rows.map((r) => {
    let nu: Json | null = r.new_json === null ? null : parse(r.new_json);
    let old: Json | null = r.old_json === null ? null : parse(r.old_json);
    if (r.action === "tag_batch" && nu) {
      nu = {
        batch: nu.batch, made_by: nu.made_by, trial: nu.trial, counts: nu.counts, ...(nu.retag ? { retag: true } : {}),
        tags: `see \`pre-kompl subjects review --batch ${nu.batch}\``,
      };
      // A re-tag batch keeps every tag it replaced in full (FEATURE-013); the count is enough here.
      if (old && Array.isArray(old.replaced)) old = { replaced: old.replaced.length };
    }
    if (r.action === "tags_follow" && nu) {
      nu = { follows_change_id: nu.follows_change_id, action: nu.action, from: nu.from, into: nu.into, how: nu.how, tags: (nu.tags as unknown[]).length, saves: nu.saves };
    }
    return {
      id: r.id,
      changed_at: iso(r.changed_at),
      action: r.action,
      asked_by: r.asked_by,
      batch_id: r.batch_id,
      subject_id: r.subject_id,
      subject_name: nameOf(db, r.subject_id),
      summary: describe(db, r),
      old,
      new: nu,
      undone_at: r.undone_at === null ? null : iso(r.undone_at),
    };
  });
  const t = undoTarget(db);
  const next_undo: NextUndo = {
    change_id: t.row?.id ?? null,
    action: t.row?.action ?? null,
    asked_by: t.row?.asked_by ?? null,
    changed_at: t.row ? iso(t.row.changed_at) : null,
    summary: t.row ? describe(db, t.row) : null,
    problem: t.problem,
  };
  return { changes, next_undo };
}

// ---- CLI -----------------------------------------------------------------------

// subject-trial.ts and subject-tagging.ts each keep their own copy; `key` names the
// false flag under --json.
function refuse(problems: Problem[], json: boolean | undefined, what: string, key: "changed" | "undone" | "shown"): never {
  if (json) console.log(JSON.stringify({ [key]: false, problems }, null, 2));
  else {
    console.error(`Refused; ${what} (${problems.length} problem${problems.length === 1 ? "" : "s"}):`);
    for (const p of problems) console.error(`  ${p.rule}: ${p.message}`);
  }
  process.exit(1);
}

// `asked_by` is required and never defaulted: the mark decides what an automatic change
// may touch later (AC-007). Whether the user really asked is the skill's to teach.
function askedByOf(v: unknown, where: string): { askedBy: "user" | "agent" | null; problem: Problem | null } {
  if (v === undefined || v === null || v === "") {
    return { askedBy: null, problem: { rule: "missing_asked_by", message: `Say who asked for this: give ${where} as "user" or "agent".` } };
  }
  if (v !== "user" && v !== "agent") return { askedBy: null, problem: { rule: "bad_shape", message: `${where} must be "user" or "agent" (got ${JSON.stringify(v)}).` } };
  return { askedBy: v, problem: null };
}

// `pre-kompl subjects change <file|-> [--json]`
export function cmdSubjectsChange(file: string, opts: { json?: boolean } = {}): void {
  const text = readInput(file);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    refuse([{ rule: "bad_shape", message: `The file is not valid JSON: ${(e as Error).message}` }], opts.json, "nothing was changed", "changed");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    refuse(
      [{ rule: "bad_shape", message: 'The file must be JSON of the shape { "asked_by": "user" | "agent", "changes": [ ... ] }.' }],
      opts.json, "nothing was changed", "changed"
    );
  }
  const p = parsed as Json;
  const who = askedByOf(p.asked_by, '"asked_by"');
  if (who.problem) refuse([who.problem], opts.json, "nothing was changed", "changed");

  const db = openDb(loadConfig().dbPath);
  let res: ReturnType<typeof applyChanges>;
  try {
    res = applyChanges(db, p.changes, who.askedBy!);
  } finally {
    db.close();
  }
  if (!res.changed) return refuse(res.problems, opts.json, "nothing was changed", "changed");
  if (opts.json) {
    console.log(JSON.stringify({ changed: true, asked_by: who.askedBy, batch: res.batch, changes: res.changes }, null, 2));
    return;
  }
  console.log(`Applied ${res.changes.length} change${res.changes.length === 1 ? "" : "s"} as ${res.batch} (asked by ${who.askedBy}):`);
  for (const c of res.changes) {
    console.log(`  #${c.change_id} ${c.summary}`);
    if (c.tags_follow) console.log(`  #${c.tags_follow.change_id} ${c.tags_follow.summary}`);
  }
  console.log("Undo the newest with `pre-kompl subjects undo --asked-by <user|agent>`.");
}

// `pre-kompl subjects log [--limit <n>] [--json]`: reads only.
export function cmdSubjectsLog(opts: { limit?: string; json?: boolean } = {}): void {
  let limit: number | undefined;
  if (opts.limit !== undefined) {
    limit = /^\d+$/.test(opts.limit.trim()) ? Number(opts.limit.trim()) : NaN;
    if (!Number.isSafeInteger(limit) || limit < 1) {
      refuse([{ rule: "bad_shape", message: `--limit must be a whole number of 1 or more (got "${opts.limit}").` }], opts.json, "nothing was shown", "shown");
    }
  }
  const db = openDb(loadConfig().dbPath);
  let out: ReturnType<typeof readLog>;
  try {
    out = readLog(db, limit);
  } finally {
    db.close();
  }
  if (opts.json) {
    console.log(JSON.stringify(out, null, 2));
    return;
  }
  if (out.changes.length === 0) console.log("The change log is empty.");
  for (const c of out.changes) {
    const undone = c.undone_at ? `  [undone ${c.undone_at}]` : "";
    console.log(`#${c.id}  ${c.changed_at}  by ${c.asked_by}  ${c.summary}${undone}`);
  }
  const n = out.next_undo;
  console.log(
    n.problem === null
      ? `\nNext undo reverses change #${n.change_id}: ${n.summary} (asked by ${n.asked_by}).`
      : `\nNext undo is refused: ${n.problem.rule}: ${n.problem.message}`
  );
}

// `pre-kompl subjects undo --asked-by <user|agent> [--json]`
export function cmdSubjectsUndo(opts: { askedBy?: string; json?: boolean } = {}): void {
  const who = askedByOf(opts.askedBy, "--asked-by");
  if (who.problem) refuse([who.problem], opts.json, "nothing was undone", "undone");
  const db = openDb(loadConfig().dbPath);
  let res: ReturnType<typeof undoLast>;
  try {
    res = undoLast(db, who.askedBy!);
  } finally {
    db.close();
  }
  if (!res.undone) return refuse(res.problems, opts.json, "nothing was undone", "undone");
  if (opts.json) {
    console.log(JSON.stringify({ ...res, asked_by: who.askedBy }, null, 2));
    return;
  }
  console.log(`Undid change #${res.change_id}: ${res.summary} (asked by ${who.askedBy}).`);
  if (typeof res.restored.tags_restored === "number") console.log(`With it, its tag moves were reversed: ${plural(res.restored.tags_restored, "tag")} back.`);
}
