// Scoring a finished subject run against its answer key (FEATURE-015; PRD Amendment 2
// Change 2 items 5 and 6, FR-47, NFR-9; method v3 Part B; D-010). Read-only: the
// catalog is opened read-only and no file is written.
//
// The definitions below are judgement calls the owner reads at FEATURE-016 (plan
// assumptions A5 to A7), so they are written out once, here and in harness/README.md:
// - the run's answer is FEATURE-008's stored state, never re-derived; an unsure save's
//   answer is the checked subject it kept, or "no subject fits" when it kept none;
// - the mapping runs both ways over every save answered with a run subject, unsure
//   saves included, so an over-broad list and an over-split list both lose points;
// - a save not yet tagged counts as wrong, so a run that stopped early loses points;
// - "caught" means stored as no subject fits; an unsure save is not caught.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { openDb } from "../src/db.js";
import { saveSubjectStates, type SaveSubjectState } from "../src/subject-tagging.js";
import { norm } from "../src/subject-list.js";
import { cmp, FITS_NOTHING, insideTestFolder, readTestCatalog, TEST_FOLDER, type ExtraGroup, type Granularity, type Problem } from "./test-catalog.js";

type State = SaveSubjectState["state"];

// The answer: a run subject id, NF, or null for none (not yet tagged).
const NF = "\u0000no subject fits";

interface Row { save: string; truth: string; state: State; answer: string | null }

// --started and --ended are epoch seconds; the phases are the catalog's own epoch-ms stamps.
export interface RunTiming { started: number | null; ended: number | null; concurrency: number | null }
export interface RunTokens { reported: number; source: "flag" | "transcript"; cost_usd: number | null }
interface Phases { list_set: number | null; last_tag_batch: number | null }
export interface ScoreOpts { agent: string | null; tokens: RunTokens | null; timing: RunTiming | null }
interface KeyShape { granularity: Granularity | null; extras: ExtraGroup[]; phases: Phases }

const SHAPE_CLASSES = ["match", "clean_child", "declared_merge", "undeclared_merge", "fn_extra", "small", "mixed"] as const;
type ShapeClass = (typeof SHAPE_CLASSES)[number];
type Fig = { count: number; percent: number };

export interface ScoreRecord {
  catalog: string;
  writer_model: string;
  agent: string | null;
  saves: number;
  planted_subjects: number;
  planted_sizes: Record<string, number>;
  run_subjects: number;
  not_yet_tagged: number;
  right: Fig;
  wrong: Fig;
  unsure: Fig;
  fit_nothing: { orphans: number; caught: number; percent: number | null };
  unsure_vs_other: {
    unsure_wrong: number; unsure: number; unsure_rate: number | null;
    other_wrong: number; other: number; other_rate: number | null;
    times: number | null; note: string | null;
  };
  fair: { right: Fig; wrong: Fig; unsure: Fig; fit_nothing: { orphans: number; caught: number; percent: number | null } };
  granularity: Granularity | null;
  shape: Array<{
    subject: string; saves: number; top: string | null; top_share: number | null;
    second: string | null; top_two_share: number | null; class: ShapeClass; acceptable?: boolean;
  }>;
  shape_counts: Record<ShapeClass, number>;
  bcubed_f: number;
  vi: { over_split: number; over_merge: number };
  tokens: { reported: number | null; per_100_saves: number | null; source: "flag" | "transcript" | null };
  cost_usd: number | null;
  time: {
    wall_s: number | null; per_100_saves_s: number | null; list_building_s: number | null; tagging_s: number | null;
    after_tagging_s: number | null; concurrency: number | null;
  } | null;
  pass_line: {
    fair_right_85: boolean; fair_wrong_10: boolean; unsure_15: boolean; fit_nothing_half: boolean;
    result: "pass" | "fail"; missed: string[]; note: string;
  };
  mapping: { run_to_planted: Record<string, string>; planted_to_run: Record<string, string | null> };
  mistakes: Array<{ save: string; answer: string | null; key: string; state: State }>;
  unsure_saves: Array<{ save: string; answer: string; key: string; correct: boolean }>;
  answers: Array<{ save: string; answer: string | null }>;
}

const PASS_NOTE =
  "The pass mark applies to the synthetic catalogs only; a silver score is reported, never a pass rule. Strict is reported beside fair (D-024).";

