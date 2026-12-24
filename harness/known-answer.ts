// The known-answer harness entry (FEATURE-015, D-010). Builder-only and not published:
// run it with `npx tsx --no-warnings harness/known-answer.ts <load|score|stability|silver> ...`.
// It is not a `pre-kompl` subcommand and stays out of the skill (FU-015).
import { readFileSync } from "node:fs";
import { Command } from "commander";
import { buildSilver, cmp, loadTestCatalog, type Problem } from "./test-catalog.js";
import { ari, formatScore, readTranscript, scoreRun, type RunTokens, type ScoreRecord } from "./score.js";

interface ScoreFlags {
  db: string; agent?: string; tokens?: string; transcript?: string; started?: string; ended?: string; concurrency?: string; json?: boolean;
}
const whole = (v: string) => (/^\d+$/.test(v.trim()) && Number.isSafeInteger(Number(v.trim())) ? Number(v.trim()) : null);
const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
const fix = (x: number | null, d: number) => (x === null ? null : Number(x.toFixed(d)));

// The product's refusal pattern: every problem by rule id, exit 1.
function refuse(problems: Problem[], json: boolean | undefined, what: string, key: string): never {
  if (json) console.log(JSON.stringify({ [key]: false, problems }, null, 2));
  else {
    console.error(`Refused; ${what} (${problems.length} problem${problems.length === 1 ? "" : "s"}):`);
    for (const p of problems) console.error(`  ${p.rule}: ${p.message}`);
  }
  process.exit(1);
}

const counts = (m: Record<string, number>) => Object.entries(m).map(([k, n]) => `${k} ${n}`).join(", ");

const program = new Command();
program
  .name("known-answer")
  .description("Builder-only known-answer harness: load a test catalog offline, score a subject run, build the silver check.");

program
  .command("load <catalog> <answer-key>")
  .description("Load a test catalog pair into a new scratch catalog under test-fixtures/, with no network call")
  .requiredOption("--db <path>", "the new scratch catalog (must not exist; inside test-fixtures/)")
  .option("--json", "output as JSON")
  .action((catalog: string, key: string, opts: { db: string; json?: boolean }) => {
    const r = loadTestCatalog(catalog, key, opts.db);
    if (!r.loaded) return refuse(r.problems, opts.json, "nothing was loaded", "loaded");
    if (opts.json) {
      console.log(JSON.stringify(r, null, 2));
      return;
    }
    console.log(`Loaded ${r.saves} saves into ${r.path} (no network call).`);
    console.log(`By source: ${counts(r.by_source)}`);
    console.log(`By link state: ${counts(r.by_link_state)}`);
    console.log(`Search rows: ${r.fts_rows}`);
  });

program
  .command("score <catalog> <answer-key>")
  .description("Score a finished subject run on a loaded scratch catalog against its answer key (read-only)")
  .requiredOption("--db <path>", "the scratch catalog the run tagged (inside test-fixtures/)")
  .option("--agent <label>", "who ran the subject chain, for the record")
  .option("--tokens <n>", "the run's total tokens as the agent reported them (input plus output)")
  .option("--transcript <file>", "the run's stream-json transcript (inside test-fixtures/); its result event gives tokens and cost")
  .option("--started <epoch s>", "when the run started, epoch seconds (with --ended)")
  .option("--ended <epoch s>", "when the run ended, epoch seconds (with --started)")
  .option("--concurrency <n>", "how many runs ran at once")
  .option("--json", "output the record as JSON")
  .action((catalog: string, key: string, opts: ScoreFlags) => {
    const problems: Problem[] = [];
    let tokens: RunTokens | null = null;
    if (opts.tokens !== undefined && opts.transcript !== undefined) {
      problems.push({ rule: "tokens_twice", message: "Give --tokens or --transcript, not both." });
    } else if (opts.tokens !== undefined) {
      const n = whole(opts.tokens);
      if (n === null) problems.push({ rule: "bad_tokens", message: `--tokens must be a whole number (got "${opts.tokens}").` });
      else tokens = { reported: n, source: "flag", cost_usd: null };
    } else if (opts.transcript !== undefined) {
      const t = readTranscript(opts.transcript);
      if ("rule" in t) problems.push(t);
      else tokens = t;
    }
    const started = opts.started === undefined ? null : whole(opts.started);
    const ended = opts.ended === undefined ? null : whole(opts.ended);
    if ((opts.started === undefined) !== (opts.ended === undefined)) {
      problems.push({ rule: "bad_time", message: "Give --started and --ended together, or neither." });
    } else if (opts.started !== undefined && (started === null || ended === null || ended < started)) {
      problems.push({ rule: "bad_time", message: `--started and --ended must be whole epoch seconds with ended >= started (got ${opts.started}, ${opts.ended}).` });
    }
    const concurrency = opts.concurrency === undefined ? null : whole(opts.concurrency);
    if (opts.concurrency !== undefined && !concurrency) {
      problems.push({ rule: "bad_concurrency", message: `--concurrency must be a whole number of at least 1 (got "${opts.concurrency}").` });
    }
    if (problems.length) return refuse(problems, opts.json, "nothing was scored", "scored");
    const timing = started === null && concurrency === null ? null : { started, ended, concurrency };
    const r = scoreRun(catalog, key, opts.db, { agent: opts.agent ?? null, tokens, timing });
    if (!r.scored) return refuse(r.problems, opts.json, "nothing was scored", "scored");
    console.log(opts.json ? JSON.stringify(r.record, null, 2) : formatScore(r.record));
  });

