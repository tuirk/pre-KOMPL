#!/usr/bin/env node
import { Command } from "commander";
import { cmdIngest, cmdStatus, cmdErrors, cmdPartials, cmdReclassify, cmdSearch, cmdRebuildFts, cmdSql } from "./commands.js";
import { installSkill } from "./skill-install.js";
import { cmdKinds } from "./kinds.js";
import { cmdSubjectsGather } from "./subject-gather.js";
import { cmdSubjectsSample, cmdSubjectsSummaries, cmdSubjectsTitles } from "./subject-sample.js";
import { cmdSubjectsPropose, cmdSubjectsList } from "./subject-list.js";
import { cmdSubjectsTrial, cmdSubjectsTrialTags, cmdSubjectsSingleRun, cmdSubjectsSet } from "./subject-trial.js";
import { cmdSubjectsQueue, cmdSubjectsTag, cmdSubjectsUndoBatch, cmdSubjectsReview } from "./subject-tagging.js";
import { cmdSubjectsChange, cmdSubjectsLog, cmdSubjectsUndo } from "./subject-corrections.js";
import { cmdSubjectsCounts, cmdSubjectsDigest } from "./subject-digest.js";
import { cmdSubjectsConsolidate } from "./subject-shape.js";
import { cmdSubjectsNewWords } from "./subject-import.js";
import { cmdSubjectsAddWished, cmdSubjectsUpkeep, cmdSubjectsWishes } from "./subject-upkeep.js";

const program = new Command();
program
  .name("pre-kompl")
  .description("Lightweight catalog for saved bookmarks.")
  .version("0.1.0");

program
  .command("ingest <folder>")
  .description("Ingest a folder of bookmark exports / notes files")
  .action(async (folder: string) => {
    await cmdIngest(folder);
  });

program
  .command("status")
  .description("Show database statistics")
  .action(() => {
    cmdStatus();
  });

program
  .command("errors")
  .description("Show ingestion errors needing review")
  .option("-n, --limit <count>", "max errors to display", "20")
  .action((opts) => {
    cmdErrors(parseInt(opts.limit, 10));
  });

program
  .command("partials")
  .description("Show partial records (incomplete but in catalog)")
  .option("-n, --limit <count>", "max partials to display", "20")
  .action((opts) => {
    cmdPartials(parseInt(opts.limit, 10));
  });

program
  .command("reclassify")
  .description("Re-apply pure-logic rules (kind rules, dead-link, brand-default, legacy migrations) to existing rows without re-fetching")
  .action(() => {
    cmdReclassify();
  });

program
  .command("kinds")
  .description("List every kind value with what it is for and not for")
  .option("--json", "output the list as JSON")
  .action((opts) => {
    cmdKinds(opts);
  });

// Subject commands share one group; later subject Features add their subcommands here.
const subjects = program
  .command("subjects")
  .description("Build and look after the catalog's subject list");

subjects
  .command("gather")
  .description("Print the evidence for building a subject list: GitHub topic groups by spelling rules, and recurring clues")
  .option("--min-saves <n>", "a group or clue must appear on at least this many saves", "3")
  .option("--json", "output the evidence as JSON")
  .action((opts) => {
    cmdSubjectsGather(opts);
  });

subjects
  .command("sample")
  .description("Draw (once) and print the build sample: saves without GitHub topics, spread across sources and folders")
  // No commander default, so the code can tell "not given" from "given as 50".
  .option("--size <n>", "how many saves to draw (default 50)")
  .option("--redraw", "replace the build sample with a new draw; refused once a subject list exists")
  .option("--json", "output the sample as JSON")
  .action((opts) => {
    cmdSubjectsSample(opts);
  });

subjects
  .command("summaries <file>")
  .description("Store the agent's one-line summary for build-sample saves, from a JSON file or - for stdin")
  .option("--json", "output the result as JSON")
  .action((file: string, opts) => {
    cmdSubjectsSummaries(file, opts);
  });

subjects
  .command("titles")
  .description("Print every save's title, site and last folder, one short line each in folder order, for reading the whole catalog before proposing a list; no network call")
  // No commander default, so the code owns the default.
  .option("--limit <n>", "at most this many lines (default 2500)")
  .option("--json", "output the view as JSON")
  .action((opts) => {
    cmdSubjectsTitles(opts);
  });

subjects
  .command("propose <file>")
  .description("Check a proposed subject list against the list rules and store it as proposed, from a JSON file or - for stdin")
  .option("--json", "output the result as JSON")
  .action((file: string, opts) => {
    cmdSubjectsPropose(file, opts);
  });