const pct = (n: number, of: number) => (of === 0 ? 0 : Math.round((n * 1000) / of) / 10);
const round2 = (x: number) => Math.round(x * 100) / 100;

export function scoreRun(
  catalogPath: string,
  keyPath: string,
  dbPath: string,
  opts: ScoreOpts
): { scored: true; record: ScoreRecord } | { scored: false; problems: Problem[] } {
  // Scratch catalogs only: the scorer has no reason to open a real one.
  if (!insideTestFolder(dbPath)) {
    return { scored: false, problems: [{ rule: "outside_test_folder", message: `--db ${resolve(dbPath)} is not inside ${TEST_FOLDER}; the scorer reads scratch catalogs only.` }] };
  }
  const read = readTestCatalog(catalogPath, keyPath);
  if (read.problems.length) return { scored: false, problems: read.problems };
  const key = read.key!;
  if (!existsSync(dbPath)) return { scored: false, problems: [{ rule: "no_catalog", message: `There is no catalog at ${resolve(dbPath)}.` }] };

  const problems: Problem[] = [];
  const rows: Row[] = [];
  const names = new Map<string, string>();
  const phases: Phases = { list_set: null, last_tag_batch: null };
  const db = openDb(dbPath, { readonly: true });
  try {
    // items.url_as_saved is the save's own address, a product column, so the load
    // stores nothing extra to find a save again.
    const find = db.prepare("SELECT instance_id FROM items WHERE url_as_saved = ? AND instance_id IS NOT NULL LIMIT 1");
    const instanceOf = new Map<string, string>();
    for (const s of read.saves) {
      const r = find.get(s.url) as { instance_id: string } | undefined;
      if (!r) problems.push({ rule: "save_not_loaded", message: `Save ${s.id} (${s.url}) is not in this catalog.` });
      else instanceOf.set(s.id, r.instance_id);
    }
    const known = new Set(instanceOf.values());
    const extra = (db.prepare("SELECT id FROM instances ORDER BY id").all() as Array<{ id: string }>).filter((r) => !known.has(r.id));
    if (extra.length) {
      problems.push({
        rule: "extra_saves",
        message: `The catalog holds ${extra.length} save${extra.length === 1 ? "" : "s"} that ${extra.length === 1 ? "is" : "are"} not in the test catalog (for example ${extra.slice(0, 3).map((r) => r.id).join(", ")}); it is the wrong catalog.`,
      });
    }
    let states: Map<string, SaveSubjectState> = new Map();
    try {
      states = saveSubjectStates(db);
      for (const s of db.prepare("SELECT id, name FROM subjects").all() as Array<{ id: string; name: string }>) names.set(s.id, s.name);
    } catch (e) {
      problems.push({ rule: "no_subject_run", message: `The catalog has no subject tables, so no run to score (${(e as Error).message}).` });
    }
    const covered: string[] = [];
    for (const s of read.saves) {
      const inst = instanceOf.get(s.id);
      if (!inst || !states.size) continue;
      const st = states.get(inst)!;
      // Harness catalogs carry no topic words, so a covered save means the catalog
      // was not loaded by the harness.
      if (st.state === "topic") covered.push(s.id);
      const answer =
        st.state === "subject" ? st.subject_id
        : st.state === "no_fit" ? NF
        : st.state === "unsure" ? st.subject_id ?? NF
        : null;
      rows.push({ save: s.id, truth: s.truth, state: st.state, answer });
    }
    if (covered.length) {
      problems.push({ rule: "topic_covered_saves", message: `Saves ${covered.join(", ")} have a subject through topic words; harness catalogs carry none, so this catalog was not loaded by the harness.` });
    }
    // The phase stamps the product already writes. A consolidation phase has no action
    // name yet (FEATURE-032), so any re-tags it makes would count as tagging.
    try {
      const at = (sql: string) => (db.prepare(sql).get() as { t: number | null } | undefined)?.t ?? null;
      phases.list_set = at("SELECT MIN(changed_at) t FROM subject_changes WHERE action = 'list_set'");
      phases.last_tag_batch = at("SELECT MAX(changed_at) t FROM subject_changes WHERE action = 'tag_batch'");
    } catch {
      // No subject tables: no_subject_run already refuses the score.
    }
  } finally {
    db.close();
  }
  if (problems.length) return { scored: false, problems };
  const shape: KeyShape = { granularity: key.granularity ?? null, extras: key.acceptable_extra_groups ?? [], phases };
  return { scored: true, record: score(rows, key.subjects.map((s) => s.name), names, catalogPath, key.writer_model, opts, shape) };
}

