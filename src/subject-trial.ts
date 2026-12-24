// The two-run trial (PRD Amendment 2 Change 1 steps 4 to 7, FR-25 to FR-28;
// docs/decisions/subject-design.md): before any bulk tagging, the agent tags a trial
// sample twice with the proposed list in two recorded orders. pre-KOMPL draws and
// records the trial, checks every tag (src/subject-checks.ts), works out the figures,
// allows at most one fix round and sets the list. No network, no LLM, no embedding
// (NFR-1): the agent's answers arrive as files.
//
// Tag intake writes subject_tags rows only. No save, item, title, folder path, topic
// word or FTS row is touched (AC-007).
import { randomUUID } from "node:crypto";
import type { DB } from "./db.js";
import { openDb, syncSubjectFts } from "./db.js";
import { loadConfig } from "./config.js";
import {
  drawSample,
  folderPaths,
  loadSampleSaves,
  mainFolder,
  payloadOf,
  readInput,
  shuffle,
  strings,
  type SampleSave,
} from "./subject-sample.js";
import { checkTag, DEFAULT_MIN_OWN_TEXT, loadSaveEvidence, QUOTE_MIN_CHARS, quoteChars, type CheckedTag } from "./subject-checks.js";
import { norm } from "./subject-list.js";
import { openReproposal, replaceList, ReplacementRefused, type Replaced } from "./subject-reproposal.js";
import { catalogSaves } from "./subject-size.js";

// FR-28 (amended, D-029): the trial is optional, and its figures are settings passed as
// flags by the agent on the user's behalf, like `sample --size`. There is no share
// check: on 30 saves one large subject is normal for a person with one big interest, and
// the list's shape is judged after the whole catalog is tagged (consolidation's split
// review). No-fit triggers the fix round above 40%, since a sample this small leaves
// many saves outside a short list.
export const DEFAULT_TRIAL_SIZE = 30;
export const DEFAULT_MIN_AGREEMENT = 80;
export const DEFAULT_MAX_NO_FIT = 40;

export type TrialState = "waiting_for_runs" | "fix_round_allowed" | "fix_round_used" | "list_set";

export interface Problem { rule: string; message: string }

interface RunRow { id: string; run_number: number; list_order_json: string; fresh_context: number | null }

export interface Thresholds { minAgreement: number; maxNoFit: number }

export interface TrialFigures {
  saves: number;
  runs: number;
  single_run: boolean;
  agreement: { agreeing: number; of: number; percent: number } | null;
  no_fit: { tags: number; of: number; percent: number };
  unsure: { tags: number; of: number; percent: number };
  largest: { subject_id: string; name: string; tags: number; of: number; percent: number } | null;
}

export interface Crossed { threshold: "agreement" | "no_fit"; percent: number; setting: number; text: string }

const pct = (n: number, of: number) => (of === 0 ? 0 : Math.round((n * 1000) / of) / 10);

// The newest one: FEATURE-013's re-proposal trial will add another `purpose = 'trial'`.
export function findTrialSample(db: DB): { id: string; created_at: number } | undefined {
  return db
    .prepare("SELECT id, created_at FROM samples WHERE purpose = 'trial' ORDER BY created_at DESC, id LIMIT 1")
    .get() as { id: string; created_at: number } | undefined;
}

// "No topic mapping covers a save": the save is not a GitHub save carrying a topic
// word that is a variant of a topic group held by a proposed or set subject. Words
// match exactly, as stored, because the gather and the proposal store payload words
// verbatim. Exported for FEATURE-008's "remaining saves".
export function coveredByTopicMapping(db: DB): Set<string> {
  const held = new Set(
    (db
      .prepare(
        `SELECT v.variant FROM topic_group_variants v
         JOIN topic_groups g ON g.id = v.group_id
         JOIN subjects s ON s.id = g.subject_id AND s.state IN ('proposed', 'set')`
      )
      .all() as Array<{ variant: string }>).map((r) => r.variant)
  );
  const out = new Set<string>();
  if (held.size === 0) return out;
  const rows = db
    .prepare("SELECT id, source_payload_json FROM instances WHERE source = 'github'")
    .all() as Array<{ id: string; source_payload_json: string | null }>;
  for (const r of rows) {
    if (strings(payloadOf(r.source_payload_json).topics).some((t) => held.has(t))) out.add(r.id);
  }
  return out;
}

// Every build sample, not only the newest: after `sample --redraw` the older samples'
// saves were read for the list too, so a trial on them is not a fresh test (week-03
// review note).
function buildSaveIds(db: DB): Set<string> {
  return new Set(
    (db
      .prepare("SELECT DISTINCT ss.instance_id FROM sample_saves ss JOIN samples s ON s.id = ss.sample_id WHERE s.purpose = 'build'")
      .all() as Array<{ instance_id: string }>)
      .map((r) => r.instance_id)
  );
}

// Every instance whatever its ingest status (as in the build sample), minus the
// covered saves and the build sample.
function trialCandidates(db: DB): { eligible: Array<{ id: string; source: string }>; reusable: Array<{ id: string; source: string }> } {
  const covered = coveredByTopicMapping(db);
  const build = buildSaveIds(db);
  const all = (db.prepare("SELECT id, source FROM instances ORDER BY id").all() as Array<{ id: string; source: string }>)
    .filter((r) => !covered.has(r.id));
  return { eligible: all.filter((r) => !build.has(r.id)), reusable: all.filter((r) => build.has(r.id)) };
}

