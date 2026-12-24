// Whole-catalog counts, the re-proposal flag and the run digest (PRD Amendment 2
// Change 1 steps 9 and 10, FR-29 and FR-30; docs/decisions/subject-design.md). Once
// the list is set and the saves are tagged, `subjects counts` reports how the whole
// catalog stands and records one request for a new list at the next sync when the
// subject count stays outside the size rules' band or the catalog has doubled since the
// list was set (FEATURE-035); `subjects digest --write` ends every run with a short
// digest of plain facts that asks nothing of the person. No network, no LLM, no
// embedding (NFR-1): the token figure is only what the agent reports.
//
// This module reads the subject tables and writes only three `meta` keys: the digest,
// the flag and the band history. They live in `meta`, not in `subject_changes`, because
// the change log holds undoable list and tag changes and an undo reverses "the last
// change" (FEATURE-006); none of them is that. One value each needs no table and no
// schema step.
//
// subject-list.ts imports this module (the clear in `storeProposal`), and the subject
// modules already import each other in a cycle, so nothing here uses an imported
// binding at the top level.
import type { DB } from "./db.js";
import { openDb } from "./db.js";
import { loadConfig } from "./config.js";
import { payloadOf, strings, TITLES_VIEWED_KEY } from "./subject-sample.js";
import { norm } from "./subject-list.js";
import { saveSubjectStates, tagGate } from "./subject-tagging.js";
import { openReproposal } from "./subject-reproposal.js";
import type { Problem } from "./subject-trial.js";
import { catalogSaves, sizePolicy, subjectSizes, type SizePolicy, type SubjectSize } from "./subject-size.js";
import { newestListSet, readRound, roundProblem, roundSummary, type RoundSummary } from "./subject-shape.js";
import { lastImportAt } from "./subject-import.js";

const FLAG_KEY = "subject_reproposal_flag";
const DIGEST_KEY = "subject_digest_latest";
const HISTORY_KEY = "subject_reorg_history";
const HISTORY_KEPT = 5;

export interface CatalogCounts {
  saves: number;
  subjects: number;
  with_subject: number;
  through_topics: number;
  tagged: number;
  no_fit: { saves: number; percent: number };
  unsure: { saves: number; percent: number };
  not_yet_tagged: number;
  largest: { subject_id: string; name: string; saves: number; percent: number } | null;
  near_empty: { count: number; of: number; percent: number; subjects: Array<{ id: string; name: string; saves: number }> };
  per_subject: Array<{ id: string; name: string; saves: number }>;
}

export interface ReorgSignal { signal: "count_outside_band" | "catalog_doubled"; text: string }

// A flag written before FEATURE-035 carries `levels` instead of `signals`; it is read
// without it.
interface FlagRecord { set: boolean; set_at: string | null; reasons: string[]; signals: string[]; cleared_at: string | null }

export interface Reproposal {
  flag: "set" | "clear";
  judged: boolean;
  not_judged: string | null;
  set_at: string | null;
  cleared_at: string | null;
  reasons: string[];
}

// Same rounding as `pct` in subject-trial.ts: one decimal.
const pct = (n: number, of: number) => (of === 0 ? 0 : Math.round((n * 1000) / of) / 10);
const byName = (a: { name: string }, b: { name: string }) => (norm(a.name) < norm(b.name) ? -1 : norm(a.name) > norm(b.name) ? 1 : 0);

// ---- counts -----------------------------------------------------------------------

// Each GitHub save's set subjects through its topic words. The same exact word match
// as `coveredByTopicMapping` in subject-trial.ts (words as stored), but set subjects
// only and naming the subjects, so a topic save counts toward each one it holds. Keep
// the two alike.
function topicSubjects(db: DB): Map<string, string[]> {
  const subjectOf = new Map(
    (db
      .prepare(
        `SELECT v.variant, g.subject_id FROM topic_group_variants v
         JOIN topic_groups g ON g.id = v.group_id
         JOIN subjects s ON s.id = g.subject_id AND s.state = 'set'`
      )
      .all() as Array<{ variant: string; subject_id: string }>).map((r) => [r.variant, r.subject_id])
  );
  const out = new Map<string, string[]>();
  if (subjectOf.size === 0) return out;
  const rows = db
    .prepare("SELECT id, source_payload_json FROM instances WHERE source = 'github'")
    .all() as Array<{ id: string; source_payload_json: string | null }>;
  for (const r of rows) {
    const ids = new Set<string>();
    for (const t of strings(payloadOf(r.source_payload_json).topics)) {
      const s = subjectOf.get(t);
      if (s !== undefined) ids.add(s);
    }
    if (ids.size > 0) out.set(r.id, [...ids]);
  }
  return out;
}