// The run's tokens and cost from a `claude -p --output-format stream-json` transcript.
// A session that ends a turn while a subagent runs, then resumes, writes a second result
// event (rerun2 dev-sonnet-2 and nondev-sonnet-2). Each event's `usage` covers only its
// own segment and leaves out subagent tokens, while `modelUsage` and `total_cost_usd` are
// cumulative on every event; so the total is the last event's `modelUsage` summed over
// models, and the summed `usage` of every event only when `modelUsage` is missing.
export function readTranscript(path: string): RunTokens | Problem {
  if (!insideTestFolder(path)) return { rule: "outside_test_folder", message: `--transcript ${resolve(path)} is not inside ${TEST_FOLDER}.` };
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch (e) {
    return { rule: "no_transcript", message: `--transcript ${resolve(path)} can't be read: ${(e as Error).message}` };
  }
  type Usage = Record<string, unknown>;
  const events: Array<{ usage?: Usage; modelUsage?: Record<string, Usage>; total_cost_usd?: unknown }> = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.includes('"result"')) continue;
    try {
      const o = JSON.parse(line);
      if (o && o.type === "result") events.push(o);
    } catch {
      // The stream may hold lines that are not JSON.
    }
  }
  const last = events.at(-1);
  if (!last || !events.some((e) => e.usage || e.modelUsage)) return { rule: "no_result_event", message: `--transcript ${resolve(path)} has no result event with usage; give the run's total with --tokens instead.` };
  const add = (u: Usage | undefined, keys: string[]) => keys.reduce((s, k) => s + (Number(u?.[k]) || 0), 0);
  const reported = last.modelUsage
    ? Object.values(last.modelUsage).reduce((s, m) => s + add(m, ["inputTokens", "outputTokens", "cacheReadInputTokens", "cacheCreationInputTokens"]), 0)
    : events.reduce((s, e) => s + add(e.usage, ["input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens"]), 0);
  return { reported, source: "transcript", cost_usd: typeof last.total_cost_usd === "number" ? round2(last.total_cost_usd) : null };
}