function runsOf(db: DB, sampleId: string): RunRow[] {
  return db
    .prepare("SELECT id, run_number, list_order_json, fresh_context FROM trial_runs WHERE sample_id = ? ORDER BY run_number")
    .all(sampleId) as RunRow[];
}

function tagsIn(db: DB, runId: string): number {
  return (db.prepare("SELECT COUNT(*) AS n FROM subject_tags WHERE trial_run_id = ?").get(runId) as { n: number }).n;
}

function isComplete(db: DB, runs: RunRow[]): boolean {
  const r1 = runs.find((r) => r.run_number === 1);
  const r2 = runs.find((r) => r.run_number === 2);
  if (!r1 || !r2) return false;
  return tagsIn(db, r1.id) > 0 && (tagsIn(db, r2.id) > 0 || r2.fresh_context === 0);
}

function fixRoundRow(db: DB, sampleId: string): { new_json: string } | undefined {
  return db
    .prepare("SELECT new_json FROM subject_changes WHERE action = 'fix_round' AND json_extract(new_json, '$.trial') = ? LIMIT 1")
    .get(sampleId) as { new_json: string } | undefined;
}

// A trial is `list_set` once a `list_set` row names it. Since FEATURE-013 a set list can
// have a second trial, its re-proposal's, which runs through the same states while the
// old list stays set; any other trial on a catalog with a set list is history.
export function trialState(db: DB, sample: { id: string }): TrialState {
  if (db.prepare("SELECT 1 FROM subject_changes WHERE action = 'list_set' AND json_extract(new_json, '$.trial') = ? LIMIT 1").get(sample.id)) {
    return "list_set";
  }
  const setCount = (db.prepare("SELECT COUNT(*) AS n FROM subjects WHERE state = 'set'").get() as { n: number }).n;
  if (setCount > 0 && openReproposal(db)?.trial?.id !== sample.id) return "list_set";
  if (!isComplete(db, runsOf(db, sample.id))) return "waiting_for_runs";
  return fixRoundRow(db, sample.id) ? "fix_round_used" : "fix_round_allowed";
}

// Each run's checked answer per trial save: the tag's subject, or "no_fit" when it
// has none. The thin rule is set aside, because "unsure" is code's verdict, not the
// agent's; an unsure tag keeps the checked subject. For a single run, run2 is null.
// FEATURE-008 reuses this for "saves the two trial runs disagreed on".
export function trialAnswers(db: DB, sampleId: string): Map<string, { run1: string | null; run2: string | null }> {
  const out = new Map<string, { run1: string | null; run2: string | null }>();
  for (const r of db.prepare("SELECT instance_id FROM sample_saves WHERE sample_id = ? ORDER BY position").all(sampleId) as Array<{ instance_id: string }>) {
    out.set(r.instance_id, { run1: null, run2: null });
  }
  const tags = db
    .prepare(
      `SELECT t.instance_id, t.subject_id, r.run_number FROM subject_tags t
       JOIN trial_runs r ON r.id = t.trial_run_id WHERE r.sample_id = ?`
    )
    .all(sampleId) as Array<{ instance_id: string; subject_id: string | null; run_number: number }>;
  for (const t of tags) {
    const a = out.get(t.instance_id);
    if (!a) continue;
    if (t.run_number === 1) a.run1 = t.subject_id ?? "no_fit";
    else a.run2 = t.subject_id ?? "no_fit";
  }
  return out;
}

export function trialFigures(db: DB, sampleId: string): TrialFigures {
  const runs = runsOf(db, sampleId);
  const single = runs.find((r) => r.run_number === 2)?.fresh_context === 0;
  const answers = trialAnswers(db, sampleId);
  const saves = answers.size;
  let agreement: TrialFigures["agreement"] = null;
  if (!single) {
    let agreeing = 0;
    for (const a of answers.values()) if (a.run1 !== null && a.run1 === a.run2) agreeing++;
    agreement = { agreeing, of: saves, percent: pct(agreeing, saves) };
  }
  const outcomes = db
    .prepare(
      `SELECT t.outcome, t.subject_id FROM subject_tags t
       JOIN trial_runs r ON r.id = t.trial_run_id WHERE r.sample_id = ?`
    )
    .all(sampleId) as Array<{ outcome: string; subject_id: string | null }>;
  const of = outcomes.length;
  const noFit = outcomes.filter((o) => o.outcome === "no_fit").length;
  const unsure = outcomes.filter((o) => o.outcome === "unsure").length;
  const per = new Map<string, number>();
  for (const o of outcomes) if (o.outcome === "subject" && o.subject_id) per.set(o.subject_id, (per.get(o.subject_id) ?? 0) + 1);
  let largest: TrialFigures["largest"] = null;
  if (per.size > 0) {
    const nameOf = (id: string) => (db.prepare("SELECT name FROM subjects WHERE id = ?").get(id) as { name: string } | undefined)?.name ?? id;
    const [id, n] = [...per].sort((a, b) => b[1] - a[1] || (norm(nameOf(a[0])) < norm(nameOf(b[0])) ? -1 : 1))[0];
    largest = { subject_id: id, name: nameOf(id), tags: n, of, percent: pct(n, of) };
  }
  return {
    saves,
    runs: single ? 1 : 2,
    single_run: single,
    agreement,
    no_fit: { tags: noFit, of, percent: pct(noFit, of) },
    unsure: { tags: unsure, of, percent: pct(unsure, of) },
    largest,
  };
}

