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
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { openDb } from "../src/db.js";
import { saveSubjectStates, type SaveSubjectState } from "../src/subject-tagging.js";
import { norm } from "../src/subject-list.js";
import { cmp, FITS_NOTHING, insideTestFolder, readTestCatalog, TEST_FOLDER, type Problem } from "./test-catalog.js";

type State = SaveSubjectState["state"];

// The answer: a run subject id, NF, or null for none (not yet tagged).
const NF = "\u0000no subject fits";

interface Row { save: string; truth: string; state: State; answer: string | null }

export interface ScoreRecord {
  catalog: string;
  writer_model: string;
  agent: string | null;
  saves: number;
  planted_subjects: number;
  planted_sizes: Record<string, number>;
  run_subjects: number;
  not_yet_tagged: number;
  right: { count: number; percent: number };
  wrong: { count: number; percent: number };
  unsure: { count: number; percent: number };
  fit_nothing: { orphans: number; caught: number; percent: number | null };
  unsure_vs_other: {
    unsure_wrong: number; unsure: number; unsure_rate: number | null;
    other_wrong: number; other: number; other_rate: number | null;
    times: number | null; note: string | null;
  };
  tokens: { reported: number | null; per_100_saves: number | null };
  pass_line: {
    right_85: boolean; wrong_10: boolean; unsure_15: boolean; fit_nothing_half: boolean; unsure_2x: boolean;
    result: "pass" | "fail"; missed: string[]; note: string;
  };
  mapping: { run_to_planted: Record<string, string>; planted_to_run: Record<string, string | null> };
  mistakes: Array<{ save: string; answer: string | null; key: string; state: State }>;
  unsure_saves: Array<{ save: string; answer: string; key: string; correct: boolean }>;
}

const PASS_NOTE = "The pass mark applies to the synthetic catalogs only; a silver score is reported, never a pass rule.";

const pct = (n: number, of: number) => (of === 0 ? 0 : Math.round((n * 1000) / of) / 10);
const round2 = (x: number) => Math.round(x * 100) / 100;

export function scoreRun(
  catalogPath: string,
  keyPath: string,
  dbPath: string,
  opts: { agent: string | null; tokens: number | null }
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
  } finally {
    db.close();
  }
  if (problems.length) return { scored: false, problems };
  return { scored: true, record: score(rows, key.subjects.map((s) => s.name), names, catalogPath, key.writer_model, opts) };
}

function score(
  rows: Row[],
  planted: string[],
  names: Map<string, string>,
  catalogPath: string,
  writerModel: string,
  opts: { agent: string | null; tokens: number | null }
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

  // Whole counts, no float rounding (D-010). Unsure 2x needs unsure saves to have
  // pointed at something: U = 0 is not met; both rates 0 is met (0 >= 0).
  const lines = {
    right_85: right.length * 100 >= 85 * N,
    wrong_10: wrong.length * 100 <= 10 * N,
    unsure_15: U * 100 <= 15 * N,
    fit_nothing_half: orphans.length > 0 && caught * 2 >= orphans.length,
    unsure_2x: U > 0 && other > 0 && unsureWrong * other >= 2 * otherWrong * U,
  };
  const missed = Object.entries(lines).filter(([, met]) => !met).map(([k]) => k);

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
    tokens: { reported: opts.tokens, per_100_saves: opts.tokens === null || N === 0 ? null : Math.round((opts.tokens * 100) / N) },
    pass_line: { ...lines, result: missed.length ? "fail" : "pass", missed, note: PASS_NOTE },
    mapping: { run_to_planted: runToPlanted, planted_to_run: plantedToRun },
    mistakes: wrong.map((r) => ({ save: r.save, answer: shown(r.answer), key: r.truth, state: r.state })),
    unsure_saves: unsure.map((r) => ({ save: r.save, answer: shown(r.answer)!, key: r.truth, correct: correct(r) })),
  };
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
    `Right: ${fig(r.right)}`,
    `Wrong: ${fig(r.wrong)}`,
    `Unsure: ${fig(r.unsure)}`,
    `Not yet tagged (counted wrong): ${r.not_yet_tagged}`,
    `Fit-nothing caught: ${r.fit_nothing.caught} of ${r.fit_nothing.orphans}` +
      (r.fit_nothing.percent === null ? "" : ` (${r.fit_nothing.percent.toFixed(1)}%)`),
    `Unsure wrong: ${u.unsure_wrong} of ${u.unsure} (${rate(u.unsure_rate)})`,
    `Other wrong: ${u.other_wrong} of ${u.other} (${rate(u.other_rate)})`,
    `Unsure wrong times other: ${u.times === null ? `n/a (${u.note})` : u.times.toFixed(2)}`,
    `Tokens per 100 saves: ${r.tokens.per_100_saves === null ? "not reported" : `${r.tokens.per_100_saves} (of ${r.tokens.reported} reported)`}`,
    `Pass line: right >= 85% ${yes(p.right_85)}; wrong <= 10% ${yes(p.wrong_10)}; unsure <= 15% ${yes(p.unsure_15)}; ` +
      `fit-nothing >= half ${yes(p.fit_nothing_half)}; unsure >= 2x ${yes(p.unsure_2x)}`,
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