function score(
  rows: Row[],
  planted: string[],
  names: Map<string, string>,
  catalogPath: string,
  writerModel: string,
  opts: ScoreOpts,
  ks: KeyShape
): ScoreRecord {
  const N = rows.length;
  const isRun = (a: string | null): a is string => a !== null && a !== NF;
  const answered = rows.filter((r) => isRun(r.answer));
  const runIds = [...new Set(answered.map((r) => r.answer as string))];
  const nameOf = (id: string) => names.get(id) ?? id;
  const byName = (a: string, b: string) => cmp(norm(nameOf(a)), norm(nameOf(b))) || cmp(a, b);

  // Forward, f(A): the key value held by most of A's saves. A tie goes to the value
  // listed first in the key's subjects, with FITS NOTHING last.
  const order = (t: string) => (t === FITS_NOTHING ? planted.length : planted.indexOf(t));
  const f = new Map<string, string>();
  for (const a of runIds) {
    const n = new Map<string, number>();
    for (const r of answered) if (r.answer === a) n.set(r.truth, (n.get(r.truth) ?? 0) + 1);
    f.set(a, [...n.entries()].sort((x, y) => y[1] - x[1] || order(x[0]) - order(y[0]))[0][0]);
  }
  // Backward, g(T): the run subject answered for most of T's saves. A tie goes to the
  // run subject first by name, then by id; none when no save of T got a subject.
  const g = new Map<string, string | null>();
  for (const t of planted) {
    const n = new Map<string, number>();
    for (const r of answered) if (r.truth === t) n.set(r.answer!, (n.get(r.answer!) ?? 0) + 1);
    const best = [...n.entries()].sort((x, y) => y[1] - x[1] || byName(x[0], y[0]))[0];
    g.set(t, best ? best[0] : null);
  }
  const correct = (r: Row) =>
    r.truth === FITS_NOTHING ? r.answer === NF : isRun(r.answer) && f.get(r.answer) === r.truth && g.get(r.truth) === r.answer;

  // The partition: unsure by state; right only for stored subject or no-fit answers
  // that are correct; wrong is everything else, untagged saves included.
  const unsure = rows.filter((r) => r.state === "unsure");
  const right = rows.filter((r) => (r.state === "subject" || r.state === "no_fit") && correct(r));
  const wrong = rows.filter((r) => r.state !== "unsure" && !((r.state === "subject" || r.state === "no_fit") && correct(r)));
  const U = unsure.length;
  const other = N - U;
  const unsureWrong = unsure.filter((r) => !correct(r)).length;
  const otherWrong = wrong.length;

  const orphans = rows.filter((r) => r.truth === FITS_NOTHING);
  const caught = orphans.filter((r) => r.state === "no_fit").length;

  // How many times more often unsure saves are wrong. Zero denominators give a reading,
  // never a made-up number.
  let times: number | null = null;
  let note: string | null = null;
  if (U === 0) note = "no unsure saves";
  else if (other === 0) note = "no other saves";
  else if (otherWrong === 0) note = unsureWrong > 0 ? "unsure wrong, no other save wrong" : "nothing wrong";
  else times = round2((unsureWrong * other) / (otherWrong * U));

  // ---- the fair score (FEATURE-031, D-024; method-v4-plan 5.1) ----
  // Each run subject's make-up over its sure saves only, as fair.mjs: an unsure save
  // was not committed to, so it neither earns nor costs a subject its purity.
  const gran = ks.granularity;
  const min = gran?.min_subject_saves ?? 5; // 5 = 3% of 150; only the shape classes and extras use it without granularity
  const pairs = new Set((gran?.declared_merges ?? []).map((p) => p.map(norm).sort().join("\u0000")));
  const planted1 = (t: string | null): t is string => t !== null && t !== FITS_NOTHING;
  const info = new Map<string, { n: number; t1: string | null; c1: number; t2: string | null; p1: number; p12: number; declared: boolean; fnSaves: Set<string> }>();
  for (const a of runIds) {
    const sure = rows.filter((r) => r.state === "subject" && r.answer === a);
    const c = new Map<string, number>();
    for (const r of sure) c.set(r.truth, (c.get(r.truth) ?? 0) + 1);
    const top = [...c.entries()].sort((x, y) => y[1] - x[1] || order(x[0]) - order(y[0]));
    const n = sure.length;
    const [t1, c1] = top[0] ?? [null, 0];
    const [t2, c2] = top[1] ?? [null, 0];
    // Only pairs the key declares may merge: an undeclared merge stays wrong in both scores.
    const declared = planted1(t1) && planted1(t2) && pairs.has([norm(t1), norm(t2)].sort().join("\u0000"));
    const fnSaves = new Set(sure.filter((r) => r.truth === FITS_NOTHING).map((r) => r.save));
    info.set(a, { n, t1, c1, t2, p1: n ? c1 / n : 0, p12: n ? (c1 + c2) / n : 0, declared, fnSaves });
  }
  // An extra subject is fair only when it is 90% fits-nothing saves, big enough, and
  // holds most (80%) of a group the key lists, so a run can't invent its own excuse.
  const acceptable = (a: string) => {
    const i = info.get(a)!;
    return i.t1 === FITS_NOTHING && i.p1 >= 0.9 && i.n >= min &&
      ks.extras.some((g) => g.saves.filter((s) => i.fnSaves.has(s)).length * 10 >= 8 * g.saves.length);
  };
  // Counted per save, as fair.mjs: a pure subject holding one stray save of its declared
  // partner still counts that stray right (method-v4-plan section 9's figures).
  const fairOk = (r: Row) => {
    if (r.state !== "subject" && r.state !== "no_fit") return false;
    if (correct(r)) return true;
    if (r.state !== "subject" || !isRun(r.answer)) return false;
    const i = info.get(r.answer)!;
    // 90% purity: a clean part of one planted subject is a finer list, not a mistake.
    if (gran?.tolerate_clean_splits && planted1(i.t1) && r.truth === i.t1 && i.p1 >= 0.9 && i.n >= min) return true;
    if (i.declared && i.p12 >= 0.9 && (r.truth === i.t1 || r.truth === i.t2)) return true;
    return r.truth === FITS_NOTHING && acceptable(r.answer);
  };
  const fairRight = rows.filter(fairOk);
  const fairWrong = N - fairRight.length - U;
  const fairCaught = caught + fairRight.filter((r) => r.truth === FITS_NOTHING && r.state === "subject").length;

  // The shape of each run subject: the first class that matches wins.
  const shapeOf = (a: string): ShapeClass => {
    const i = info.get(a)!;
    if (i.t1 === FITS_NOTHING && i.p1 >= 0.5) return "fn_extra";
    if (i.n < min) return "small";
    if (i.declared && i.p1 < 0.9 && i.p12 >= 0.9) return "declared_merge";
    if (planted1(i.t2) && i.p1 < 0.9 && i.n - i.c1 >= 3) return "undeclared_merge";
    if (i.t1 !== null && g.get(i.t1) === a && f.get(a) === i.t1) return "match";
    return i.p1 >= 0.9 ? "clean_child" : "mixed";
  };
  const shape = [...runIds].sort(byName).map((a) => {
    const i = info.get(a)!;
    const cls = shapeOf(a);
    return {
      subject: nameOf(a), saves: i.n, top: i.t1, top_share: i.n ? round2(i.p1) : null, second: i.t2,
      top_two_share: i.n ? round2(i.p12) : null, class: cls, ...(cls === "fn_extra" ? { acceptable: acceptable(a) } : {}),
    };
  });
  const shapeCounts = Object.fromEntries(SHAPE_CLASSES.map((c) => [c, shape.filter((s) => s.class === c).length])) as Record<ShapeClass, number>;

  // B-cubed and VI as rescore.mjs: a run subject (unsure included) is a cluster; no-fit,
  // untagged and fits-nothing key saves are singletons in B-cubed, one label in VI.
  const C = rows.map((r, i) => (isRun(r.answer) ? `r:${r.answer}` : `s:${i}`));
  const K = rows.map((r, i) => (r.truth !== FITS_NOTHING ? `k:${r.truth}` : `s:${i}`));
  let P = 0;
  let Rc = 0;
  for (let i = 0; i < N; i++) {
    let c = 0, ck = 0, k = 0, kc = 0;
    for (let j = 0; j < N; j++) {
      if (C[j] === C[i]) { c++; if (K[j] === K[i]) ck++; }
      if (K[j] === K[i]) { k++; if (C[j] === C[i]) kc++; }
    }
    P += ck / c;
    Rc += kc / k;
  }
  const bcubed = N && P + Rc ? (200 * (P / N) * (Rc / N)) / (P / N + Rc / N) : 0;
  const ans = rows.map((r) => (isRun(r.answer) ? r.answer : NF));
  const truths = rows.map((r) => r.truth);

  // Whole counts, no float rounding (D-010). Pass line v2 judges the fair figures and
  // drops unsure_2x: the unsure lift is a reported figure, pooled in `stability` (FU-026).
  const lines = {
    fair_right_85: fairRight.length * 100 >= 85 * N,
    fair_wrong_10: fairWrong * 100 <= 10 * N,
    unsure_15: U * 100 <= 15 * N,
    fit_nothing_half: orphans.length > 0 && fairCaught * 2 >= orphans.length,
  };
  const missed = Object.entries(lines).filter(([, met]) => !met).map(([k]) => k);

  const t = opts.timing;
  const ph = ks.phases;
  const ms = (s: number | null) => (s === null ? null : s * 1000);
  const secs = (a: number | null, b: number | null) => (a === null || b === null ? null : Math.round((b - a) / 1000));
  const wall = t && t.started !== null && t.ended !== null ? t.ended - t.started : null;
  // A `--from` replay copies a list set (and maybe its batches) before the run started,
  // so a phase whose starting stamp is before `--started` was not this run's work
  // (week-03 reviewer run 03 finding 3): it is null, not a negative figure.
  const before = (stamp: number | null) => !!t && t.started !== null && stamp !== null && stamp < t.started * 1000;
  const time = !t || (t.started === null && t.ended === null && t.concurrency === null) ? null : {
    wall_s: wall,
    per_100_saves_s: wall === null || N === 0 ? null : Math.round((wall * 100) / N),
    list_building_s: before(ph.list_set) ? null : secs(ms(t.started), ph.list_set),
    tagging_s: before(ph.list_set) ? null : secs(ph.list_set, ph.last_tag_batch),
    after_tagging_s: before(ph.last_tag_batch) ? null : secs(ph.last_tag_batch, ms(t.ended)),
    concurrency: t.concurrency,
  };
  const tokens = opts.tokens?.reported ?? null;

  const shown = (a: string | null) => (a === null ? null : a === NF ? FITS_NOTHING : nameOf(a));
  const sizes: Record<string, number> = {};
  for (const t of [...planted, FITS_NOTHING]) sizes[t] = rows.filter((r) => r.truth === t).length;
  const runToPlanted: Record<string, string> = {};
  for (const a of [...runIds].sort(byName)) runToPlanted[nameOf(a)] = f.get(a)!;
  const plantedToRun: Record<string, string | null> = {};
  for (const t of planted) plantedToRun[t] = shown(g.get(t) ?? null);

  return {
    catalog: resolve(catalogPath),
    writer_model: writerModel,
    agent: opts.agent,
    saves: N,
    planted_subjects: planted.length,
    planted_sizes: sizes,
    run_subjects: runIds.length,
    not_yet_tagged: rows.filter((r) => r.state === "untagged").length,
    right: { count: right.length, percent: pct(right.length, N) },
    wrong: { count: wrong.length, percent: pct(wrong.length, N) },
    unsure: { count: U, percent: pct(U, N) },
    fit_nothing: { orphans: orphans.length, caught, percent: orphans.length ? pct(caught, orphans.length) : null },
    unsure_vs_other: {
      unsure_wrong: unsureWrong, unsure: U, unsure_rate: U ? round2(unsureWrong / U) : null,
      other_wrong: otherWrong, other, other_rate: other ? round2(otherWrong / other) : null,
      times, note,
    },
    fair: {
      right: { count: fairRight.length, percent: pct(fairRight.length, N) },
      wrong: { count: fairWrong, percent: pct(fairWrong, N) },
      unsure: { count: U, percent: pct(U, N) },
      fit_nothing: { orphans: orphans.length, caught: fairCaught, percent: orphans.length ? pct(fairCaught, orphans.length) : null },
    },
    granularity: gran,
    shape,
    shape_counts: shapeCounts,
    bcubed_f: Number(bcubed.toFixed(1)),
    vi: { over_split: Number(condH(ans, truths).toFixed(3)), over_merge: Number(condH(truths, ans).toFixed(3)) },
    tokens: {
      reported: tokens, per_100_saves: tokens === null || N === 0 ? null : Math.round((tokens * 100) / N), source: opts.tokens?.source ?? null,
    },
    cost_usd: opts.tokens?.cost_usd ?? null,
    time,
    pass_line: { ...lines, result: missed.length ? "fail" : "pass", missed, note: PASS_NOTE },
    mapping: { run_to_planted: runToPlanted, planted_to_run: plantedToRun },
    mistakes: wrong.map((r) => ({ save: r.save, answer: shown(r.answer), key: r.truth, state: r.state })),
    unsure_saves: unsure.map((r) => ({ save: r.save, answer: shown(r.answer)!, key: r.truth, correct: correct(r) })),
    answers: rows.map((r) => ({ save: r.save, answer: shown(r.answer) })),
  };
}