// Every share is of all saves (every instance, whatever its ingest status, as
// `saveSubjectStates`). A subject's saves are its sure tags plus the saves its topic
// words cover; unsure tags never count toward a subject and are reported apart. The
// partition is the one `subjectCounts` gives, from the same one read of the states.
export function catalogCounts(db: DB): CatalogCounts {
  const states = saveSubjectStates(db);
  const c = { topic: 0, subject: 0, unsure: 0, no_fit: 0, untagged: 0 };
  const set = (db.prepare("SELECT id, name FROM subjects WHERE state = 'set'").all() as Array<{ id: string; name: string }>).sort(byName);
  const per = new Map(set.map((s) => [s.id, 0]));
  const topics = topicSubjects(db);
  for (const s of states.values()) {
    c[s.state]++;
    if (s.state === "subject" && s.subject_id !== null && per.has(s.subject_id)) per.set(s.subject_id, per.get(s.subject_id)! + 1);
    if (s.state === "topic") for (const id of topics.get(s.instance_id) ?? []) per.set(id, (per.get(id) ?? 0) + 1);
  }
  const saves = states.size;
  const perSubject = set.map((s) => ({ id: s.id, name: s.name, saves: per.get(s.id) ?? 0 }));
  // Ties go to the name first in order, as the trial's largest subject does.
  const top = [...perSubject].sort((a, b) => b.saves - a.saves || byName(a, b))[0];
  const largest = top && top.saves > 0 ? { subject_id: top.id, name: top.name, saves: top.saves, percent: pct(top.saves, saves) } : null;
  const nearEmpty = perSubject.filter((s) => s.saves <= 1);
  return {
    saves,
    subjects: set.length,
    with_subject: c.topic + c.subject,
    through_topics: c.topic,
    tagged: c.subject,
    no_fit: { saves: c.no_fit, percent: pct(c.no_fit, saves) },
    unsure: { saves: c.unsure, percent: pct(c.unsure, saves) },
    not_yet_tagged: c.untagged,
    largest,
    near_empty: { count: nearEmpty.length, of: set.length, percent: pct(nearEmpty.length, set.length), subjects: nearEmpty },
    per_subject: perSubject,
  };
}

// ---- the re-organisation signals (FEATURE-035) -------------------------------------

interface Figures { subjects: number; saves: number }

function outsideBand(x: Figures): boolean {
  const b = sizePolicy(x.saves).band;
  return x.subjects < b.low || x.subjects > b.high;
}

// The two reasons a set list asks to be built again, in whole numbers. The band must be
// missed at two judged syncs in a row, so one odd sync (a run of retirements, a burst
// of new subjects) is not enough; growth is measured against N when the list was set,
// since the list was built for that catalog.
export function reorgSignals(now: Figures, previous: Figures | null, savesAtSet: number | null): ReorgSignal[] {
  const out: ReorgSignal[] = [];
  if (previous !== null && outsideBand(now) && outsideBand(previous)) {
    const b = sizePolicy(now.saves).band;
    out.push({ signal: "count_outside_band", text: `${now.subjects} subjects, outside ${b.low} to ${b.high} for ${now.saves} saves` });
  }
  if (savesAtSet !== null && savesAtSet > 0 && now.saves >= 2 * savesAtSet) {
    out.push({ signal: "catalog_doubled", text: `the catalog grew from ${savesAtSet} to ${now.saves} saves since the list was set` });
  }
  return out;
}

// One entry per judged sync: the sync mark (`lastImportAt`) and the list setting it was
// judged under, so a second digest in the same sync replaces its entry instead of
// adding a run, and a new list starts its own history.
interface ReorgEntry { at: string; import_at: number; list_set_change_id: number | null; subjects: number; saves: number; outside: boolean }

