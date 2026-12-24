// A new proposal on a set list (PRD Amendment 2 Change 1 steps 9 and 11, FR-29;
// FEATURE-013; docs/decisions/subject-design.md). When FEATURE-012's re-proposal flag
// is set, the agent's one new proposal goes through the same list rules, two-run trial
// and one fix round as the first list, and then replaces the set list.
//
// The new list is staged, not written over the set list: the set list stays in use for
// tagging, counts, search and corrections until the new one is set, and its topic
// groups can't be copied for the staged list because `topic_group_variants.variant` is
// a primary key (one word, one group). So a staged list is the `reproposal` row's JSON
// (or its fix round's): kept subjects are named by their set ids, new ones are
// `proposed` rows with no topic-group rows, and nothing covers saves through them until
// the replacement (`coveredByTopicMapping` depends on that). The replacement runs inside
// `setList`'s transaction: kept ids keep their tags and their groups, dropped subjects'
// live tags go (logged in full) so those saves return to the tagging queue, and the
// whole replacement is trial history, like the first `list_set`.
//
// A fact the user set (FEATURE-006's mark) can't be altered by the agent's proposal:
// it is refused when stored, and a user change made while the proposal waits wins at
// set. No network, no LLM (NFR-1).
import { randomUUID } from "node:crypto";
import type { DB } from "./db.js";
import { syncSubjectFts } from "./db.js";
import { buildTopicIndex, norm, type ProposedSubject, type TopicIndex } from "./subject-list.js";
import { factLabel, listProblems, userFacts, type UserFact } from "./subject-corrections.js";
import { clearReproposalFlag } from "./subject-digest.js";
import type { Problem } from "./subject-trial.js";

export interface StagedSubject { id: string; name: string; for: string; not_for: string; groups: string[]; kept: boolean }

export interface OpenReproposal {
  change_id: number;
  changed_at: number;
  trial: { id: string; created_at: number } | null;
  fix_round: number | null;
  staged: StagedSubject[];
  original: StagedSubject[];
}

// The newest `reproposal` row after the newest `list_set` row, or null. Its trial is
// the newest trial sample drawn at or after it; its staged list is that trial's
// re-proposal fix round when there is one, else the row's own list.
export function openReproposal(db: DB): OpenReproposal | null {
  const lastSet = db.prepare("SELECT id FROM subject_changes WHERE action = 'list_set' ORDER BY id DESC LIMIT 1").get() as { id: number } | undefined;
  const row = db
    .prepare("SELECT id, changed_at, new_json FROM subject_changes WHERE action = 'reproposal' AND id > ? ORDER BY id DESC LIMIT 1")
    .get(lastSet?.id ?? 0) as { id: number; changed_at: number; new_json: string } | undefined;
  if (!row) return null;
  const trial = (db
    .prepare("SELECT id, created_at FROM samples WHERE purpose = 'trial' AND created_at >= ? ORDER BY created_at DESC, id LIMIT 1")
    .get(row.changed_at) as { id: string; created_at: number } | undefined) ?? null;
  const fix = trial
    ? (db
        .prepare(
          `SELECT id, new_json FROM subject_changes WHERE action = 'fix_round' AND json_extract(new_json, '$.trial') = ?
           AND json_extract(new_json, '$.reproposal') = 1 ORDER BY id DESC LIMIT 1`
        )
        .get(trial.id) as { id: number; new_json: string } | undefined)
    : undefined;
  const original = (JSON.parse(row.new_json) as { subjects: StagedSubject[] }).subjects;
  const staged = fix ? (JSON.parse(fix.new_json) as { subjects: StagedSubject[] }).subjects : original;
  return { change_id: row.id, changed_at: row.changed_at, trial, fix_round: fix?.id ?? null, staged, original };
}

// ---- shared ---------------------------------------------------------------------

class Refused extends Error {
  constructor(readonly problems: Problem[]) {
    super("refused");
  }
}

interface SetRow { id: string; name: string; for_note: string | null; not_for_note: string | null; state: string }