// H(cond | given) in bits: over-split is H(run | key), over-merge is H(key | run).
function condH(cond: string[], given: string[]): number {
  const joint = new Map<string, number>();
  const g = new Map<string, number>();
  cond.forEach((c, i) => {
    const k = `${given[i]}\u0001${c}`;
    joint.set(k, (joint.get(k) ?? 0) + 1);
    g.set(given[i], (g.get(given[i]) ?? 0) + 1);
  });
  let h = 0;
  for (const [k, c] of joint) h -= (c / cond.length) * Math.log2(c / g.get(k.split("\u0001")[0])!);
  return h;
}

// Adjusted Rand index of two labelings of the same saves (rescore.mjs `ari`).
export function ari(a: string[], b: string[]): number {
  const c2 = (x: number) => (x * (x - 1)) / 2;
  const tally = (keys: string[]) => keys.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>());
  const sum = (m: Map<string, number>) => [...m.values()].reduce((s, x) => s + c2(x), 0);
  const s = sum(tally(a.map((x, i) => `${x}\u0001${b[i]}`)));
  const sa = sum(tally(a));
  const sb = sum(tally(b));
  const e = (sa * sb) / c2(a.length);
  const m = (sa + sb) / 2;
  return m === e ? 1 : (s - e) / (m - e);
}