// Whole counts, so a figure exactly at a threshold never crosses it by rounding:
// 24 of 30 agreeing (80%) and 12 of 30 no-fit (40%) do not cross.
export function crossedThresholds(f: TrialFigures, t: Thresholds): Crossed[] {
  const out: Crossed[] = [];
  if (f.agreement && f.agreement.agreeing * 100 < t.minAgreement * f.agreement.of) {
    out.push({ threshold: "agreement", percent: f.agreement.percent, setting: t.minAgreement, text: `agreement ${f.agreement.percent}% is below ${t.minAgreement}%` });
  }
  if (f.no_fit.tags * 100 > t.maxNoFit * f.no_fit.of) {
    out.push({ threshold: "no_fit", percent: f.no_fit.percent, setting: t.maxNoFit, text: `no subject fits ${f.no_fit.percent}% is above ${t.maxNoFit}%` });
  }
  return out;
}

function thresholdsJson(t: Thresholds) {
  return { min_agreement: t.minAgreement, max_no_fit: t.maxNoFit };
}

// Sets every proposed subject and writes the one `list_set` log row. `asked_by` is
// `run` when the run that completed the trial set it at once, `agent` from `subjects
// set`. Runs inside the caller's transaction.
// FEATURE-013: when the trial is an open re-proposal's, the staged list replaces the set
// list (`replaceList`), and the record says what was kept, added and dropped.
// FEATURE-032: `sampleId` is null for a list set without a trial (D-029); the record
// then says `trial: null` and carries no figures.
function setList(db: DB, sampleId: string | null, askedBy: "run" | "agent", thresholds: Thresholds | null): { subjects: number; retired: number } {
  const now = Date.now();
  const rp = openReproposal(db);
  const replacing = rp && (rp.trial?.id ?? null) === sampleId ? rp : null;
  const ids = replacing
    ? replacing.staged.map((s) => s.id)
    : (db.prepare("SELECT id FROM subjects WHERE state = 'proposed' ORDER BY id").all() as Array<{ id: string }>).map((r) => r.id);
  const figures = sampleId === null ? null : trialFigures(db, sampleId);
  const fix = sampleId === null ? undefined : fixRoundRow(db, sampleId);
  const retired = fix ? (JSON.parse(fix.new_json) as { retired_ids?: string[] }).retired_ids?.length ?? 0 : 0;
  let replaced: Replaced | null = null;
  if (replacing) replaced = replaceList(db, replacing, now);
  else db.prepare("UPDATE subjects SET state = 'set', updated_at = ? WHERE state = 'proposed'").run(now);
  const record: Record<string, unknown> = {
    trial: sampleId,
    subject_ids: ids,
    figures,
    single_run: figures?.single_run ?? false,
    fix_round_used: fix !== undefined,
    // N at setting: the growth trigger compares against it (FEATURE-035).
    saves: catalogSaves(db),
  };
  if (thresholds) record.thresholds = thresholdsJson(thresholds);
  if (replaced) {
    record.reproposal = true;
    record.replaced = replaced;
  }
  db.prepare(
    `INSERT INTO subject_changes (changed_at, action, subject_id, old_json, new_json, asked_by)
     VALUES (?, 'list_set', NULL, NULL, ?, ?)`
  ).run(now, JSON.stringify(record), askedBy);
  // Set subjects are the ones search knows (FEATURE-009): their names and topic saves
  // show from this moment.
  syncSubjectFts(db);
  return { subjects: ids.length, retired };
}

// When a run (or `single-run`) completes the trial: work out the figures and either
// set the list in the same transaction or leave the one fix round open. The decision
// is made once, here; later flags re-judge nothing.
function completeTrial(db: DB, sampleId: string, t: Thresholds): { figures: TrialFigures; crossed: Crossed[]; set: { subjects: number; retired: number } | null } {
  const figures = trialFigures(db, sampleId);
  const crossed = crossedThresholds(figures, t);
  const set = crossed.length === 0 ? setList(db, sampleId, "run", t) : null;
  return { figures, crossed, set };
}

// ---- option parsing -------------------------------------------------------------

function wholeNumber(flag: string, v: string, min: number): number {
  const n = /^\d+$/.test(v.trim()) ? Number(v.trim()) : NaN;
  if (!Number.isSafeInteger(n) || n < min) {
    console.error(`${flag} must be a whole number of ${min} or more (got "${v}").`);
    process.exit(1);
  }
  return n;
}

function percentFlag(flag: string, v: string): number {
  const n = /^\d+(\.\d+)?$/.test(v.trim()) ? Number(v.trim()) : NaN;
  if (!Number.isFinite(n) || n < 0 || n > 100) {
    console.error(`${flag} must be a number from 0 to 100 (got "${v}").`);
    process.exit(1);
  }
  return n;
}

interface ThresholdOpts { minAgreement?: string; maxNoFit?: string }

function thresholdsFrom(opts: ThresholdOpts): Thresholds {
  return {
    minAgreement: opts.minAgreement === undefined ? DEFAULT_MIN_AGREEMENT : percentFlag("--min-agreement", opts.minAgreement),
    maxNoFit: opts.maxNoFit === undefined ? DEFAULT_MAX_NO_FIT : percentFlag("--max-no-fit", opts.maxNoFit),
  };
}