function setRows(db: DB): SetRow[] {
  return db.prepare("SELECT id, name, for_note, not_for_note, state FROM subjects WHERE state = 'set' ORDER BY id").all() as SetRow[];
}

type Snapshot = Array<{ id: string; name: string; for: string | null; not_for: string | null; topic_groups: string[] }>;

function setSnapshot(db: DB): Snapshot {
  const label = db.prepare("SELECT label FROM topic_groups WHERE subject_id = ? ORDER BY label");
  return setRows(db).map((r) => ({
    id: r.id, name: r.name, for: r.for_note, not_for: r.not_for_note,
    topic_groups: (label.all(r.id) as Array<{ label: string }>).map((g) => g.label),
  }));
}

// A stored group's gather key is the key of its first word, the one the list rules use.
function storedGroups(db: DB, topics: TopicIndex): Array<{ id: string; subject_id: string; key: string | null }> {
  const first = db.prepare("SELECT variant FROM topic_group_variants WHERE group_id = ? ORDER BY variant LIMIT 1");
  return (db
    .prepare("SELECT g.id, g.subject_id FROM topic_groups g JOIN subjects s ON s.id = g.subject_id WHERE s.state = 'set' ORDER BY g.id")
    .all() as Array<{ id: string; subject_id: string }>).map((g) => {
    const w = first.get(g.id) as { variant: string } | undefined;
    return { ...g, key: w ? topics.byWord.get(w.variant) ?? null : null };
  });
}

function holders(staged: StagedSubject[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const s of staged) for (const k of s.groups) out.set(k, s.id);
  return out;
}

const iso = (ms: number) => new Date(ms).toISOString();

// The agent's proposal can't drop a subject, change a name or note, or move a topic
// group whose fact a live user change set (FEATURE-006, AC-007).
function guardProblems(db: DB, staged: StagedSubject[], dropped: string[], topics: TopicIndex): Problem[] {
  const facts = userFacts(db);
  const problems: Problem[] = [];
  const hit = (key: string, what: string) => {
    const f = facts.get(key);
    if (!f) return false;
    problems.push({
      rule: "protected_user_change",
      message: `The new list ${what}, but the user set ${factLabel(db, key)} in change #${f.change_id} (${f.action}) on ${iso(f.changed_at)}; only a change the user asks for can alter it.`,
    });
    return true;
  };
  const rows = new Map(setRows(db).map((r) => [r.id, r]));
  for (const d of dropped) {
    const what = `drops "${rows.get(d)?.name ?? d}" (${d})`;
    for (const k of ["state", "name", "for", "not_for"]) if (hit(`${k}:${d}`, what)) break;
  }
  for (const s of staged) {
    const r = rows.get(s.id);
    if (!s.kept || !r) continue;
    if (s.name !== r.name) hit(`name:${s.id}`, `names ${s.id} "${s.name}"`);
    if (s.for !== (r.for_note ?? "")) hit(`for:${s.id}`, `changes the "for" note of ${s.id}`);
    if (s.not_for !== (r.not_for_note ?? "")) hit(`not_for:${s.id}`, `changes the "not for" note of ${s.id}`);
  }
  const holder = holders(staged);
  for (const g of storedGroups(db, topics)) {
    const to = g.key === null ? null : holder.get(g.key) ?? null;
    if (to !== g.subject_id) hit(`owner:${g.id}`, to ? `gives the topic group ${g.id} to ${to}` : `leaves the topic group ${g.id} under no subject`);
  }
  return problems;
}

export interface ReproposalStore {
  stored: true; subjects: number; kept: number; new: number; dropped: number; retired: number; fix_round: boolean; warnings: string[]; reproposal: true;
}

function insertProposed(db: DB, s: ProposedSubject, now: number): string {
  const id = `sub_${randomUUID().slice(0, 12)}`;
  db.prepare(
    `INSERT INTO subjects (id, name, for_note, not_for_note, state, origin, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'proposed', 'proposal', ?, ?)`
  ).run(id, s.name, s.for, s.not_for, now, now);
  return id;
}

