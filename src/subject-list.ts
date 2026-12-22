// The proposed subject list: the agent submits it as a file, code checks the list
// rules, and a passing list is stored as proposed until the trial (PRD Amendment 2
// Change 1 step 3; docs/decisions/subject-design.md). Code checks order and rules
// only; whether the subjects are good is the MVP test's to measure. No network, no
// LLM, no embedding (NFR-1).
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import type { DB } from "./db.js";
import { openDb, syncSubjectFts } from "./db.js";
import { loadConfig } from "./config.js";
import { compact, gatherSubjectEvidence, singularKey } from "./subject-gather.js";
import { findBuildSample, readInput, summaryCounts } from "./subject-sample.js";
import { findTrialSample, trialState } from "./subject-trial.js";
import { clearReproposalFlag, reproposalFlag } from "./subject-digest.js";
import { openReproposal, storeReproposal, storeReproposalFixRound } from "./subject-reproposal.js";

// Method v3 step 2 aims at about 20 to 60 subjects. "About" in the AC makes this a
// warning, not a rule: a list outside the band is stored and the agent is told.
export const LIST_SIZE_MIN = 20;
export const LIST_SIZE_MAX = 60;

// Rule ids are stable strings: the agent and the skill (FEATURE-014) read them.
export interface ListProblem { rule: string; message: string }
export interface ProposedSubject { name: string; for: string; not_for: string; groups: string[] }
export interface TopicIndex {
  byWord: Map<string, string>;
  groups: Map<string, { label: string; words: string[] }>;
  vocabulary: Set<string>;
}