subjects
  .command("list")
  .description("Show the stored subject list: identifier, name, state, origin, notes and topic groups")
  .option("--json", "output the list as JSON")
  .option("--out <file>", "also write the same view (or the JSON with --json) to a new file; an existing file is refused")
  .action((opts) => {
    cmdSubjectsList(opts);
  });

subjects
  .command("new-words")
  .description("Show the topic words waiting for review: groups that reached the threshold after the list was set and that no subject holds; reads only")
  .option("--min-saves <n>", "a group must appear on at least this many saves (default 3)")
  .option("--json", "output the review list as JSON")
  .action((opts) => {
    cmdSubjectsNewWords(opts);
  });

// The setting flags below have no commander defaults, so the code can tell "not
// given" from "given as the default" (FR-28), as `sample --size` does.
subjects
  .command("trial")
  .description("Draw (once) and print the trial sample: saves outside the build sample and the topic mappings, with the two runs' recorded list orders")
  .option("--size <n>", "how many saves to draw (default 30)")
  .option("--run <1|2>", "keep only that run's list order in the output, for a fresh second-run context")
  .option("--json", "output the trial as JSON")
  .action((opts) => {
    cmdSubjectsTrial(opts);
  });

subjects
  .command("trial-tags <file>")
  .description("Store one trial run's tags from a JSON file or - for stdin; code checks each quote and the thin-evidence rule")
  .option("--min-own-text <n>", "a save with fewer letters and digits of its own text is unsure (default 15)")
  .option("--min-agreement <pct>", "the runs must agree on at least this share of saves (default 80)")
  .option("--max-no-fit <pct>", "at most this share of tags may be \"no subject fits\" (default 40)")
  .option("--json", "output the result as JSON")
  .action((file: string, opts) => {
    cmdSubjectsTrialTags(file, opts);
  });

subjects
  .command("single-run")
  .description("Record that the second run could not start in a fresh context; the trial completes on run 1 alone")
  .option("--min-agreement <pct>", "not tested on a single run; accepted for symmetry")
  .option("--max-no-fit <pct>", "at most this share of tags may be \"no subject fits\" (default 40)")
  .option("--json", "output the result as JSON")
  .action((opts) => {
    cmdSubjectsSingleRun(opts);
  });

subjects
  .command("set")
  .description("Set the proposed list (the trial is optional; after a drawn trial, once it is complete)")
  .option("--json", "output the result as JSON")
  .action((opts) => {
    cmdSubjectsSet(opts);
  });

// Tagging the whole catalog once the list is set. `--limit` and `--min-own-text` have
// no commander defaults, so the code can tell "not given" from "given".
subjects
  .command("queue")
  .description("Print the saves still to tag, with their evidence and the set list; refused until the trial is recorded and the list is set")
  .option("--limit <n>", "how many saves to show (default 50)")
  .option("--retag", "show the re-tag offer instead: unsure saves to retry, and saves a subject added from wishes may fit")
  .option("--json", "output the queue as JSON")
  .action((opts) => {
    cmdSubjectsQueue(opts);
  });

subjects
  .command("tag <file>")
  .description("Store one batch of tags from a JSON file or - for stdin; code checks each quote, the thin-evidence rule and the trial's disagreements")
  .option("--min-own-text <n>", "a save with fewer letters and digits of its own text is unsure (default 15)")
  .option("--retag", "answer saves on the re-tag offer again; each new tag replaces the save's live tag, and undo-batch puts it back")
  .option("--json", "output the result as JSON")
  .action((file: string, opts) => {
    cmdSubjectsTag(file, opts);
  });

subjects
  .command("undo-batch <batch-id>")
  .description("Undo a whole tag batch: its tags are removed, so its saves are not yet tagged again; the log keeps a copy")
  .option("--json", "output the result as JSON")
  .action((batchId: string, opts) => {
    cmdSubjectsUndoBatch(batchId, opts);
  });

subjects
  .command("review")
  .description("Show stored tags by batch and by subject, with unsure tags apart; reads only")
  .option("--batch <id>", "show one batch's tags")
  .option("--subject <id|name>", "show one subject's tags")
  .option("--json", "output the review as JSON")
  .action((opts) => {
    cmdSubjectsReview(opts);
  });

// Corrections to the set list (FEATURE-006). No commander defaults: `--asked-by` is
// checked in code, so a missing value is a JSON refusal, not commander's error.
subjects
  .command("change <file>")
  .description("Rename, merge, split or retire set subjects, or edit their notes, from a JSON file or - for stdin; all or nothing, checked against the list rules and logged")
  .option("--json", "output the result as JSON")
  .action((file: string, opts) => {
    cmdSubjectsChange(file, opts);
  });

subjects
  .command("log")
  .description("Show the subject change log, newest first, and which change `subjects undo` would reverse next; reads only")
  .option("--limit <n>", "show only the newest n rows (default all)")
  .option("--json", "output the log as JSON")
  .action((opts) => {
    cmdSubjectsLog(opts);
  });