function logChange(db: DB, now: number, action: string, old: unknown, nu: unknown): number {
  return Number(
    db
      .prepare(
        `INSERT INTO subject_changes (changed_at, action, subject_id, old_json, new_json, asked_by, batch_id)
         VALUES (?, ?, NULL, ?, ?, 'agent', NULL)`
      )
      .run(now, action, JSON.stringify(old), JSON.stringify(nu)).lastInsertRowid
  );
}

function run<T>(db: DB, fn: () => T): { ok: true; value: T } | { ok: false; problems: Problem[] } {
  try {
    let value: T | undefined;
    db.transaction(() => {
      value = fn();
    })();
    return { ok: true, value: value as T };
  } catch (e) {
    if (e instanceof Refused) return { ok: false, problems: e.problems };
    throw e;
  }
}

// ---- storing the proposal -------------------------------------------------------

// The one new proposal the flag asked for. Names match set subjects by `norm`, so a
// subject submitted again keeps its id and, at set, its tags and groups. The flag
// clears in the same transaction (FU-030): the request is answered.
export function storeReproposal(db: DB, checked: ProposedSubject[], topics: TopicIndex): { ok: true; value: ReproposalStore } | { ok: false; problems: Problem[] } {
  return run(db, () => {
    const now = Date.now();
    const set = setRows(db);
    const byNorm = new Map(set.map((r) => [norm(r.name), r]));
    const staged: StagedSubject[] = checked.map((s) => {
      const m = byNorm.get(norm(s.name));
      return m
        ? { id: m.id, name: s.name, for: s.for, not_for: s.not_for, groups: s.groups, kept: true }
        : { id: insertProposed(db, s, now), name: s.name, for: s.for, not_for: s.not_for, groups: s.groups, kept: false };
    });
    const ids = new Set(staged.map((s) => s.id));
    const dropped = set.filter((r) => !ids.has(r.id)).map((r) => r.id);
    const problems = guardProblems(db, staged, dropped, topics);
    if (problems.length) throw new Refused(problems);
    const kept = staged.filter((s) => s.kept).length;
    logChange(db, now, "reproposal", setSnapshot(db), { subjects: staged, kept, new: staged.length - kept, dropped });
    clearReproposalFlag(db, now);
    syncSubjectFts(db);
    return { stored: true, subjects: staged.length, kept, new: staged.length - kept, dropped: dropped.length, retired: 0, fix_round: false, warnings: [], reproposal: true } as ReproposalStore;
  });
}

// The re-proposal trial's one fix round. Names match the staged list first, then the
// set list (a set subject the first proposal dropped keeps its id if it comes back).
// A staged new subject left out is retired, not deleted: the trial runs name it.
export function storeReproposalFixRound(
  db: DB,
  rp: OpenReproposal,
  checked: ProposedSubject[],
  topics: TopicIndex
): { ok: true; value: ReproposalStore } | { ok: false; problems: Problem[] } {
  return run(db, () => {
    const now = Date.now();
    const prev = new Map(rp.staged.map((s) => [norm(s.name), s]));
    const set = new Map(setRows(db).map((r) => [norm(r.name), r]));
    const staged: StagedSubject[] = checked.map((s) => {
      const p = prev.get(norm(s.name));
      const r = set.get(norm(s.name));
      const base = { name: s.name, for: s.for, not_for: s.not_for, groups: s.groups };
      if (p) return { ...base, id: p.id, kept: p.kept };
      if (r) return { ...base, id: r.id, kept: true };
      return { ...base, id: insertProposed(db, s, now), kept: false };
    });
    const ids = new Set(staged.map((s) => s.id));
    const retiredIds: string[] = [];
    for (const p of rp.staged) {
      if (ids.has(p.id) || p.kept) continue;
      db.prepare("UPDATE subjects SET state = 'retired', updated_at = ? WHERE id = ? AND state = 'proposed'").run(now, p.id);
      retiredIds.push(p.id);
    }
    const dropped = setRows(db).filter((r) => !ids.has(r.id)).map((r) => r.id);
    const problems = guardProblems(db, staged, dropped, topics);
    if (problems.length) throw new Refused(problems);
    const kept = staged.filter((s) => s.kept).length;
    logChange(db, now, "fix_round", rp.staged, {
      trial: rp.trial!.id, reproposal: true, subjects: staged, kept, new: staged.length - kept, retired_ids: retiredIds,
    });
    clearReproposalFlag(db, now);
    syncSubjectFts(db);
    return {
      stored: true, subjects: staged.length, kept, new: staged.length - kept, dropped: dropped.length, retired: retiredIds.length,
      fix_round: true, warnings: [], reproposal: true,
    } as ReproposalStore;
  });
}