// "The same name": equal after NFKC, lower-casing and collapsing whitespace. Also
// the match that keeps a subject's identifier across proposals.
export function norm(s: string): string {
  return s.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

// Threshold 1 puts every topic word in a group, so a word below the gather's
// threshold can still be held by a subject (D-004).
export function buildTopicIndex(db: DB): TopicIndex {
  const byWord = new Map<string, string>();
  const groups = new Map<string, { label: string; words: string[] }>();
  for (const g of gatherSubjectEvidence(db, 1).topic_groups) {
    groups.set(g.key, { label: g.label, words: g.variants.map((v) => v.word) });
    for (const v of g.variants) byWord.set(v.word, g.key);
  }
  const vocabulary = new Set([...byWord.keys()].map(compact).filter((c) => c.length > 0));
  return { byWord, groups, vocabulary };
}

// Exact stored word first, then the gather's own spelling rules, so `LLM`, `llm`
// and the key `llm` all find the group `llm`.
function resolveVariant(v: string, t: TopicIndex): string | undefined {
  const exact = t.byWord.get(v);
  if (exact !== undefined) return exact;
  const c = compact(v);
  if (c.length === 0) return undefined;
  const key = singularKey(c, t.vocabulary);
  return t.groups.has(key) ? key : undefined;
}

interface Entry {
  pos: string;
  label: string;
  name: string | null;
  forNote: string | null;
  notFor: string | null;
  variants: string[];
  held: Map<string, Set<string>>; // group key -> the normalised words that hold it
}

const quoted = (s: string) => `"${s}"`;
const listOf = (xs: string[]) => xs.join(", ");

// Pure, with no database access, so note edits (FEATURE-006) and new subjects
// (FEATURE-013) can run the same rules. Every problem is collected, and one mistake
// gives one message.
export function checkListRules(input: unknown, topics: TopicIndex): { subjects: ProposedSubject[]; problems: ListProblem[] } {
  const problems: ListProblem[] = [];
  const add = (rule: string, message: string) => problems.push({ rule, message });
  const raw = input && typeof input === "object" && !Array.isArray(input) ? (input as Record<string, unknown>).subjects : undefined;
  if (!Array.isArray(raw)) {
    add("bad_shape", 'The proposal must be JSON of the shape { "subjects": [ { "name", "for", "not_for", "variants": [..] } ] }.');
    return { subjects: [], problems };
  }
  if (raw.length === 0) {
    add("no_subjects", "The list holds no subjects.");
    return { subjects: [], problems };
  }

  const text = (v: unknown) => (typeof v === "string" && v.trim() !== "" ? v.trim() : null);
  const entries: Entry[] = [];
  raw.forEach((item, i) => {
    const pos = `subject ${i + 1}`;
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      add("bad_shape", `${pos} is not an object.`);
      return;
    }
    const r = item as Record<string, unknown>;
    const name = text(r.name);
    const label = name ? `${quoted(name)} (${pos})` : pos;
    if (!name) add("missing_name", `${pos} has no name.`);
    const forNote = text(r.for);
    if (!forNote) add("missing_for_note", `${label} has no "for" note.`);
    const notFor = text(r.not_for);
    if (!notFor) add("missing_not_for_note", `${label} has no "not for" note.`);
    const variants: string[] = [];
    if (r.variants !== undefined) {
      if (!Array.isArray(r.variants) || r.variants.some((v) => typeof v !== "string" || v.trim() === "")) {
        add("bad_shape", `${label}: "variants" must be an array of non-empty strings.`);
      } else {
        // A word listed twice within one subject counts once.
        const seen = new Set<string>();
        for (const v of r.variants as string[]) {
          const w = v.trim();
          if (!seen.has(norm(w))) {
            seen.add(norm(w));
            variants.push(w);
          }
        }
      }
    }
    entries.push({ pos, label, name, forNote, notFor, variants, held: new Map() });
  });

  const byName = new Map<string, Entry[]>();
  for (const e of entries) {
    if (!e.name) continue;
    const list = byName.get(norm(e.name));
    if (list) list.push(e);
    else byName.set(norm(e.name), [e]);
  }
  for (const [, list] of byName) {
    if (list.length > 1) {
      add("duplicate_name", `The name ${quoted(list[0].name!)} appears ${list.length} times: ${listOf(list.map((e) => e.label))}.`);
    }
  }

  // A word may be one subject's name or variant, but never also another's variant.
  const words = new Map<string, { asVariant: Entry[]; asName: Entry[]; shown: string }>();
  const slot = (w: string) => {
    let s = words.get(norm(w));
    if (!s) words.set(norm(w), (s = { asVariant: [], asName: [], shown: w }));
    return s;
  };
  for (const e of entries) {
    if (e.name) slot(e.name).asName.push(e);
    for (const v of e.variants) slot(v).asVariant.push(e);
  }
  for (const [, s] of words) {
    if (s.asVariant.length === 0) continue;
    const owners = new Set([...s.asVariant, ...s.asName]);
    if (owners.size < 2) continue;
    const parts = [`a variant of ${listOf(s.asVariant.map((e) => e.label))}`];
    const namers = s.asName.filter((e) => !s.asVariant.includes(e));
    if (namers.length) parts.push(`the name of ${listOf(namers.map((e) => e.label))}`);
    add("duplicate_variant", `${quoted(s.shown)} appears in more than one subject: ${parts.join(", and ")}.`);
  }

  for (const e of entries) {
    for (const v of e.variants) {
      const key = resolveVariant(v, topics);
      if (key === undefined) {
        add("unknown_topic_word", `${quoted(v)} in ${e.label} is not a GitHub topic word or group key in this catalog.`);
        continue;
      }
      let ws = e.held.get(key);
      if (!ws) e.held.set(key, (ws = new Set()));
      ws.add(norm(v));
    }
  }

  // Two subjects holding one group through the same word is already a
  // duplicate_variant; the group is reported only when different words overlap.
  for (const [key, group] of topics.groups) {
    const holders = entries.filter((e) => e.held.has(key));
    if (holders.length < 2) continue;
    const differ = holders.some((a) =>
      holders.some((b) => a !== b && [...a.held.get(key)!].some((wa) => [...b.held.get(key)!].some((wb) => wa !== wb)))
    );
    if (!differ) continue;
    const through = holders.map((e) => `${e.label} through ${listOf(e.variants.filter((v) => e.held.get(key)!.has(norm(v))))}`);
    add(
      "group_in_two_subjects",
      `The topic group ${quoted(group.label)} (${listOf(group.words)}) is held by more than one subject: ${through.join("; ")}.`
    );
  }

  const subjects: ProposedSubject[] = [];
  for (const e of entries) {
    if (e.name && e.forNote && e.notFor) {
      subjects.push({ name: e.name, for: e.forNote, not_for: e.notFor, groups: [...e.held.keys()] });
    }
  }
  return { subjects, problems };
}