function readHistory(db: DB): ReorgEntry[] {
  const raw = readMeta(db, HISTORY_KEY);
  if (raw === null) return [];
  try {
    const v = JSON.parse(raw) as { runs?: ReorgEntry[] };
    return Array.isArray(v.runs) ? v.runs : [];
  } catch {
    // A hand-edited value that is not JSON reads as no history, as `readFlag` does.
    return [];
  }
}

interface ReorgInputs { mark: number; list_set_change_id: number | null; previous: ReorgEntry | null; saves_at_set: number | null }

function reorgInputs(db: DB): ReorgInputs {
  const mark = lastImportAt(db);
  const listSet = newestListSet(db)?.id ?? null;
  const previous = [...readHistory(db)].reverse().find((e) => e.list_set_change_id === listSet && e.import_at !== mark) ?? null;
  // N at setting is stored on the `list_set` row since FEATURE-035. An older row falls
  // back to the round's N when the round is under that setting; otherwise growth is not
  // judged until the next setting or round, rather than against a guess.
  let savesAtSet: number | null = null;
  const row = db.prepare("SELECT new_json FROM subject_changes WHERE action = 'list_set' ORDER BY id DESC LIMIT 1").get() as
    | { new_json: string | null }
    | undefined;
  try {
    const s = row?.new_json ? (JSON.parse(row.new_json) as { saves?: unknown }).saves : undefined;
    if (typeof s === "number") savesAtSet = s;
  } catch {
    // A row that is not JSON gives no N; the round's is tried next.
  }
  if (savesAtSet === null) {
    const round = readRound(db);
    if (round && round.list_set_change_id === listSet && round.saves > 0) savesAtSet = round.saves;
  }
  return { mark, list_set_change_id: listSet, previous, saves_at_set: savesAtSet };
}

function signalsFor(counts: CatalogCounts, inputs: ReorgInputs): ReorgSignal[] {
  return reorgSignals({ subjects: counts.subjects, saves: counts.saves }, inputs.previous, inputs.saves_at_set);
}

// ---- the re-proposal flag ----------------------------------------------------------

function readMeta(db: DB, key: string): string | null {
  return (db.prepare("SELECT value FROM meta WHERE key = ?").get(key) as { value: string } | undefined)?.value ?? null;
}

function writeMeta(db: DB, key: string, value: unknown): void {
  db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)").run(key, JSON.stringify(value));
}

function readFlag(db: DB): FlagRecord {
  const raw = readMeta(db, FLAG_KEY);
  if (raw !== null) {
    try {
      const v = JSON.parse(raw) as Partial<FlagRecord>;
      return {
        set: v.set === true,
        set_at: v.set_at ?? null,
        reasons: Array.isArray(v.reasons) ? v.reasons : [],
        signals: Array.isArray(v.signals) ? v.signals : [],
        cleared_at: v.cleared_at ?? null,
      };
    } catch {
      // A hand-edited value that is not JSON reads as no flag; the next judging
      // writes a clean one.
    }
  }
  return { set: false, set_at: null, reasons: [], signals: [], cleared_at: null };
}

export function reproposalFlag(db: DB): FlagRecord {
  return readFlag(db);
}

// Any stored proposal answers the flag's one request (FR-29), so `storeProposal` calls
// this inside its transaction. Nothing happens when the flag is not set.
export function clearReproposalFlag(db: DB, now: number): void {
  const f = readFlag(db);
  if (!f.set) return;
  writeMeta(db, FLAG_KEY, { ...f, set: false, cleared_at: new Date(now).toISOString() });
}