program
  .command("silver")
  .description("Build the silver test catalog from a catalog copy's GitHub saves with topics, topics hidden")
  .requiredOption("--from <path>", "the catalog copy (inside test-fixtures/; opened read-only)")
  .requiredOption("--out <dir>", "where to write catalog.json and answer-key.json (inside test-fixtures/)")
  .option("--json", "output as JSON")
  .action((opts: { from: string; out: string; json?: boolean }) => {
    const r = buildSilver(opts.from, opts.out);
    if (!r.built) return refuse(r.problems, opts.json, "nothing was written", "built");
    if (opts.json) {
      console.log(JSON.stringify(r, null, 2));
      return;
    }
    console.log(`Wrote the silver test catalog to ${r.out}: ${r.topic_saves} saves with topics (topics left out).`);
    console.log(`Key: ${r.mapped} mapped to a subject, ${r.fits_nothing} fit nothing, ${r.ties.length} ties broken by rule.`);
    console.log(`Subjects: ${r.subjects.join(", ")}`);
    console.log("The silver score is reported, never a pass rule.");
  });

program
  .command("stability <scores...>")
  .description("Compare repeated runs' score files (from score --json), grouped by catalog and agent label without its -<n>")
  .option("--json", "output as JSON")
  .action((files: string[], opts: { json?: boolean }) => {
    const problems: Problem[] = [];
    const recs: ScoreRecord[] = [];
    for (const file of files) {
      let r: ScoreRecord;
      try {
        r = JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
      } catch (e) {
        problems.push({ rule: "bad_shape", message: `${file} is not readable JSON: ${(e as Error).message}` });
        continue;
      }
      if (!Array.isArray(r.answers)) problems.push({ rule: "no_answers", message: `${file} has no answers; re-score the run with this harness.` });
      else if (!r.agent) problems.push({ rule: "no_agent_label", message: `${file} has no agent label, so it can't be grouped; re-score with --agent.` });
      else recs.push(r);
    }
    // One group is one model on one catalog: FEATURE-036 labels runs <catalog>-<model>-<n>.
    const groups = new Map<string, ScoreRecord[]>();
    for (const r of recs.sort((a, b) => cmp(a.agent!, b.agent!))) {
      const k = `${r.catalog}\u0000${r.agent!.replace(/-\d+$/, "")}`;
      groups.set(k, [...(groups.get(k) ?? []), r]);
    }
    for (const [k, rs] of groups) {
      const ids = (r: ScoreRecord) => r.answers.map((a) => a.save).sort().join(",");
      if (rs.some((r) => ids(r) !== ids(rs[0]))) problems.push({ rule: "different_saves", message: `The runs ${rs.map((r) => r.agent).join(", ")} (${k.split("\u0000")[1]}) hold different saves.` });
    }
    if (problems.length) return refuse(problems, opts.json, "nothing was compared", "compared");

    const report = [...groups].map(([k, rs]) => {
      // No subject fits and not yet tagged are one cluster, as rescore.mjs.
      const saves = rs[0].answers.map((a) => a.save).sort();
      const labels = rs.map((r) => {
        const m = new Map(r.answers.map((a) => [a.save, a.answer === null || a.answer === "FITS NOTHING" ? "\u0000none" : a.answer]));
        return saves.map((s) => m.get(s)!);
      });
      const pairs: Array<{ runs: [string, string]; ari: number }> = [];
      rs.forEach((a, i) => rs.forEach((b, j) => j > i && pairs.push({ runs: [a.agent!, b.agent!], ari: ari(labels[i], labels[j]) })));
      const toOthers = rs.map((r) => ({ run: r.agent!, mean: mean(pairs.filter((p) => p.runs.includes(r.agent!)).map((p) => p.ari)) }));
      // Unrounded means pick the medoid; a tie goes to the first label.
      const medoid = rs.length < 2 ? null : toOthers.reduce((best, x) => (x.mean! > best.mean! ? x : best)).run;
      const counts = rs.map((r) => r.run_subjects);
      // The lift pools the strict unsure counts (D-024), and needs 20 doubt saves to mean anything.
      const sum = (f: (r: ScoreRecord) => number) => rs.reduce((s, r) => s + f(r), 0);
      const [uw, u, ow, o] = [sum((r) => r.unsure_vs_other.unsure_wrong), sum((r) => r.unsure_vs_other.unsure), sum((r) => r.unsure_vs_other.other_wrong), sum((r) => r.unsure_vs_other.other)];
      const lift = u >= 20 && ow > 0 && u > 0 ? Number(((uw * o) / (ow * u)).toFixed(2)) : null;
      const tokens = rs.filter((r) => r.tokens?.reported != null).map((r) => r.tokens.reported!);
      const wall = rs.filter((r) => r.time?.wall_s != null).map((r) => r.time!.wall_s!);
      const per100 = rs.filter((r) => r.time?.per_100_saves_s != null).map((r) => r.time!.per_100_saves_s!);
      return {
        group: k.split("\u0000")[1], catalog: rs[0].catalog, runs: rs.map((r) => r.agent!),
        run_subjects: { per_run: Object.fromEntries(rs.map((r) => [r.agent!, r.run_subjects])), min: Math.min(...counts), max: Math.max(...counts), spread: Math.max(...counts) - Math.min(...counts) },
        pairwise_ari: pairs.map((p) => ({ runs: p.runs, ari: fix(p.ari, 4) })),
        mean_ari: fix(mean(pairs.map((p) => p.ari)), 2),
        mean_ari_to_others: rs.length < 2 ? null : Object.fromEntries([...toOthers].sort((a, b) => b.mean! - a.mean!).map((x) => [x.run, fix(x.mean, 2)])),
        medoid,
        note: rs.length < 2 ? "one run" : null,
        pooled_unsure_lift: { lift, unsure: u, note: lift === null ? (u < 20 ? "fewer than 20 unsure saves" : "a zero denominator") : null },
        mean_tokens: tokens.length ? Math.round(mean(tokens)!) : null,
        mean_wall_s: fix(mean(wall), 1),
        mean_per_100_saves_s: fix(mean(per100), 1),
      };
    });
    if (opts.json) return console.log(JSON.stringify(report, null, 2));
    for (const g of report) {
      console.log(`${g.group} (${g.runs.length} runs; ${g.catalog})`);
      console.log(`  Run subjects: ${Object.entries(g.run_subjects.per_run).map(([r, n]) => `${r} ${n}`).join(", ")} (spread ${g.run_subjects.spread})`);
      if (g.note) console.log(`  ARI and medoid: n/a (${g.note})`);
      else {
        console.log(`  Mean pairwise ARI: ${g.mean_ari!.toFixed(2)}; medoid ${g.medoid}`);
        console.log(`  Mean ARI to the others: ${Object.entries(g.mean_ari_to_others!).map(([r, x]) => `${r} ${x!.toFixed(2)}`).join(", ")}`);
      }
      const p = g.pooled_unsure_lift;
      console.log(`  Pooled unsure lift: ${p.lift === null ? `n/a (${p.note})` : p.lift.toFixed(2)} (${p.unsure} unsure)`);
      console.log(`  Mean tokens: ${g.mean_tokens ?? "not reported"}; mean wall: ${g.mean_wall_s === null ? "not reported" : `${g.mean_wall_s} s (${g.mean_per_100_saves_s} per 100 saves)`}`);
    }
  });

program.parse();