interface StoreResult {
  stored: true; subjects: number; kept: number; new: number; dropped: number; retired: number; fix_round: boolean; warnings: string[];
}

type ListSnapshot = Array<{ id: string; name: string; for: string | null; not_for: string | null; topic_groups: string[] }>;

function proposedSnapshot(db: DB): ListSnapshot {
  const rows = db
    .prepare("SELECT id, name, for_note, not_for_note FROM subjects WHERE state = 'proposed' ORDER BY id")
    .all() as Array<{ id: string; name: string; for_note: string | null; not_for_note: string | null }>;
  const label = db.prepare("SELECT label FROM topic_groups WHERE subject_id = ? ORDER BY label");
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    for: r.for_note,
    not_for: r.not_for_note,
    topic_groups: (label.all(r.id) as Array<{ label: string }>).map((g) => g.label),
  }));
}

// One transaction, children before parents because foreign keys are on. Outside the
// trial's fix round nothing can reference a proposed subject, so dropped ones are
// deleted, and no subject_changes row is written: a proposal is not a correction.
// In the fix round (FU-014 (1), FEATURE-007) the recorded run orders and the trial
// tags name the old subjects, so the ones left out are retired, never deleted, and
// the round is logged once as `fix_round`, which also uses it up.
function storeProposal(db: DB, subjects: ProposedSubject[], topics: TopicIndex, fixRound?: { trialSampleId: string }): StoreResult {
  const now = Date.now();
  let kept = 0;
  let dropped = 0;
  let retired = 0;
  db.transaction(() => {
    const current = db.prepare("SELECT id, name FROM subjects WHERE state = 'proposed'").all() as Array<{ id: string; name: string }>;
    const before = fixRound ? proposedSnapshot(db) : [];
    const byNorm = new Map<string, string>();
    for (const c of current) if (!byNorm.has(norm(c.name))) byNorm.set(norm(c.name), c.id);

    db.prepare(
      `DELETE FROM topic_group_variants WHERE group_id IN
         (SELECT tg.id FROM topic_groups tg JOIN subjects s ON s.id = tg.subject_id WHERE s.state = 'proposed')`
    ).run();
    db.prepare("DELETE FROM topic_groups WHERE subject_id IN (SELECT id FROM subjects WHERE state = 'proposed')").run();

    const ids: string[] = [];
    const keptIds = new Set<string>();
    for (const s of subjects) {
      const id = byNorm.get(norm(s.name));
      if (id !== undefined) {
        // The name is stored as submitted, so a change of case shows; id, origin,
        // state and created_at stay.
        db.prepare("UPDATE subjects SET name = ?, for_note = ?, not_for_note = ?, updated_at = ? WHERE id = ?")
          .run(s.name, s.for, s.not_for, now, id);
        keptIds.add(id);
        ids.push(id);
      } else {
        const fresh = `sub_${randomUUID().slice(0, 12)}`;
        db.prepare(
          `INSERT INTO subjects (id, name, for_note, not_for_note, state, origin, created_at, updated_at)
           VALUES (?, ?, ?, ?, 'proposed', 'proposal', ?, ?)`
        ).run(fresh, s.name, s.for, s.not_for, now, now);
        ids.push(fresh);
      }
    }
    kept = keptIds.size;

    const retiredIds: string[] = [];
    for (const c of current) {
      if (keptIds.has(c.id)) continue;
      if (fixRound) {
        db.prepare("UPDATE subjects SET state = 'retired', updated_at = ? WHERE id = ?").run(now, c.id);
        retiredIds.push(c.id);
        retired++;
      } else {
        db.prepare("DELETE FROM subjects WHERE id = ?").run(c.id);
      }
      dropped++;
    }

    // Holding one word of a spelling group holds the whole group: it is one unit.
    const insGroup = db.prepare("INSERT INTO topic_groups (id, label, subject_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)");
    const insWord = db.prepare("INSERT INTO topic_group_variants (variant, group_id) VALUES (?, ?)");
    subjects.forEach((s, i) => {
      for (const key of s.groups) {
        const g = topics.groups.get(key)!;
        const gid = `tg_${randomUUID().slice(0, 12)}`;
        insGroup.run(gid, g.label, ids[i], now, now);
        for (const w of g.words) insWord.run(w, gid);
      }
    });

    if (fixRound) {
      db.prepare(
        `INSERT INTO subject_changes (changed_at, action, subject_id, old_json, new_json, asked_by)
         VALUES (?, 'fix_round', NULL, ?, ?, 'agent')`
      ).run(
        now,
        JSON.stringify(before),
        JSON.stringify({ trial: fixRound.trialSampleId, subjects: proposedSnapshot(db), kept: keptIds.size, new: subjects.length - keptIds.size, retired_ids: retiredIds })
      );
    }

    // FEATURE-012: any stored proposal answers the re-proposal flag's one request
    // (FR-29), so the clear rides on this transaction.
    clearReproposalFlag(db, now);
    // A no-op today (search indexes set subjects only, and a set list refuses a
    // proposal); here so FEATURE-013's re-proposal can't leave the index behind.
    syncSubjectFts(db);
  })();

  const n = subjects.length;
  const warnings: string[] = [];
  if (n < LIST_SIZE_MIN || n > LIST_SIZE_MAX) {
    warnings.push(`Warning: ${n} subjects; the method aims at about ${LIST_SIZE_MIN} to ${LIST_SIZE_MAX}. The list is stored.`);
  }
  return { stored: true, subjects: n, kept, new: n - kept, dropped, retired, fix_round: fixRound !== undefined, warnings };
}