export function formatScore(r: ScoreRecord): string {
  const fig = (c: { count: number; percent: number }) => `${c.count} (${c.percent.toFixed(1)}%)`;
  const rate = (x: number | null) => (x === null ? "n/a" : x.toFixed(2));
  const u = r.unsure_vs_other;
  const p = r.pass_line;
  const yes = (b: boolean) => (b ? "met" : "missed");
  const out = [
    `Catalog: ${r.catalog} (key by ${r.writer_model})`,
    `Agent: ${r.agent ?? "not given"}`,
    `Saves: ${r.saves}; planted subjects: ${r.planted_subjects}; run subjects used: ${r.run_subjects}`,
    `Strict right: ${fig(r.right)}`,
    `Strict wrong: ${fig(r.wrong)}`,
    `Strict unsure: ${fig(r.unsure)}`,
    `Not yet tagged (counted wrong): ${r.not_yet_tagged}`,
    `Strict fit-nothing caught: ${r.fit_nothing.caught} of ${r.fit_nothing.orphans}` +
      (r.fit_nothing.percent === null ? "" : ` (${r.fit_nothing.percent.toFixed(1)}%)`),
    `Fair right: ${fig(r.fair.right)}; fair wrong: ${fig(r.fair.wrong)}; fair unsure: ${fig(r.fair.unsure)}; ` +
      `fair fit-nothing caught: ${r.fair.fit_nothing.caught} of ${r.fair.fit_nothing.orphans}`,
    `Key granularity: ${r.granularity ? `min ${r.granularity.min_subject_saves} saves, clean splits ${r.granularity.tolerate_clean_splits ? "tolerated" : "not tolerated"}, ${r.granularity.declared_merges.length} declared merges` : "none (fair = strict)"}`,
    `Shape classes: ${Object.entries(r.shape_counts).map(([c, n]) => `${c} ${n}`).join(", ")}`,
    ...r.shape.map((s) => `  ${s.subject}: ${s.class}${s.acceptable === undefined ? "" : s.acceptable ? " (acceptable)" : " (not listed)"}, ` +
      `${s.saves} sure saves, top ${s.top ?? "none"} ${s.top_share ?? "-"}, top two ${s.top_two_share ?? "-"}`),
    `B-cubed F: ${r.bcubed_f.toFixed(1)}; over-split ${r.vi.over_split.toFixed(3)}; over-merge ${r.vi.over_merge.toFixed(3)}`,
    `Unsure wrong: ${u.unsure_wrong} of ${u.unsure} (${rate(u.unsure_rate)})`,
    `Other wrong: ${u.other_wrong} of ${u.other} (${rate(u.other_rate)})`,
    `Unsure wrong times other: ${u.times === null ? `n/a (${u.note})` : u.times.toFixed(2)}`,
    `Tokens per 100 saves: ${r.tokens.per_100_saves === null ? "not reported" : `${r.tokens.per_100_saves} (of ${r.tokens.reported} from the ${r.tokens.source})`}` +
      (r.cost_usd === null ? "" : `; cost $${r.cost_usd.toFixed(2)}`),
    ...(r.time ? [`Time: wall ${r.time.wall_s ?? "-"} s (${r.time.per_100_saves_s ?? "-"} per 100 saves); list building ${r.time.list_building_s ?? "-"} s, ` +
      `tagging ${r.time.tagging_s ?? "-"} s, after tagging ${r.time.after_tagging_s ?? "-"} s; concurrency ${r.time.concurrency ?? "not given"}`] : []),
    `Pass line: fair right >= 85% ${yes(p.fair_right_85)}; fair wrong <= 10% ${yes(p.fair_wrong_10)}; unsure <= 15% ${yes(p.unsure_15)}; ` +
      `fair fit-nothing >= half ${yes(p.fit_nothing_half)}`,
    `Result: ${p.result}${p.missed.length ? ` (missed: ${p.missed.join(", ")})` : ""}`,
    p.note,
    "Mapping, run subject -> planted:",
    ...Object.entries(r.mapping.run_to_planted).map(([a, t]) => `  ${a} -> ${t}`),
    "Mapping, planted -> run subject:",
    ...Object.entries(r.mapping.planted_to_run).map(([t, a]) => `  ${t} -> ${a ?? "none"}`),
  ];
  if (r.mistakes.length) {
    out.push("Wrong saves:");
    for (const m of r.mistakes) out.push(`  ${m.save}: ${m.state}, answer ${m.answer ?? "none"}, key ${m.key}`);
  }
  if (r.unsure_saves.length) {
    out.push("Unsure saves:");
    for (const m of r.unsure_saves) out.push(`  ${m.save}: kept ${m.answer}, key ${m.key}, ${m.correct ? "would be right" : "would be wrong"}`);
  }
  return out.join("\n");
}