// Judged only on whole-catalog figures after tagging: the list is set, no save waits
// to be tagged, and no proposal is already waiting (FEATURE-013's). A signal records the
// flag once; a set flag is kept as it is (sticky, `set_at` unchanged) and judging never
// clears it, only a stored proposal does.
export function judgeReproposal(db: DB, counts: CatalogCounts, signals: ReorgSignal[], now: number): Reproposal {
  let notJudged: string | null = null;
  const proposed = (db.prepare("SELECT COUNT(*) AS n FROM subjects WHERE state = 'proposed'").get() as { n: number }).n;
  if (tagGate(db) !== null) notJudged = "the subject list is not set";
  else if (counts.not_yet_tagged > 0) notJudged = `${counts.not_yet_tagged} saves are not yet tagged`;
  else if (proposed > 0 || openReproposal(db)) notJudged = "a new proposed list is already waiting";
  // FR-49: the shape is judged after the round, not before it, so small subjects that
  // consolidation retires never set the sticky flag.
  else if (roundProblem(db)?.rule === "consolidation_due") notJudged = "the round after the newest list setting is not done";

  let f = readFlag(db);
  if (notJudged === null && signals.length > 0 && !f.set) {
    f = { set: true, set_at: new Date(now).toISOString(), reasons: signals.map((s) => s.text), signals: signals.map((s) => s.signal), cleared_at: null };
    writeMeta(db, FLAG_KEY, f);
  }
  return {
    flag: f.set ? "set" : "clear",
    judged: notJudged === null,
    not_judged: notJudged,
    set_at: f.set_at,
    cleared_at: f.cleared_at,
    reasons: f.reasons,
  };
}

// ---- the digest -------------------------------------------------------------------

interface ChangeFigures { subjects: number; saves: number; with_subject: number; no_fit: number; unsure: number; not_yet_tagged: number }

export interface Digest {
  written_at: string;
  subjects: number;
  subject_names: string[];
  saves: number;
  with_subject: number;
  through_topics: number;
  no_fit: { saves: number; percent: number };
  unsure: { saves: number; percent: number };
  not_yet_tagged: number;
  largest: CatalogCounts["largest"];
  near_empty: CatalogCounts["near_empty"];
  size: SizePolicy;
  below_floor: SubjectSize[];
  round: RoundSummary;
  test: {
    single_run: boolean; saves: number | null; agreement: { agreeing: number; of: number; percent: number } | null; without_trial: boolean;
  } | null;
  reproposal: Reproposal;
  changes: {
    since: string | null;
    figures: Partial<Record<keyof ChangeFigures, { before: number; after: number }>>;
    logged: { tags_stored: number; tags_undone: number; list_set: number; list_changes: number };
  };
  agent_tokens: number | null;
  // FEATURE-034: the newest `subjects titles` run on this catalog, or null.
  titles_viewed_at?: string | null;
  text: string[];
}

// The figures that set the list, from the newest `list_set` row, not recomputed.
function listTest(db: DB): Digest["test"] {
  const row = db
    .prepare("SELECT new_json FROM subject_changes WHERE action = 'list_set' ORDER BY id DESC LIMIT 1")
    .get() as { new_json: string | null } | undefined;
  if (!row?.new_json) return null;
  try {
    const r = JSON.parse(row.new_json) as {
      trial?: string | null;
      single_run?: boolean;
      figures?: { saves?: number; single_run?: boolean; agreement?: { agreeing: number; of: number; percent: number } | null };
    };
    const single = r.single_run === true || r.figures?.single_run === true;
    // FEATURE-032: a list set without a trial logs `trial: null`; older rows always name one.
    const without = "trial" in r && r.trial === null;
    return { single_run: single, saves: r.figures?.saves ?? null, agreement: single ? null : r.figures?.agreement ?? null, without_trial: without };
  } catch {
    return null;
  }
}

function readDigest(db: DB): Digest | null {
  const raw = readMeta(db, DIGEST_KEY);
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as Digest;
  } catch {
    return null;
  }
}

const when = (iso: string) => `${iso.slice(0, 16).replace("T", " ")} UTC`;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// The plain reason for each rule a small subject was kept by (none of the method's words).
const KEPT_BECAUSE: Record<string, string> = {
  kept_after_undo: "its retirement was undone",
  last_subject: "it is the only subject left on the list",
  protected_user_change: "the person changed it and only they can retire it",
};