function parseAndCheck(db: DB, text: string): { subjects: ProposedSubject[]; topics: TopicIndex; problems: ListProblem[] } {
  const topics = buildTopicIndex(db);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return { subjects: [], topics, problems: [{ rule: "bad_shape", message: `The file is not valid JSON: ${(e as Error).message}` }] };
  }
  const checked = checkListRules(parsed, topics);
  return { subjects: checked.subjects, topics, problems: checked.problems };
}

function withSizeWarning<T extends { subjects: number; warnings: string[] }>(r: T): T {
  const n = r.subjects;
  if (n < LIST_SIZE_MIN || n > LIST_SIZE_MAX) {
    r.warnings.push(`Warning: ${n} subjects; the method aims at about ${LIST_SIZE_MIN} to ${LIST_SIZE_MAX}. The list is stored.`);
  }
  return r;
}

// `pre-kompl subjects propose <file|-> [--json]`
export function cmdSubjectsPropose(file: string, opts: { json?: boolean } = {}): void {
  const text = readInput(file);
  const db = openDb(loadConfig().dbPath);
  let problems: ListProblem[] = [];
  let result: StoreResult | null = null;
  try {
    // The gates run in a fixed order: sample, summaries, set list, the trial, then
    // the rules. Once a trial is complete and crossed a threshold, a passing proposal
    // is its one fix round.
    const sample = findBuildSample(db);
    const trial = findTrialSample(db);
    const setCount = (db.prepare("SELECT COUNT(*) AS n FROM subjects WHERE state = 'set'").get() as { n: number }).n;
    if (!sample) {
      problems = [{ rule: "no_build_sample", message: "There is no build sample yet; draw it with `pre-kompl subjects sample` first." }];
    } else if (summaryCounts(db, sample.id).missing.length > 0) {
      const c = summaryCounts(db, sample.id);
      problems = [{
        rule: "summaries_missing",
        message: `${c.missing.length} of ${c.size} build-sample saves have no summary yet; store them with \`pre-kompl subjects summaries\` before proposing a list.`,
      }];
    } else if (setCount > 0) {
      // FEATURE-013: on a set list, a proposal is the one new list the re-proposal flag
      // asked for, or that new list's one fix round. The set list stays in use until
      // the new one is set.
      const rp = openReproposal(db);
      const state = rp?.trial ? trialState(db, rp.trial) : null;
      if (rp && !rp.trial) {
        problems = [{
          rule: "reproposal_waiting",
          message: "A new proposed list is already waiting; draw its trial with `pre-kompl subjects trial`.",
        }];
      } else if (rp && state === "waiting_for_runs") {
        problems = [{
          rule: "trial_in_progress",
          message: "The new list's trial has started; the list can change only in its one fix round, after both runs (or a single run).",
        }];
      } else if (rp && state === "fix_round_used") {
        problems = [{ rule: "fix_round_used", message: "The new list's one fix round was used; set it with `pre-kompl subjects set`." }];
      } else if (!rp && !reproposalFlag(db).set) {
        problems = [{
          rule: "list_is_set",
          message:
            "The trial has set the list; change it through corrections. A new list is proposed only when `pre-kompl subjects counts` has requested one.",
        }];
      } else {
        const checked = parseAndCheck(db, text);
        if (checked.problems.length) problems = checked.problems;
        else {
          const res = rp
            ? storeReproposalFixRound(db, rp, checked.subjects, checked.topics)
            : storeReproposal(db, checked.subjects, checked.topics);
          if (res.ok) result = withSizeWarning(res.value);
          else problems = res.problems;
        }
      }
    } else if (trial && trialState(db, trial) === "waiting_for_runs") {
      problems = [{
        rule: "trial_in_progress",
        message: "The trial has started; the list can change only in its one fix round, after both runs (or a single run).",
      }];
    } else if (trial && trialState(db, trial) === "fix_round_used") {
      problems = [{ rule: "fix_round_used", message: "The trial's one fix round was used; set the list with `pre-kompl subjects set`." }];
    } else {
      const checked = parseAndCheck(db, text);
      problems = checked.problems;
      if (problems.length === 0) {
        // Only fix_round_allowed reaches here with a trial (the gates above).
        result = storeProposal(db, checked.subjects, checked.topics, trial ? { trialSampleId: trial.id } : undefined);
      }
    }
  } finally {
    db.close();
  }

  if (result === null) {
    if (opts.json) console.log(JSON.stringify({ stored: false, problems }, null, 2));
    else {
      console.error(`Refused; the list was not stored (${problems.length} problem${problems.length === 1 ? "" : "s"}):`);
      for (const p of problems) console.error(`  ${p.rule}: ${p.message}`);
    }
    process.exit(1);
  }
  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  // The retired clause shows only when there is one, so the line outside a trial
  // reads as it did before FEATURE-007.
  const retired = result.retired > 0 ? ` (${result.retired} retired because the trial names them)` : "";
  const reproposal = (result as StoreResult & { reproposal?: boolean }).reproposal === true;
  const dropped = reproposal ? `${result.dropped} set subjects to drop when it is set` : `${result.dropped} dropped`;
  console.log(
    `Stored ${result.subjects} proposed subjects: ${result.kept} kept their identifiers, ${result.new} new, ${dropped}${retired}.`
  );
  for (const w of result.warnings) console.log(w);
  if (result.fix_round) console.log("This was the trial's one fix round; set the list with `pre-kompl subjects set`.");
  if (reproposal) {
    console.log(
      "The set list stays in use until the new list is set" +
        (result.fix_round ? "." : "; draw the new list's trial with `pre-kompl subjects trial`.")
    );
  }
}

