// The known-answer harness entry (FEATURE-015, D-010). Builder-only and not published:
// run it with `npx tsx --no-warnings harness/known-answer.ts <load|score|silver> ...`.
// It is not a `pre-kompl` subcommand and stays out of the skill (FU-015).
import { Command } from "commander";
import { buildSilver, loadTestCatalog, type Problem } from "./test-catalog.js";
import { formatScore, scoreRun } from "./score.js";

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
  .option("--json", "output the record as JSON")
  .action((catalog: string, key: string, opts: { db: string; agent?: string; tokens?: string; json?: boolean }) => {
    let tokens: number | null = null;
    if (opts.tokens !== undefined) {
      tokens = /^\d+$/.test(opts.tokens.trim()) ? Number(opts.tokens.trim()) : NaN;
      if (!Number.isSafeInteger(tokens)) {
        return refuse([{ rule: "bad_tokens", message: `--tokens must be a whole number (got "${opts.tokens}").` }], opts.json, "nothing was scored", "scored");
      }
    }
    const r = scoreRun(catalog, key, opts.db, { agent: opts.agent ?? null, tokens });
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

program.parse();