// Plain facts only: no question, no request, nothing for the person to do, and none of
// the method's words (the AC-004 reader does not know them).
function digestText(d: Omit<Digest, "text">, previous: Digest | null): string[] {
  const lines: string[] = [];
  lines.push(`Subject digest, ${when(d.written_at)}`);
  lines.push(`The list has ${plural(d.subjects, "subject", "subjects")}: ${d.subject_names.join(", ")}.`);
  const topics = d.through_topics > 0 ? ` (${d.through_topics} of them from their GitHub topics)` : "";
  lines.push(`${d.with_subject} of ${d.saves} saves have a subject${topics}.`);
  lines.push(`No subject fits: ${plural(d.no_fit.saves, "save", "saves")} (${d.no_fit.percent}%).`);
  lines.push(`Unsure: ${plural(d.unsure.saves, "save", "saves")} (${d.unsure.percent}%).`);
  if (d.not_yet_tagged > 0) lines.push(`Not yet tagged: ${plural(d.not_yet_tagged, "save", "saves")}.`);
  if (d.largest) lines.push(`The largest subject is "${d.largest.name}" with ${plural(d.largest.saves, "save", "saves")} (${d.largest.percent}% of all saves).`);
  const p = d.size;
  lines.push(`For ${p.saves} saves, a subject needs at least ${p.floor} saves, and the list aims at ${p.band.low} to ${p.band.high} subjects.`);
  const ret = d.round.retired;
  if (ret.length === 0) lines.push(`After tagging, no subject had fewer than ${p.floor} saves.`);
  else {
    lines.push(
      `After tagging, ${plural(ret.length, "subject", "subjects")} with fewer than ${p.floor} saves ${ret.length === 1 ? "was" : "were"} retired, ` +
        `and ${ret.length === 1 ? "its" : "their"} saves went back to be tagged again: ${ret.map((r) => `${r.name} (${r.size})`).join(", ")}.`
    );
  }
  for (const k of d.round.kept) lines.push(`Kept with fewer than ${p.floor} saves: ${k.name} (${k.size}), because ${KEPT_BECAUSE[k.rule] ?? "its retirement was refused"}.`);
  const sr = d.round.split_review;
  if (sr?.state === "split") lines.push(`"${sr.name}" (${sr.saves} saves) was split into narrower subjects.`);
  else if (sr?.state === "kept") lines.push(`"${sr.name}" (${sr.saves} saves) was kept as one subject: ${sr.reason}`);
  else if (sr?.state === "subject_gone") lines.push(`"${sr.name}" (${sr.saves} saves) was looked at for a split and is no longer on the list.`);
  if (d.test?.without_trial) {
    lines.push("The list was set without a trial.");
  } else if (d.test) {
    const n = d.test.saves ?? 0;
    if (d.test.single_run) {
      lines.push(`Before tagging, the list was tested on ${n} saves in a single run (a second, separate run could not be started), so agreement between runs was not measured.`);
    } else if (d.test.agreement) {
      const a = d.test.agreement;
      lines.push(`Before tagging, the list was tested on ${n} saves by two separate runs, which gave the same answer for ${a.agreeing} of ${a.of} (${a.percent}%).`);
    }
  }
  lines.push(d.titles_viewed_at ? `The agent last read the titles of all saves on ${when(d.titles_viewed_at)}.` : "The agent has not read the titles of all saves.");
  // The reasons are the ones recorded when the request was made (it is sticky), so
  // they carry their date: today's figures above may have moved since.
  if (d.reproposal.flag === "set") {
    const on = d.reproposal.set_at ? ` on ${when(d.reproposal.set_at)}` : "";
    lines.push(`At the next sync the agent will propose a new list, because of the counts${on}: ${d.reproposal.reasons.join(", and ")}.`);
  }
  if (!previous) {
    lines.push("This is the first digest.");
  } else {
    const parts: string[] = [];
    const label: Record<keyof ChangeFigures, string> = {
      subjects: "subjects",
      saves: "saves",
      with_subject: "saves with a subject",
      no_fit: "no subject fits",
      unsure: "unsure",
      not_yet_tagged: "not yet tagged",
    };
    for (const [k, v] of Object.entries(d.changes.figures) as Array<[keyof ChangeFigures, { before: number; after: number }]>) {
      const diff = v.after - v.before;
      parts.push(`${label[k]} ${v.before} to ${v.after} (${diff > 0 ? "+" : ""}${diff})`);
    }
    const g = d.changes.logged;
    if (g.tags_stored > 0) parts.push(`${plural(g.tags_stored, "round", "rounds")} of tagging stored`);
    if (g.tags_undone > 0) parts.push(`${plural(g.tags_undone, "round", "rounds")} of tagging undone`);
    if (g.list_set > 0) parts.push("the list was set");
    if (g.list_changes > 0) parts.push(plural(g.list_changes, "change to the subject list", "changes to the subject list"));
    lines.push(parts.length === 0 ? `Nothing changed since the last digest (${when(previous.written_at)}).` : `Since the last digest (${when(previous.written_at)}): ${parts.join("; ")}.`);
  }
  if (d.agent_tokens !== null) lines.push(`The agent reported using ${d.agent_tokens.toLocaleString("en-US")} tokens for this run.`);
  return lines;
}