// `pre-kompl subjects list [--json] [--out <file>]`: reads the catalog only. `--out`
// writes the same view (AC-004, FEATURE-010) to a new file, so an export never
// overwrites one the user keeps.
export function cmdSubjectsList(opts: { json?: boolean; out?: string } = {}): void {
  const db = openDb(loadConfig().dbPath);
  let rows: Array<{ id: string; name: string; for_note: string | null; not_for_note: string | null; state: string; origin: string; created_at: number; updated_at: number }>;
  let words: Array<{ subject_id: string; label: string; group_id: string; variant: string | null }>;
  try {
    rows = db.prepare("SELECT id, name, for_note, not_for_note, state, origin, created_at, updated_at FROM subjects").all() as typeof rows;
    words = db
      .prepare(
        `SELECT tg.subject_id, tg.label, tg.id AS group_id, v.variant
         FROM topic_groups tg LEFT JOIN topic_group_variants v ON v.group_id = tg.id
         WHERE tg.subject_id IS NOT NULL ORDER BY tg.label, v.variant`
      )
      .all() as typeof words;
  } finally {
    db.close();
  }

  const groupsOf = new Map<string, Map<string, { label: string; variants: string[] }>>();
  for (const w of words) {
    let gs = groupsOf.get(w.subject_id);
    if (!gs) groupsOf.set(w.subject_id, (gs = new Map()));
    let g = gs.get(w.group_id);
    if (!g) gs.set(w.group_id, (g = { label: w.label, variants: [] }));
    if (w.variant !== null) g.variants.push(w.variant);
  }
  const subjects = rows
    .map((r) => ({
      id: r.id,
      name: r.name,
      state: r.state,
      origin: r.origin,
      for: r.for_note,
      not_for: r.not_for_note,
      topic_groups: [...(groupsOf.get(r.id)?.values() ?? [])],
      created_at: new Date(r.created_at).toISOString(),
      updated_at: new Date(r.updated_at).toISOString(),
    }))
    .sort((a, b) => (norm(a.name) < norm(b.name) ? -1 : norm(a.name) > norm(b.name) ? 1 : 0));

  const lines: string[] = [];
  if (opts.json) lines.push(JSON.stringify({ subjects }, null, 2));
  else if (subjects.length === 0) lines.push("No subjects yet.");
  else {
    const states = new Map<string, number>();
    for (const s of subjects) states.set(s.state, (states.get(s.state) ?? 0) + 1);
    lines.push(`${subjects.length} subjects (${[...states].map(([k, n]) => `${n} ${k}`).join(", ")})`);
    for (const s of subjects) {
      lines.push(`\n${s.id}  ${s.name}  [${s.state}, origin: ${s.origin}]`);
      lines.push(`  For: ${s.for ?? ""}`);
      lines.push(`  Not for: ${s.not_for ?? ""}`);
      const tg = s.topic_groups.map((g) => `${g.label} (${listOf(g.variants)})`).join("; ");
      lines.push(`  Topic groups: ${tg || "none"}`);
    }
  }
  if (opts.out === undefined) {
    for (const l of lines) console.log(l);
    return;
  }
  try {
    // "wx": create only, so an existing file is never overwritten.
    writeFileSync(opts.out, lines.join("\n") + "\n", { flag: "wx" });
  } catch (e) {
    const problems: ListProblem[] = (e as NodeJS.ErrnoException).code === "EEXIST"
      ? [{ rule: "file_exists", message: `${opts.out} already exists; give a new file name, so no export is overwritten.` }]
      : [{ rule: "write_failed", message: `${opts.out} could not be written: ${(e as Error).message}` }];
    if (opts.json) console.log(JSON.stringify({ written: false, problems }, null, 2));
    else {
      console.error(`Refused; nothing was written (${problems.length} problem${problems.length === 1 ? "" : "s"}):`);
      for (const p of problems) console.error(`  ${p.rule}: ${p.message}`);
    }
    process.exit(1);
  }
  if (opts.json) console.log(JSON.stringify({ written: true, out: opts.out, subjects: subjects.length }, null, 2));
  else console.log(`Wrote ${subjects.length} subjects to ${opts.out}.`);
}