subjects
  .command("undo")
  .description("Undo the newest subject change not yet undone (a correction with its tag moves, a tag batch, or an import's spelling joins)")
  .option("--asked-by <who>", "user or agent: who asked for the undo")
  .option("--json", "output the result as JSON")
  .action((opts) => {
    cmdSubjectsUndo(opts);
  });

// FEATURE-012: whole-catalog counts and the run digest. FEATURE-035: the request for a
// new list follows the size rules' band and the catalog's growth, so no flag sets a
// level (D-030, FR-48).
subjects
  .command("counts")
  .description(
    "Show whole-catalog subject counts; after tagging, records a request for a new list at the next sync when the subject count is outside the band at two judged syncs, or the catalog has doubled since the list was set"
  )
  .option("--json", "output the counts as JSON")
  .action((opts) => {
    cmdSubjectsCounts(opts);
  });

subjects
  .command("digest")
  .description("With --write, write the end-of-run digest of plain facts (judging the next-sync request as counts does); without, print the latest digest")
  .option("--write", "work out, store and print a new digest")
  .option("--tokens <n>", "the tokens the agent reports for this run (only with --write)")
  .option("--json", "output the digest as JSON")
  .action((opts) => {
    cmdSubjectsDigest(opts);
  });

// FEATURE-032: the round after the first full tagging under a newly set list. No flag
// sets a size value (FR-48); `--keep` is a decision, not a value.
subjects
  .command("consolidate")
  .description("After tagging, retire subjects below the catalog's floor (logged, undoable) and open one split review for an outsized subject; the digest waits for this round")
  .option("--keep <reason>", "close the open split review by keeping the subject, with a reason of at least 20 characters")
  .option("--json", "output the result as JSON")
  .action((opts) => {
    cmdSubjectsConsolidate(opts);
  });

// FEATURE-013: the upkeep run after each sync. No flag sets the floor (FR-48).
subjects
  .command("wishes")
  .description("Show the wished-for subjects of no-fit saves not yet used by a new subject, with a tally by spelling; reads only")
  .option("--json", "output the wishes as JSON")
  .action((opts) => {
    cmdSubjectsWishes(opts);
  });

subjects
  .command("add-wished <file>")
  .description("Add a set subject for each group of wishes on at least the catalog's floor of saves, from a JSON file or - for stdin; checked against the list rules, logged and undoable")
  .option("--json", "output the result as JSON")
  .action((file: string, opts) => {
    cmdSubjectsAddWished(file, opts);
  });

subjects
  .command("upkeep")
  .description("Open an upkeep run: retire subjects below the keep floor at this sync and the one before, open a split review when one is due, and print the run's checklist and steps")
  .option("--json", "output the run as JSON")
  .action((opts) => {
    cmdSubjectsUpkeep(opts);
  });

program
  .command("search <query>")
  .description("BM25-ranked full-text search across the catalog. Returns ranked hits + facet counts for refinement.")
  .option("--source <list>", "comma-separated source filter: github,youtube,web,twitter")
  .option("--kind <list>", "comma-separated kind filter: video,repository,article,... (see: pre-kompl kinds)")
  .option("--folder <prefix>", "filter by folder-path prefix")
  .option("--creator <list>", "comma-separated creator name prefix filter")
  .option("--topic <list>", "comma-separated GitHub topic prefix filter")
  .option("--status <list>", "comma-separated ingest_status filter (default: ok)")
  .option("--partial <list>", "comma-separated partial_reason filter (e.g. dead_link)")
  .option("--subject <name|id>", "one set subject: saves with it through a topic word (topic) or an agent tag (agent); unsure tags listed apart")
  .option("--limit <n>", "max results (default 20, cap 100)")
  .option("--json", "output the full envelope as JSON")
  .action((query: string, opts) => {
    cmdSearch(query, opts);
  });

program
  .command("rebuild-fts")
  .description("Rebuild the full-text-search index from current Instance data. Run once after upgrading from a pre-FTS DB.")
  .action(() => {
    cmdRebuildFts();
  });

program
  .command("sql <query>")
  .description("Run a read-only SELECT against the catalog (pipe-separated output, or --json)")
  .option("--json", "output rows as a JSON array")
  .option("--limit <n>", "append LIMIT n when the query has no LIMIT clause")
  .action((query: string, opts) => {
    cmdSql(query, opts);
  });

program
  .command("install-skill")
  .description("Install or update the pre-kompl-search skill in ~/.agents/skills and ~/.claude/skills")
  .action(() => {
    installSkill();
  });

program.parseAsync(process.argv).catch((e) => {
  console.error(e);
  process.exit(1);
});