// The key is written as plain ISO text by `subjects titles`; anything else (a hand
// edit) reads as not read, so the digest never prints a bad date.
function titlesViewedAt(db: DB): string | null {
  const raw = readMeta(db, TITLES_VIEWED_KEY);
  return raw !== null && !Number.isNaN(Date.parse(raw)) ? new Date(raw).toISOString() : null;
}

// Counts, judges the flag exactly as `counts` does, and stores the digest with its
// rendered text, so a later read prints exactly what was written. One transaction.
// A judged run is one sync's end-of-run digest, so only here is the band history
// written; `counts` reads it and may set the flag from it, but can't add a run.
export function writeDigest(db: DB, opts: { tokens: number | null }): Digest {
  const now = Date.now();
  let out: Digest | null = null;
  db.transaction(() => {
    const counts = catalogCounts(db);
    const policy = sizePolicy(counts.saves);
    const inputs = reorgInputs(db);
    const reproposal = judgeReproposal(db, counts, signalsFor(counts, inputs), now);
    if (reproposal.judged) {
      const entry: ReorgEntry = {
        at: new Date(now).toISOString(),
        import_at: inputs.mark,
        list_set_change_id: inputs.list_set_change_id,
        subjects: counts.subjects,
        saves: counts.saves,
        outside: outsideBand(counts),
      };
      const kept = readHistory(db).filter((e) => !(e.import_at === entry.import_at && e.list_set_change_id === entry.list_set_change_id));
      writeMeta(db, HISTORY_KEY, { runs: [...kept, entry].slice(-HISTORY_KEPT) });
    }
    const previous = readDigest(db);
    const fig: ChangeFigures = {
      subjects: counts.subjects,
      saves: counts.saves,
      with_subject: counts.with_subject,
      no_fit: counts.no_fit.saves,
      unsure: counts.unsure.saves,
      not_yet_tagged: counts.not_yet_tagged,
    };
    const figures: Digest["changes"]["figures"] = {};
    const logged = { tags_stored: 0, tags_undone: 0, list_set: 0, list_changes: 0 };
    if (previous) {
      const before: ChangeFigures = {
        subjects: previous.subjects,
        saves: previous.saves,
        with_subject: previous.with_subject,
        no_fit: previous.no_fit.saves,
        unsure: previous.unsure.saves,
        not_yet_tagged: previous.not_yet_tagged,
      };
      for (const k of Object.keys(fig) as Array<keyof ChangeFigures>) {
        if (before[k] !== fig[k]) figures[k] = { before: before[k], after: fig[k] };
      }
      // Grouped so no action name reaches the text; any action this module does not
      // know (FEATURE-006's corrections and later ones) is a change to the list.
      const rows = db
        .prepare("SELECT action, COUNT(*) AS n FROM subject_changes WHERE changed_at > ? GROUP BY action")
        .all(Date.parse(previous.written_at)) as Array<{ action: string; n: number }>;
      for (const r of rows) {
        // A `tags_follow` row belongs to its correction (FEATURE-010): one merge is one change.
        if (r.action === "tags_follow") continue;
        if (r.action === "tag_batch") logged.tags_stored += r.n;
        else if (r.action === "tag_batch_undo") logged.tags_undone += r.n;
        else if (r.action === "list_set") logged.list_set += r.n;
        else logged.list_changes += r.n;
      }
    }
    const d: Omit<Digest, "text"> = {
      written_at: new Date(now).toISOString(),
      subjects: counts.subjects,
      subject_names: counts.per_subject.map((s) => s.name),
      saves: counts.saves,
      with_subject: counts.with_subject,
      through_topics: counts.through_topics,
      no_fit: counts.no_fit,
      unsure: counts.unsure,
      not_yet_tagged: counts.not_yet_tagged,
      largest: counts.largest,
      near_empty: counts.near_empty,
      size: policy,
      below_floor: subjectSizes(db, counts).filter((s) => s.size < policy.floor),
      round: roundSummary(db),
      test: listTest(db),
      reproposal,
      changes: { since: previous?.written_at ?? null, figures, logged },
      agent_tokens: opts.tokens,
      titles_viewed_at: titlesViewedAt(db),
    };
    out = { ...d, text: digestText(d, previous) };
    writeMeta(db, DIGEST_KEY, out);
  })();
  return out!;
}