// A re-proposal's replacement that would break the list rules throws inside the
// transaction, so better-sqlite3 has rolled it all back, this run's tags included; the
// command refuses by name instead of a raw error (FEATURE-038, FU-043).
function refusedReplacement(fn: () => void): Problem[] | null {
  try {
    fn();
    return null;
  } catch (e) {
    if (e instanceof ReplacementRefused) return e.problems;
    throw e;
  }
}

function refuse(problems: Problem[], json: boolean | undefined, what: string): never {
  if (json) console.log(JSON.stringify({ stored: false, problems }, null, 2));
  else {
    console.error(`Refused; ${what} (${problems.length} problem${problems.length === 1 ? "" : "s"}):`);
    for (const p of problems) console.error(`  ${p.rule}: ${p.message}`);
  }
  process.exit(1);
}

// ---- output helpers -------------------------------------------------------------

function figureLines(f: TrialFigures): string[] {
  const lines = [
    f.agreement
      ? `Agreement: ${f.agreement.agreeing} of ${f.agreement.of} saves (${f.agreement.percent}%)`
      : "Agreement: not measured (single run)",
    `No subject fits: ${f.no_fit.tags} of ${f.no_fit.of} tags (${f.no_fit.percent}%)`,
    `Unsure: ${f.unsure.tags} of ${f.unsure.of} tags (${f.unsure.percent}%; for information, not a threshold)`,
    f.largest
      ? `Largest subject: "${f.largest.name}" ${f.largest.tags} of ${f.largest.of} tags (${f.largest.percent}%)`
      : "Largest subject: none (no tag named a subject)",
  ];
  if (f.single_run) lines.unshift("Trial: single run (the second run could not start in a fresh context)");
  return lines;
}

function outcomeLine(crossed: Crossed[], set: { subjects: number; retired: number } | null): string {
  if (set) return `List set: ${set.subjects} subjects.`;
  return (
    `One fix round allowed (${crossed.map((c) => c.text).join("; ")}): submit a replacement with ` +
    "`pre-kompl subjects propose`, or keep this list with `pre-kompl subjects set`."
  );
}

// ---- `pre-kompl subjects trial` --------------------------------------------------

interface TrialJson {
  sample_id: string;
  purpose: "trial";
  created_at: string;
  size: number;
  candidates: number;
  reused_build_saves: number;
  saves: SampleSave[];
  runs: Array<{ run: number; fresh_context: boolean | null; tags_in: number; list_order: Array<{ id: string; name: string; for: string | null; not_for: string | null }> }>;
  state: TrialState;
  figures: TrialFigures | null;
}

function loadTrial(db: DB, sample: { id: string; created_at: number }): { trial: TrialJson; folderOf: Map<string, string> } {
  const paths = folderPaths(db);
  const saves = loadSampleSaves(db, sample.id, paths);
  const build = buildSaveIds(db);
  const subject = db.prepare("SELECT id, name, for_note, not_for_note FROM subjects WHERE id = ?");
  // A re-proposal's trial reads names and notes from its staged list (the fix round's
  // over the first), since kept subjects still carry the set list's in the table.
  const rp = openReproposal(db);
  const staged = new Map<string, { name: string; for: string; not_for: string }>();
  if (rp && rp.trial?.id === sample.id) for (const s of [...rp.original, ...rp.staged]) staged.set(s.id, s);
  const runs = runsOf(db, sample.id).map((r) => ({
    run: r.run_number,
    fresh_context: r.fresh_context === null ? null : r.fresh_context === 1,
    tags_in: tagsIn(db, r.id),
    list_order: (JSON.parse(r.list_order_json) as string[]).map((id) => {
      const p = staged.get(id);
      if (p) return { id, name: p.name, for: p.for, not_for: p.not_for };
      const s = subject.get(id) as { id: string; name: string; for_note: string | null; not_for_note: string | null } | undefined;
      return { id, name: s?.name ?? id, for: s?.for_note ?? null, not_for: s?.not_for_note ?? null };
    }),
  }));
  const state = trialState(db, sample);
  return {
    trial: {
      sample_id: sample.id,
      purpose: "trial",
      created_at: new Date(sample.created_at).toISOString(),
      size: saves.length,
      candidates: trialCandidates(db).eligible.length,
      reused_build_saves: saves.filter((s) => build.has(s.id)).length,
      saves,
      runs,
      state,
      figures: state === "waiting_for_runs" ? null : trialFigures(db, sample.id),
    },
    folderOf: new Map(saves.map((s) => [s.id, mainFolder(paths.get(s.id))])),
  };
}