// ---- the replacement ------------------------------------------------------------

export interface Replaced {
  kept: string[]; new: string[]; dropped: string[]; old: Snapshot; tags_returned: unknown[];
  groups: { kept: string[]; moved: Array<{ id: string; from: string; to: string }>; deleted: unknown[]; inserted: Array<{ id: string; key: string; subject_id: string }> };
  kept_user_changes: string[];
}

// Thrown by `replaceList` so better-sqlite3 rolls the whole set back (a trial run's tags
// included); the trial commands catch it and refuse by name (FU-043).
export class ReplacementRefused extends Error {
  constructor(readonly problems: Problem[]) {
    super("replacement refused");
  }
}

// Inside `setList`'s transaction. A user change logged after the `reproposal` row wins:
// its subject is not dropped, its name or note is not overwritten, and its group does
// not move. Any list-rule problem left at the end throws, so the whole set rolls back.
export function replaceList(db: DB, rp: OpenReproposal, now: number): Replaced {
  const topics = buildTopicIndex(db);
  const old = setSnapshot(db);
  const newer = new Map<string, UserFact>([...userFacts(db)].filter(([, f]) => f.change_id > rp.change_id));
  const keptUser = new Set<string>();
  const userWins = (key: string) => {
    if (!newer.has(key)) return false;
    keptUser.add(key);
    return true;
  };
  const staged = rp.staged;
  const ids = new Set(staged.map((s) => s.id));
  const rows = new Map((db.prepare("SELECT id, name, for_note, not_for_note, state FROM subjects").all() as SetRow[]).map((r) => [r.id, r]));
  const dropped = setRows(db)
    .filter((r) => !ids.has(r.id))
    .map((r) => r.id)
    .filter((id) => !["state", "name", "for", "not_for"].some((k) => userWins(`${k}:${id}`)));

  // Topic groups, by gather key: same holder keeps the row, another staged holder takes
  // it over, no holder deletes it; a staged key with no stored row is inserted. Only a
  // staged subject that will be set holds a key: a kept one the user retired or merged
  // while the list waited gets no group (FU-054).
  const staying = staged.filter((s) => !s.kept || rows.get(s.id)?.state === "set");
  const holder = holders(staying);
  const stays = new Set(staying.map((s) => s.id));
  // Keys the staged list gave to such an excluded subject. Reviewer run 01 finding 1:
  // without them a group moved to a subject the user then retired was deleted, and its
  // current holder, still on the list, lost the group's topic saves.
  const excludedKeys = holders(staged.filter((s) => s.kept && rows.get(s.id)?.state !== "set"));
  // A set subject the staged list left out but a user change kept: the user's change
  // kept the subject, so its groups stay with it, wherever the staged list put the key.
  const userKept = new Set(setRows(db).filter((r) => !ids.has(r.id) && !dropped.includes(r.id)).map((r) => r.id));
  const groups: Replaced["groups"] = { kept: [], moved: [], deleted: [], inserted: [] };
  const handled = new Set<string>();
  const words = db.prepare("SELECT variant FROM topic_group_variants WHERE group_id = ? ORDER BY variant");
  for (const g of storedGroups(db, topics)) {
    if (g.key !== null) handled.add(g.key);
    const to = g.key === null ? null : holder.get(g.key) ?? null;
    const heldOn = to === null && g.key !== null && excludedKeys.has(g.key) && stays.has(g.subject_id);
    if (to === g.subject_id || userKept.has(g.subject_id) || heldOn || userWins(`owner:${g.id}`)) {
      groups.kept.push(g.id);
    } else if (to !== null) {
      db.prepare("UPDATE topic_groups SET subject_id = ?, updated_at = ? WHERE id = ?").run(to, now, g.id);
      groups.moved.push({ id: g.id, from: g.subject_id, to });
    } else {
      const row = db.prepare("SELECT * FROM topic_groups WHERE id = ?").get(g.id);
      groups.deleted.push({ ...(row as object), variants: (words.all(g.id) as Array<{ variant: string }>).map((w) => w.variant) });
      db.prepare("DELETE FROM topic_group_variants WHERE group_id = ?").run(g.id);
      db.prepare("DELETE FROM topic_groups WHERE id = ?").run(g.id);
    }
  }
  const insGroup = db.prepare("INSERT INTO topic_groups (id, label, subject_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)");
  const insWord = db.prepare("INSERT INTO topic_group_variants (variant, group_id) VALUES (?, ?)");
  for (const [key, sid] of holder) {
    if (handled.has(key)) continue;
    const g = topics.groups.get(key);
    if (!g) continue;
    const gid = `tg_${randomUUID().slice(0, 12)}`;
    insGroup.run(gid, g.label, sid, now, now);
    for (const w of g.words) insWord.run(w, gid);
    groups.inserted.push({ id: gid, key, subject_id: sid });
  }

  // Dropped subjects: their live batch tags go (logged in full here, so nothing is lost),
  // which returns those saves to the tagging queue; trial tags stay as trial evidence.
  const tagsReturned: unknown[] = [];
  for (const d of dropped) {
    const tags = db.prepare("SELECT * FROM subject_tags WHERE subject_id = ? AND batch_id IS NOT NULL AND outcome IN ('subject', 'unsure') ORDER BY id").all(d);
    tagsReturned.push(...tags);
    db.prepare("DELETE FROM subject_tags WHERE subject_id = ? AND batch_id IS NOT NULL AND outcome IN ('subject', 'unsure')").run(d);
    db.prepare("UPDATE subjects SET state = 'retired', updated_at = ? WHERE id = ?").run(now, d);
  }

  // Kept subjects take the staged name and notes, unless the user changed them since.
  const kept: string[] = [];
  const fresh: string[] = [];
  for (const s of staged) {
    const r = rows.get(s.id);
    if (!r) continue;
    if (!s.kept) {
      db.prepare("UPDATE subjects SET state = 'set', updated_at = ? WHERE id = ? AND state = 'proposed'").run(now, s.id);
      fresh.push(s.id);
      continue;
    }
    kept.push(s.id);
    if (r.state !== "set") {
      // The user retired or merged it while the proposal waited.
      userWins(`state:${s.id}`);
      continue;
    }
    const name = userWins(`name:${s.id}`) ? r.name : s.name;
    const forNote = userWins(`for:${s.id}`) ? r.for_note : s.for;
    const notFor = userWins(`not_for:${s.id}`) ? r.not_for_note : s.not_for;
    if (name !== r.name || forNote !== r.for_note || notFor !== r.not_for_note) {
      db.prepare("UPDATE subjects SET name = ?, for_note = ?, not_for_note = ?, updated_at = ? WHERE id = ?").run(name, forNote, notFor, now, s.id);
    }
  }

  const problems = listProblems(db, topics);
  if (problems.length) {
    throw new ReplacementRefused(
      problems.map((p) => ({
        rule: "replacement_breaks_rules",
        message:
          `Replacing the list would break the list rule ${p.rule}: ${p.message} Nothing was set, and the set list stays in use. ` +
          "A change made while the new list waited is the likely cause; `pre-kompl subjects log` shows it.",
      }))
    );
  }
  return {
    kept, new: fresh, dropped, old, tags_returned: tagsReturned, groups, kept_user_changes: [...keptUser],
  };
}