// ---- option parsing and refusals --------------------------------------------------

// Same rule as `wholeNumber` in subject-trial.ts and subject-tagging.ts (each module
// keeps its own copy).
function wholeNumber(flag: string, v: string, min: number): number {
  const n = /^\d+$/.test(v.trim()) ? Number(v.trim()) : NaN;
  if (!Number.isSafeInteger(n) || n < min) {
    console.error(`${flag} must be a whole number of ${min} or more (got "${v}").`);
    process.exit(1);
  }
  return n;
}

function refuse(problems: Problem[], json: boolean | undefined, what: string, key: "shown" | "written", extra: Record<string, unknown> = {}): never {
  if (json) console.log(JSON.stringify({ [key]: false, problems, ...extra }, null, 2));
  else {
    console.error(`Refused; ${what} (${problems.length} problem${problems.length === 1 ? "" : "s"}):`);
    for (const p of problems) console.error(`  ${p.rule}: ${p.message}`);
  }
  process.exit(1);
}

function sizeLine(p: SizePolicy): string {
  return (
    `Size rules for ${p.saves} saves: each subject at least ${p.floor} saves (a set subject is kept down to ${p.keep_floor}); ` +
    `${p.band.low} to ${p.band.high} subjects; a subject above ${p.split_above} saves is reviewed for a split.`
  );
}

function roundLine(r: RoundSummary): string {
  if (r.state !== "done") return "Round after tagging: due (`pre-kompl subjects consolidate` once no save waits to be tagged)";
  const review = r.split_review ? `; split review of "${r.split_review.name}" (${r.split_review.saves}): ${r.split_review.state}` : "; no split review";
  return `Round after tagging: done ${when(r.at!)}: ${r.retired.length} retired${review}`;
}

function flagLine(r: Reproposal): string {
  if (r.flag === "set") return `New list at the next sync: requested since ${r.set_at ? when(r.set_at) : "an unknown date"} (${r.reasons.join("; ")}).`;
  if (!r.judged) return `New list at the next sync: not judged, because ${r.not_judged}.`;
  return "New list at the next sync: not requested.";
}

// ---- `pre-kompl subjects counts` ---------------------------------------------------

// Whether the count is outside the band now and at the judged sync before, so the agent
// sees one outside sync coming before it sets the flag.
function bandLine(c: CatalogCounts, p: SizePolicy, previous: ReorgEntry | null): string {
  const now = `${c.subjects} subjects, ${outsideBand(c) ? "outside" : "inside"} the band of ${p.band.low} to ${p.band.high} at this sync`;
  if (previous === null) return `Band: ${now}; no judged sync before it under this list.`;
  return `Band: ${now}; ${outsideBand(previous) ? "outside" : "inside"} at the judged sync before (${previous.subjects} subjects for ${previous.saves} saves).`;
}