// `pre-kompl subjects trial [--size <n>] [--run <1|2>] [--json]`
export function cmdSubjectsTrial(opts: { size?: string; run?: string; json?: boolean } = {}): void {
  const size = opts.size === undefined ? undefined : wholeNumber("--size", opts.size, 1);
  let only: number | undefined;
  if (opts.run !== undefined) {
    if (opts.run.trim() !== "1" && opts.run.trim() !== "2") {
      console.error(`--run must be 1 or 2 (got "${opts.run}").`);
      process.exit(1);
    }
    only = Number(opts.run.trim());
  }
  // Notes go to stderr under --json so stdout stays one JSON document.
  const note = (s: string) => (opts.json ? console.error(s) : console.log(s));

  const db = openDb(loadConfig().dbPath);
  let loaded: ReturnType<typeof loadTrial> | undefined;
  let refusal: string | null = null;
  try {
    // FEATURE-013: an open re-proposal has its own trial, drawn once like the first,
    // over its staged list; the set list's trial is history by then.
    const rp = openReproposal(db);
    const existing = rp ? rp.trial ?? undefined : findTrialSample(db);
    if (existing) {
      const stored = (db.prepare("SELECT COUNT(*) AS n FROM sample_saves WHERE sample_id = ?").get(existing.id) as { n: number }).n;
      // Drawn once: a second draw would leave recorded runs about other saves.
      if (size !== undefined && size !== stored) refusal = `A trial sample of ${stored} saves already exists; a trial is drawn once.`;
      else loaded = loadTrial(db, existing);
    } else {
      const proposed = rp
        ? rp.staged.map((s) => s.id)
        : (db.prepare("SELECT id FROM subjects WHERE state = 'proposed'").all() as Array<{ id: string }>).map((r) => r.id);
      if (proposed.length === 0) {
        refusal = "There is no proposed list yet; store one with `pre-kompl subjects propose` first.";
      } else {
        const want = size ?? DEFAULT_TRIAL_SIZE;
        const { eligible, reusable } = trialCandidates(db);
        // FU-014 (2): a small catalog whose build sample took every save. The trial
        // reuses build-sample saves rather than not running, and says so.
        const pool = eligible.length > 0 ? eligible : reusable;
        const ids = drawSample(pool, folderPaths(db), want);
        const created = { id: `smp_${randomUUID().slice(0, 12)}`, created_at: Date.now() };
        // Run 2 reads the list in exactly the reverse order: every subject but the
        // middle one moves, and an early place in a list draws more picks.
        const order1 = shuffle([...proposed]);
        const order2 = [...order1].reverse();
        db.transaction(() => {
          db.prepare("INSERT INTO samples (id, purpose, created_at) VALUES (?, 'trial', ?)").run(created.id, created.created_at);
          const ins = db.prepare("INSERT INTO sample_saves (sample_id, instance_id, position, summary) VALUES (?, ?, ?, NULL)");
          ids.forEach((id, i) => ins.run(created.id, id, i + 1));
          const run = db.prepare(
            "INSERT INTO trial_runs (id, sample_id, run_number, list_order_json, fresh_context, created_at) VALUES (?, ?, ?, ?, NULL, ?)"
          );
          run.run(`run_${randomUUID().slice(0, 12)}`, created.id, 1, JSON.stringify(order1), created.created_at);
          run.run(`run_${randomUUID().slice(0, 12)}`, created.id, 2, JSON.stringify(order2), created.created_at);
        })();
        if (eligible.length === 0) {
          note(
            `No save is left outside the build sample and the topic mappings, so the trial reuses ${ids.length} build-sample saves; ` +
              "its agreement can read higher than on unseen saves."
          );
        } else if (eligible.length < want) {
          note(`Only ${eligible.length} saves are outside the build sample and the topic mappings, so the trial holds all of them (asked for ${want}).`);
        }
        if (proposed.length < 2) note(`The list holds ${proposed.length} subject, so the two runs' orders cannot differ.`);
        loaded = loadTrial(db, created);
      }
    }
  } finally {
    db.close();
  }
  if (refusal !== null || !loaded) {
    console.error(refusal);
    process.exit(1);
  }
  const { trial, folderOf } = loaded;
  if (only !== undefined) trial.runs = trial.runs.filter((r) => r.run === only);

  if (opts.json) {
    console.log(JSON.stringify(trial, null, 2));
    return;
  }
  console.log(
    `Trial sample ${trial.sample_id}: ${trial.size} saves drawn from ${trial.candidates} outside the build sample and the topic mappings; state ${trial.state}`
  );
  if (trial.reused_build_saves > 0) console.log(`${trial.reused_build_saves} of them are build-sample saves (nothing else was left).`);
  const folder = (s: SampleSave) => folderOf.get(s.id)?.split("|").join(" > ") || "(no folder)";
  const tally = (key: (s: SampleSave) => string) => {
    const m = new Map<string, number>();
    for (const s of trial.saves) m.set(key(s), (m.get(key(s)) ?? 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, n]) => `${k} ${n}`).join(", ");
  };
  console.log(`Sources: ${tally((s) => s.source)}`);
  console.log(`Top folders: ${tally((s) => (folderOf.get(s.id) ?? "").split("|")[0] || "(no folder)")}`);
  console.log("");
  for (const s of trial.saves) {
    console.log(`${String(s.position).padStart(3)}  ${s.id}  ${s.source}  ${folder(s)}  ${s.title ?? "(no title)"}`);
  }
  for (const r of trial.runs) {
    const fresh = r.fresh_context === null ? "" : r.fresh_context ? ", fresh context" : ", not run (single run)";
    console.log(`\nRun ${r.run} order (${r.tags_in} tags in${fresh}):`);
    console.log(`  ${r.list_order.map((s) => s.name).join(" | ")}`);
  }
  if (trial.figures) {
    console.log("");
    for (const l of figureLines(trial.figures)) console.log(l);
  }
  console.log(
    "\n`pre-kompl subjects trial --json` gives the full evidence and each run's subjects with their notes; " +
      "`--run <1|2>` keeps only one run's order, for a fresh second-run context."
  );
}

// ---- `pre-kompl subjects trial-tags` --------------------------------------------

interface RawTag { save: string; subject: string | null; quote: string | null; wish: string | null }

function parseRun(text: string): { run: number; fresh: boolean | undefined; tags: RawTag[]; problems: Problem[] } {
  const problems: Problem[] = [];
  const shape = 'The file must be JSON of the shape { "run": 1 | 2, "fresh_context": true (run 2), "tags": [ { "save", "subject", "quote" } or { "save", "subject": null, "wish" } ] }.';
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return { run: 0, fresh: undefined, tags: [], problems: [{ rule: "bad_shape", message: `The file is not valid JSON: ${(e as Error).message}` }] };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { run: 0, fresh: undefined, tags: [], problems: [{ rule: "bad_shape", message: shape }] };
  }
  const o = parsed as Record<string, unknown>;
  if (o.run !== 1 && o.run !== 2) problems.push({ rule: "bad_shape", message: `"run" must be 1 or 2.` });
  if (o.fresh_context !== undefined && typeof o.fresh_context !== "boolean") {
    problems.push({ rule: "bad_shape", message: `"fresh_context" must be true or false.` });
  }
  if (!Array.isArray(o.tags)) {
    problems.push({ rule: "bad_shape", message: shape });
    return { run: 0, fresh: undefined, tags: [], problems };
  }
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
  return { run: o.run as number, fresh: o.fresh_context as boolean | undefined, tags, problems };
}

interface TagResult {
  save: string;
  outcome: CheckedTag["outcome"];
  subject_id: string | null;
  subject_name: string | null;
  quote: string | null;
  wish: string | null;
  check: CheckedTag["check"];
  found_in: CheckedTag["found_in"];
  unsure_reason: CheckedTag["unsure_reason"];
  own_text_length: number;
  partial_reason: string | null;
}