// `pre-kompl subjects counts [--json]`
// Reads the whole catalog and records the flag when a signal fires (idempotent).
export function cmdSubjectsCounts(opts: { json?: boolean } = {}): void {
  const db = openDb(loadConfig().dbPath);
  let gate: Problem | null = null;
  let size: SizePolicy | null = null;
  type Res = { counts: CatalogCounts; signals: ReorgSignal[]; previous: ReorgEntry | null; reproposal: Reproposal; below: SubjectSize[]; round: RoundSummary };
  let res: Res | null = null;
  try {
    // The size values depend only on the catalog's size, so they are shown even before
    // a list is set: the agent needs the floor and band to propose one (AC-001).
    size = sizePolicy(catalogSaves(db));
    gate = tagGate(db);
    if (!gate) {
      db.transaction(() => {
        const counts = catalogCounts(db);
        const inputs = reorgInputs(db);
        const signals = signalsFor(counts, inputs);
        const below = subjectSizes(db, counts).filter((s) => s.size < size!.floor);
        res = { counts, signals, previous: inputs.previous, reproposal: judgeReproposal(db, counts, signals, Date.now()), below, round: roundSummary(db) };
      })();
    }
  } finally {
    db.close();
  }
  if (gate || !res) {
    if (!opts.json && size) console.log(sizeLine(size));
    return refuse(gate ? [gate] : [], opts.json, "no counts were shown", "shown", { size });
  }
  const { counts: c, signals, previous, reproposal, below, round } = res as Res;
  const sz = size!;
  if (opts.json) {
    console.log(JSON.stringify({ ...c, signals, reproposal, size: sz, below_floor: below, round }, null, 2));
    return;
  }
  console.log(`${c.saves} saves, ${c.subjects} subjects on the set list`);
  console.log(`  With a subject:   ${c.with_subject} (${c.through_topics} through topic words, ${c.tagged} tagged)`);
  console.log(`  No subject fits:  ${c.no_fit.saves} (${c.no_fit.percent}%)`);
  console.log(`  Unsure:           ${c.unsure.saves} (${c.unsure.percent}%)`);
  console.log(`  Not yet tagged:   ${c.not_yet_tagged}`);
  console.log(c.largest ? `Largest subject: "${c.largest.name}" ${c.largest.saves} saves (${c.largest.percent}% of all saves)` : "Largest subject: none (no subject has a save)");
  console.log(sizeLine(sz));
  console.log(`Below ${sz.floor} saves: ${below.length ? below.map((s) => `${s.name} (${s.size})`).join(", ") : "none"}`);
  console.log(roundLine(round));
  console.log(`Subjects with 0 or 1 save: ${c.near_empty.count} of ${c.near_empty.of} (${c.near_empty.percent}%)`);
  for (const s of c.near_empty.subjects) console.log(`  ${s.name} (${s.saves})`);
  console.log(bandLine(c, sz, previous));
  console.log(signals.length ? `Signals: ${signals.map((s) => s.text).join("; ")}` : "Signals: none");
  console.log(flagLine(reproposal));
}

// ---- `pre-kompl subjects digest` ---------------------------------------------------

// `pre-kompl subjects digest [--write] [--tokens <n>] [--json]`
// With --write: the end-of-run step. Without: prints the latest stored digest.
export function cmdSubjectsDigest(opts: { write?: boolean; tokens?: string; json?: boolean } = {}): void {
  if (!opts.write && opts.tokens !== undefined) {
    refuse([{ rule: "bad_shape", message: "--tokens is given only with --write: it belongs to the digest being written." }], opts.json, "nothing was shown", "shown");
  }
  if (opts.write) {
    const tokens = opts.tokens === undefined ? null : wholeNumber("--tokens", opts.tokens, 0);
    const db = openDb(loadConfig().dbPath);
    let gate: Problem | null = null;
    let d: Digest | null = null;
    try {
      // FR-49: a run ends only after the round under the newest list setting, so the
      // digest is never written over a list whose shape was not checked.
      gate = tagGate(db) ?? roundProblem(db);
      if (!gate) d = writeDigest(db, { tokens });
    } finally {
      db.close();
    }
    if (gate || !d) return refuse(gate ? [gate] : [], opts.json, "no digest was written", "written");
    const digest = d as Digest;
    if (opts.json) console.log(JSON.stringify({ written: true, digest }, null, 2));
    else for (const l of digest.text) console.log(l);
    return;
  }

  const db = openDb(loadConfig().dbPath);
  let problem: Problem | null = null;
  let d: Digest | null = null;
  try {
    problem = tagGate(db);
    if (!problem) {
      d = readDigest(db);
      if (!d) problem = { rule: "no_digest", message: "No digest is stored yet; one is written at the end of a run with `pre-kompl subjects digest --write`." };
    }
  } finally {
    db.close();
  }
  if (problem || !d) return refuse(problem ? [problem] : [], opts.json, "nothing was shown", "shown");
  const digest = d as Digest;
  if (opts.json) console.log(JSON.stringify(digest, null, 2));
  else for (const l of digest.text) console.log(l);
}