// `pre-kompl subjects trial-tags <file|-> [--min-own-text <n>] [threshold flags] [--json]`
export function cmdSubjectsTrialTags(
  file: string,
  opts: { json?: boolean; minOwnText?: string } & ThresholdOpts = {}
): void {
  const minOwnText = opts.minOwnText === undefined ? DEFAULT_MIN_OWN_TEXT : wholeNumber("--min-own-text", opts.minOwnText, 0);
  const thresholds = thresholdsFrom(opts);
  const text = readInput(file);
  const input = parseRun(text);
  if (input.problems.length) refuse(input.problems, opts.json, "the run was not stored");

  const db = openDb(loadConfig().dbPath);
  let problems: Problem[] = [];
  let out: { results: TagResult[]; completed: ReturnType<typeof completeTrial> | null; state: TrialState } | null = null;
  try {
    // The gates run in a fixed order; the first that holds is the only message.
    const rp = openReproposal(db);
    const sample = rp ? rp.trial ?? undefined : findTrialSample(db);
    const runs = sample ? runsOf(db, sample.id) : [];
    const thisRun = runs.find((r) => r.run_number === input.run);
    const run2 = runs.find((r) => r.run_number === 2);
    if (!sample || !thisRun) {
      problems = [{ rule: "no_trial", message: "There is no trial yet; draw it with `pre-kompl subjects trial` first." }];
    } else if (trialState(db, sample) !== "waiting_for_runs") {
      problems = [{ rule: "trial_complete", message: "The trial is complete; its runs can't change." }];
    } else if (tagsIn(db, thisRun.id) > 0) {
      problems = [{ rule: "run_already_in", message: `Run ${input.run}'s tags are already stored; a run is sent once.` }];
    } else if (input.run === 2 && run2?.fresh_context === 0) {
      problems = [{ rule: "single_run_recorded", message: "The trial was recorded as a single run, so run 2 is not taken." }];
    } else if (input.run === 2 && input.fresh !== true) {
      problems = [{
        rule: "not_fresh",
        message: 'Run 2 must come from a fresh context: send "fresh_context": true, or, if a fresh context could not be started, record that with `pre-kompl subjects single-run`.',
      }];
    } else {
      const saveIds = (db.prepare("SELECT instance_id FROM sample_saves WHERE sample_id = ? ORDER BY position").all(sample.id) as Array<{ instance_id: string }>)
        .map((r) => r.instance_id);
      const inTrial = new Set(saveIds);
      // A re-proposal's runs answer with its staged list: kept ids are still set subjects.
      const proposed = rp
        ? rp.staged.map((s) => ({ id: s.id, name: s.name }))
        : (db.prepare("SELECT id, name FROM subjects WHERE state = 'proposed'").all() as Array<{ id: string; name: string }>);
      const byId = new Map(proposed.map((s) => [s.id, s]));
      const byName = new Map(proposed.map((s) => [norm(s.name), s]));
      const seen = new Set<string>();
      const answers: Array<{ save: string; subject: { id: string; name: string } | null; quote: string | null; wish: string | null }> = [];
      for (const t of input.tags) {
        if (!inTrial.has(t.save)) {
          problems.push({ rule: "not_in_trial", message: `"${t.save}" is not a save in the trial sample.` });
          continue;
        }
        if (seen.has(t.save)) {
          problems.push({ rule: "duplicate_save", message: `${t.save} is answered more than once; a run answers each save once.` });
          continue;
        }
        seen.add(t.save);
        if (t.subject !== null) {
          const subject = byId.get(t.subject.trim()) ?? byName.get(norm(t.subject));
          if (!subject) {
            problems.push({
              rule: "unknown_subject",
              message:
                `Tag for ${t.save}: "${t.subject}" is not a subject on the list. Name a subject by its id or name from ` +
                '`pre-kompl subjects trial --json`, or send "subject": null with a "wish" for "no subject fits".',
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
      const missing = saveIds.filter((id) => !seen.has(id));
      if (missing.length) {
        problems.push({
          rule: "missing_saves",
          message: `${missing.length} of ${saveIds.length} trial saves have no tag; a run answers every trial save once: ${missing.join(", ")}.`,
        });
      }

      if (problems.length === 0) {
        const evidence = loadSaveEvidence(db, saveIds);
        const results: TagResult[] = answers.map((a) => {
          const ev = evidence.get(a.save)!;
          const c = checkTag(ev, { subject_id: a.subject?.id ?? null, subject_name: a.subject?.name ?? null, quote: a.quote, wish: a.wish }, minOwnText);
          return {
            save: a.save,
            outcome: c.outcome,
            subject_id: c.subject_id,
            subject_name: c.subject_id ? a.subject!.name : null,
            quote: c.quote,
            wish: c.wish,
            check: c.check,
            found_in: c.found_in,
            unsure_reason: c.unsure_reason,
            own_text_length: c.own_text_length,
            partial_reason: ev.partial_reason,
          };
        });
        let completed: ReturnType<typeof completeTrial> | null = null;
        const replaced = refusedReplacement(() => db.transaction(() => {
          const now = Date.now();
          // made_by is written explicitly: tags are agent-made, apart from topic
          // mappings and from the user's corrections (AC-007).
          const ins = db.prepare(
            `INSERT INTO subject_tags (id, instance_id, subject_id, outcome, quote, wish, made_by, trial_run_id, batch_id, created_at)
             VALUES (?, ?, ?, ?, ?, ?, 'agent', ?, NULL, ?)`
          );
          for (const r of results) ins.run(`tag_${randomUUID().slice(0, 12)}`, r.save, r.subject_id, r.outcome, r.quote, r.wish, thisRun.id, now);
          if (input.run === 2) db.prepare("UPDATE trial_runs SET fresh_context = 1 WHERE id = ?").run(thisRun.id);
          if (isComplete(db, runsOf(db, sample.id))) completed = completeTrial(db, sample.id, thresholds);
        })());
        if (replaced) problems = replaced;
        else out = { results, completed, state: trialState(db, sample) };
      }
    }
  } finally {
    db.close();
  }
  if (!out) return refuse(problems, opts.json, "the run was not stored");

  const { results, completed, state } = out as { results: TagResult[]; completed: ReturnType<typeof completeTrial> | null; state: TrialState };
  const count = (o: string) => results.filter((r) => r.outcome === o).length;
  if (opts.json) {
    console.log(
      JSON.stringify(
        {
          stored: true,
          run: input.run,
          tags: results.length,
          subject: count("subject"),
          no_fit: count("no_fit"),
          unsure: count("unsure"),
          results,
          trial: { state, figures: completed?.figures ?? null, crossed: completed ? completed.crossed : null },
        },
        null,
        2
      )
    );
    return;
  }
  console.log(
    `Stored run ${input.run}: ${results.length} tags (${count("subject")} with a subject, ${count("no_fit")} no subject fits, ${count("unsure")} unsure).`
  );
  // Trial evidence keeps a failed quote as no-fit, with no resend (D-026 is for
  // batches): each run is one fresh answer to compare, not a draft to fix.
  for (const r of results) {
    if (r.check === "quote_only_in_folder") console.log(`  ${r.save}: quote found only in a folder name; no subject fits, wish "${r.wish}" kept.`);
    if (r.check === "quote_not_found") console.log(`  ${r.save}: quote not found in the save's own text; no subject fits, wish "${r.wish}" kept.`);
    if (r.unsure_reason === "thin_text") console.log(`  ${r.save}: unsure: own text ${r.own_text_length} letters and digits, under ${minOwnText}.`);
  }
  if (!completed) {
    const other = input.run === 1 ? 2 : 1;
    console.log(`Waiting for run ${other} (a fresh context), or \`pre-kompl subjects single-run\`.`);
    return;
  }
  const done = completed as ReturnType<typeof completeTrial>;
  for (const l of figureLines(done.figures)) console.log(l);
  console.log(outcomeLine(done.crossed, done.set));
}

// ---- `pre-kompl subjects single-run` --------------------------------------------

// The agent reports it could not start the second run in a fresh context (RA-12:
// code can't see a context, so it records the report). The trial then completes on
// run 1 alone; agreement is not measured, so only no-fit and largest share are tested.
export function cmdSubjectsSingleRun(opts: { json?: boolean } & ThresholdOpts = {}): void {
  const thresholds = thresholdsFrom(opts);
  const db = openDb(loadConfig().dbPath);
  let problems: Problem[] = [];
  let out: { completed: ReturnType<typeof completeTrial> | null; state: TrialState } | null = null;
  try {
    const rp = openReproposal(db);
    const sample = rp ? rp.trial ?? undefined : findTrialSample(db);
    const runs = sample ? runsOf(db, sample.id) : [];
    const run2 = runs.find((r) => r.run_number === 2);
    if (!sample || !run2) {
      problems = [{ rule: "no_trial", message: "There is no trial yet; draw it with `pre-kompl subjects trial` first." }];
    } else if (trialState(db, sample) !== "waiting_for_runs") {
      problems = [{ rule: "trial_complete", message: "The trial is complete; its runs can't change." }];
    } else if (tagsIn(db, run2.id) > 0) {
      problems = [{ rule: "run_already_in", message: "Run 2's tags are already stored, so the trial is not a single run." }];
    } else if (run2.fresh_context === 0) {
      problems = [{ rule: "single_run_recorded", message: "The trial is already recorded as a single run." }];
    } else {
      let completed: ReturnType<typeof completeTrial> | null = null;
      const replaced = refusedReplacement(() => db.transaction(() => {
        db.prepare("UPDATE trial_runs SET fresh_context = 0 WHERE id = ?").run(run2.id);
        if (isComplete(db, runsOf(db, sample.id))) completed = completeTrial(db, sample.id, thresholds);
      })());
      if (replaced) problems = replaced;
      else out = { completed, state: trialState(db, sample) };
    }
  } finally {
    db.close();
  }
  if (!out) return refuse(problems, opts.json, "nothing was recorded");
  const { completed, state } = out as { completed: ReturnType<typeof completeTrial> | null; state: TrialState };
  if (opts.json) {
    console.log(
      JSON.stringify({ recorded: true, single_run: true, trial: { state, figures: completed?.figures ?? null, crossed: completed ? completed.crossed : null } }, null, 2)
    );
    return;
  }
  console.log("Recorded: single run. The trial completes on run 1 alone.");
  if (!completed) {
    console.log("Waiting for run 1.");
    return;
  }
  const done = completed as ReturnType<typeof completeTrial>;
  for (const l of figureLines(done.figures)) console.log(l);
  console.log(outcomeLine(done.crossed, done.set));
}

// ---- `pre-kompl subjects set` ---------------------------------------------------

// Sets the list after the fix round, when the agent keeps the list as it is, or with
// no trial at all (D-029: the trial is optional, for a first list and a re-proposal).
export function cmdSubjectsSet(opts: { json?: boolean } = {}): void {
  const db = openDb(loadConfig().dbPath);
  let problems: Problem[] = [];
  let out: { set: { subjects: number; retired: number }; state: TrialState; figures: TrialFigures } | { set: { subjects: number; retired: number }; state: null; figures: null } | null = null;
  // A re-proposal set without a trial replaces the set list too, so its replacement
  // can break the list rules the same way and is refused by the same name.
  const setWithout = () => {
    let set: { subjects: number; retired: number } | null = null;
    const replaced = refusedReplacement(() => db.transaction(() => {
      set = setList(db, null, "agent", null);
    })());
    if (replaced) problems = replaced;
    else out = { set: set!, state: null, figures: null };
  };
  try {
    const setCount = (db.prepare("SELECT COUNT(*) AS n FROM subjects WHERE state = 'set'").get() as { n: number }).n;
    const proposed = (db.prepare("SELECT COUNT(*) AS n FROM subjects WHERE state = 'proposed'").get() as { n: number }).n;
    const rp = openReproposal(db);
    const sample = rp ? rp.trial ?? undefined : findTrialSample(db);
    // list_is_set before no_proposed_list: once set, no subject is proposed, and the
    // truer message is that the list is already set. An open re-proposal (FEATURE-013)
    // is set the same way, after its own trial.
    if (rp && !sample) {
      setWithout();
    } else if (rp && sample && trialState(db, sample) === "waiting_for_runs") {
      problems = [{ rule: "trial_not_complete", message: "The trial is not complete; send both runs (or run 1 and `pre-kompl subjects single-run`) first." }];
    } else if (rp && sample) {
      let set: { subjects: number; retired: number } | null = null;
      const replaced = refusedReplacement(() => db.transaction(() => {
        set = setList(db, sample.id, "agent", null);
      })());
      if (replaced) problems = replaced;
      else out = { set: set!, state: trialState(db, sample), figures: trialFigures(db, sample.id) };
    } else if (setCount > 0) {
      problems = [{ rule: "list_is_set", message: "The list is already set; change it through corrections." }];
    } else if (proposed === 0) {
      problems = [{ rule: "no_proposed_list", message: "There is no proposed list yet; store one with `pre-kompl subjects propose` first." }];
    } else if (!sample) {
      setWithout();
    } else if (trialState(db, sample) === "waiting_for_runs") {
      problems = [{ rule: "trial_not_complete", message: "The trial is not complete; send both runs (or run 1 and `pre-kompl subjects single-run`) first." }];
    } else {
      let set: { subjects: number; retired: number } | null = null;
      db.transaction(() => {
        set = setList(db, sample.id, "agent", null);
      })();
      out = { set: set!, state: trialState(db, sample), figures: trialFigures(db, sample.id) };
    }
  } finally {
    db.close();
  }
  if (!out) return refuse(problems, opts.json, "the list was not set");
  const done = out as { set: { subjects: number; retired: number }; state: TrialState | null; figures: TrialFigures | null };
  if (opts.json) {
    const trial = done.state === null ? null : { state: done.state, figures: done.figures };
    console.log(JSON.stringify({ set: true, subjects: done.set.subjects, retired: done.set.retired, trial }, null, 2));
    return;
  }
  if (done.figures === null) {
    console.log(`Set the list: ${done.set.subjects} subjects, without a trial.`);
    console.log("Next: tag the catalog with `pre-kompl subjects queue --json` and `pre-kompl subjects tag <file>`, then run `pre-kompl subjects consolidate`.");
    return;
  }
  console.log(`Set the list: ${done.set.subjects} subjects (${done.set.retired} retired by the fix round).`);
  for (const l of figureLines(done.figures)) console.log(l);
}
