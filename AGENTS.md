# AGENTS.md

Guidance for coding agents working in this repo. Follows the [agents.md](https://agents.md) convention — drop this in any agent harness that auto-loads it. Humans should still read [README.md](./README.md) for product context.

## Project Overview

Name: pre-KOMPL (code and package name `pre-kompl`)
Purpose: a local, searchable catalog of one person's saved links; the current project is the taxonomy update (kind fix and a user-approved subject list), see `.project/prd.md`
Primary users: any pre-KOMPL user, one person working with an AI agent through the `pre-kompl-search` skill
Current phase: see `.project/state.json`

Tech stack: TypeScript (strict, ESM) on Node 22+, run through `tsx` with no build step; SQLite through `better-sqlite3` with FTS5; npm; no deployment target (a local CLI).

## What this project is

pre-KOMPL is a lightweight bookmark catalog. It ingests messy bookmark exports (browser HTML, Twitter JSON, notes files) into a local SQLite database with FTS5 search. Works standalone; can optionally feed the larger [KOMPL](https://github.com/tuirk/Kompl) project.

Three things matter:

1. **The model** — `Work` / `Instance` / `Item`. Items are bookmarks (a save event); Instances are real-world resources (one per canonical URL); Works are intellectual creations grouping Instances (currently 1:1 with Instance — Work-grouping isn't being built).
2. **Never-drop** — every input becomes a row. If we can't fetch a URL, the Instance is stored with `ingest_status='partial'` and a `partial_reason`, not skipped. Agents must preserve this invariant.
3. **Versioned canonicalization** — URL normalization rules are versioned (`CANONICALIZATION_RULES_VERSION` in `src/config.ts`). If you change canonicalization logic, bump the version; the DB will refuse to ingest until the on-disk version matches.

## Setup

Node 22+. No build step (TypeScript runs through `tsx`).

```bash
npm install
cp .env.example .env   # optional API keys; .env is gitignored
npm link               # optional: puts the `pre-kompl` command (bin/pre-kompl.js) on PATH
```

`src/config.ts` loads project-root `.env` via Node's `loadEnvFile` on startup.

Storage defaults to `~/.pre-kompl/catalog.db`. Override with `PRE_KOMPL_DB` and/or `PRE_KOMPL_HOME`. Tests and ad-hoc runs should point `PRE_KOMPL_DB` at a scratch path — never write to the user's real catalog.

Optional env vars (degraded gracefully when absent):
- `YOUTUBE_API_KEY` — without it, YouTube Instances land as `partial / missing_api_key`
- `GITHUB_TOKEN` — same pattern for GitHub
- `FIRECRAWL_API_KEY` + `FIRECRAWL_BUDGET` — enables JS-rendered rescue for blocked web URLs

## Commands

```bash
# Type-check (the only correctness gate — there are no unit tests yet)
npm run typecheck

# Run the CLI directly
npx tsx --no-warnings src/cli.ts <subcommand>

# Subcommands: ingest, status, errors, partials, reclassify, kinds, subjects gather/sample/summaries/titles/propose/list/new-words/trial/trial-tags/single-run/set/queue/tag/undo-batch/review/change/log/undo/counts/digest/consolidate/wishes/add-wished/upkeep (queue and tag take --retag), search, rebuild-fts, sql, install-skill
# search flags: --source, --kind, --folder, --creator, --topic, --status, --partial, --subject, --limit, --json
# sql: read-only SELECT/WITH; --json for row objects; --limit appends LIMIT when query has none
# See README.md for examples.
```

There is no test runner, no linter, no formatter configured. Don't add them on a whim — ask first.

## Code layout

Project memory lives in `.project/` and Claude Code rules in `.claude/rules/` (see Project Memory below). There are no test folders: `test-fixtures/` is a git-ignored scratch area for catalog copies and synthetic exports, and the only place `harness/` reads or writes catalogs.

```
src/
  cli.ts              # commander entry point
  commands.ts         # CLI command handlers (one per subcommand)
  orchestrator.ts     # ingest pipeline coordinator
  db.ts               # SQLite schema + FTS5 maintenance (better-sqlite3)
  search.ts           # FTS5 query layer (BM25, prefix-match, auto-relax)
  config.ts           # env loading + canonicalization version constant
  context.ts          # IngestContext (carries db + counters + progress channel)
  canonicalize.ts     # URL normalization (per-source rules, versioned)
  url-classify.ts     # decide which source pipeline a URL belongs to
  dedup.ts            # composite-key dedup logic
  authorities.ts      # creator/subject authority records
  authority-lookup.ts # find-or-create an authority by URL handle
  reclassify.ts       # re-apply pure-logic rules to existing rows
  kinds.ts            # `kinds`: the 21 kind values with their scope notes, and the old names `--kind` still expands
  kind-rules.ts       # kind rules for web saves: file type, known site, page label, address shape (fixed order)
  skill-install.ts    # `install-skill`: copy skills/pre-kompl-search into ~/.agents/skills and ~/.claude/skills
  subject-gather.ts   # `subjects gather`: topic groups by spelling rules + clue counts (read-only)
  subject-sample.ts   # `subjects sample` / `summaries` / `titles`: the stored build sample, the agent's summaries, the whole-catalog title view
  subject-list.ts     # `subjects propose` / `list`: list rules (checkListRules), proposed list storage, the trial's fix round
  subject-checks.ts   # pure tag checks: quote in the save's own text, thin-evidence rule (shared with bulk tagging)
  subject-trial.ts    # `subjects trial` / `trial-tags` / `single-run` / `set`: the two-run trial, its figures and setting the list
  subject-tagging.ts  # `subjects queue` / `tag` / `undo-batch` / `review`: tagging the whole catalog in batches once the list is set; the re-tag offer and retries (`--retag`)
  subject-corrections.ts # `subjects change` / `log` / `undo`: corrections to the set list, the change log, newest-first undo
  subject-digest.ts   # `subjects counts` / `digest`: whole-catalog counts, the re-proposal flag, the run digest
  subject-size.ts     # the one size policy from the catalog's size: floor, keep floor, band, split-review size (no flag sets them)
  subject-shape.ts    # `subjects consolidate`: the round after the first tagging, retiring subjects below the floor and the split review
  subject-upkeep.ts   # `subjects wishes` / `add-wished` / `upkeep`: subjects from no-fit wishes, the upkeep run, retiring subjects empty at two runs
  subject-reproposal.ts # a new proposal on a set list: the staged list, its fix round, and replacing the set list at `subjects set`
  subject-import.ts   # after each ingest with a set list: spelling joins of new topic words, the review list (`subjects new-words`), the queue count
  firecrawl.ts        # Firecrawl /v2/scrape rescue path for web URLs
  types.ts            # RawBookmark, Kind, shared types
  parsers/
    browser-bookmarks.ts  # Netscape bookmark HTML
    notes-file.ts         # any text file containing URLs
    twitter-parser.ts     # 7 Twitter JSON export shapes (vendor-copied from kompl)
    web-peek.ts           # og:tag scraper + brand-default-title detector
  sources/
    youtube.ts / github.ts / twitter.ts / web.ts
                          # one pipeline per source; each must:
                          #   1) upsert the Instance
                          #   2) call upsertInstanceFts(db, instance_id)
                          #   3) write the Item
                          #   4) call upsertInstanceFts again (folder_paths may have changed)
harness/              # builder-only known-answer harness (D-010): load a test catalog offline, score a run, build the silver check; not published, not a test runner
```

## Conventions

- **TypeScript strict mode.** `tsconfig.json` has `"strict": true`. Don't relax it.
- **ESM only.** `"type": "module"`. Use `.js` extensions in imports (`./db.js` even though the file is `db.ts`).
- **SQLite access** goes through `better-sqlite3` (synchronous API). Don't introduce another driver. Don't add an async query layer.
- **FTS5 maintenance** is manual via `upsertInstanceFts` / `removeInstanceFts` in `db.ts`. Every code path that INSERTs or UPDATEs an Instance row, or that writes an Item whose `bookmark_folder_path` is new, must call `upsertInstanceFts(db, instance_id)` after the write. Triggers were considered and rejected — explicit calls are auditable. GitHub `topics[]` from `source_payload_json` are indexed in the FTS `topics` column (see [docs/decisions/subject-authorities-deferred.md](./docs/decisions/subject-authorities-deferred.md)). Set-subject names are indexed in the `subject_names` column: every code path that writes `subjects`, `topic_groups`, `topic_group_variants` or `subject_tags` must call `syncSubjectFts(db)` inside its transaction.
- **Idempotent schema.** `CREATE TABLE IF NOT EXISTS` everywhere. Schema migrations live inline in `openDb`; bump `CANONICALIZATION_RULES_VERSION` only when canonicalization rules themselves change, not for arbitrary schema edits. Structure changes for existing catalogs are numbered steps in `SCHEMA_STEPS` (`db.ts`), run with a backup first and never on read-only opens; a step that has shipped is never edited.
- **Dedup composites differ by source.** Don't unify them:

  | Source  | Item composite                                                |
  | ------- | ------------------------------------------------------------- |
  | YouTube | (instance_id, url_as_saved, save_date)                        |
  | GitHub  | (instance_id, url_as_saved, save_date)                        |
  | Twitter | (instance_id, url_as_saved)                                   |
  | Web     | (instance_id, url_as_saved, save_date, bookmark_folder_path)  |
- **Status semantics** are load-bearing: `ok` = fully fetched + parsed; `partial` = stored but degraded (always with a `partial_reason`); `error` = ingest itself failed (recoverable, surfaced in `ingestion_errors`). Functions that filter results should default to `ok`-only and require explicit broadening.
- **Comments explain the WHY, not the WHAT.** The existing codebase is heavy on `// because X happened, we Y` comments. Keep that style. Don't add JSDoc to internal helpers.
- **Test data stays out of the repo.** Real exports contain personal data. For ad-hoc checks, build a tiny synthetic export in a temp folder and point `PRE_KOMPL_DB` at a scratch path.
- **Don't touch `src/parsers/twitter-parser.ts`.** It's vendor-copied verbatim from KOMPL (`kompl/app/src/lib/twitter-parser.ts`, synced 2026-05-20) and is meant to stay 1:1; re-copy it when upstream changes. `src/parsers/web-peek.ts` is original to pre-KOMPL.

## Gotchas

- **`@types/node` and `node:sqlite`.** Older code referenced `node:sqlite`. The driver is now `better-sqlite3`. If you see `node:sqlite` anywhere outside historical commits, fix it.
- **Folder paths are pipe-separated.** `"Research|Papers|Agents"` — when writing them into FTS, split on `|` so each segment tokenizes independently (see `upsertInstanceFts` in `db.ts`). Browser root containers ("Bookmarks bar", "Other bookmarks", "Bookmarks Menu", ...) are stripped at parse time (`stripBrowserRootFolder` in `parsers/browser-bookmarks.ts`); `openDb()` migrates older rows once. Folders are optional — notes files and Twitter exports have none, and nothing may require them.
- **Tweets in non-Twitter files** are real. A tweet URL inside a Chrome bookmark file gets synthesized into the Twitter pipeline as a URL-only entry, ingests as `partial / empty_text`, and dedups against the real Twitter JSON export. Within one ingest, real exports run first so their rich data populates the Instance.
- **`reclassify` is logic-only.** It re-applies status rules to existing rows without network calls. Anything that needs a re-fetch requires deleting `~/.pre-kompl/catalog.db` and re-running ingest — there is no in-place re-fetch.
- **`rebuild-fts` exists** for upgrading from pre-FTS catalogs. Run it once after a clone+ingest if the FTS table looks empty. FTS column-set changes are tracked via `FTS_SCHEMA_VERSION` in `db.ts`; `openDb()` auto-migrates (drop/recreate + rebuild) when the version on disk differs.
- **`pre-kompl sql` is read-only.** Opens the DB with `{ readonly: true }`. Rejects non-SELECT/WITH statements.
- **CRLF on Windows.** Repo has no `.gitattributes` yet. Git will warn about LF→CRLF conversions on Windows clones; safe to ignore.

## How to make changes

Planned product work runs through the Feature-delivery lifecycle described under Project Memory and Feature Delivery Rules below. The rules in this section apply inside every Feature as well.

- Small bug fix: edit the file, type-check (`npm run typecheck`), commit.
- New behavior: the code is the source of truth for the data model; read the affected module and its comments first. Record non-obvious design calls under `docs/decisions/`.
- Schema change: decide whether it warrants a `CANONICALIZATION_RULES_VERSION` bump (only if URL canonicalization output would differ). Schema-only changes use `CREATE TABLE IF NOT EXISTS` and don't bump the version.
- New FTS-searchable field: add it to the `instances_fts` virtual table, update `upsertInstanceFts` to populate it, and run `rebuild-fts` against any existing DBs.
- Don't add dependencies casually. Current footprint is `better-sqlite3`, `cheerio`, `commander`, plus `tsx` as the runtime (there is no build step) — that's it. Each addition needs a justification.

## What not to do

- Don't add Jest, Vitest, ESLint, Prettier, Husky, or any other tooling without asking. The deliberate "no build step, no test runner" stance is a design choice for v0.
- Don't introduce a `dist/` build. `tsx` runs source directly.
- Don't add network calls to the search path. `search` and `rebuild-fts` are pure-local operations.
- Don't write to the user's `~/.pre-kompl/catalog.db` from tests or scratch scripts. Always use a scratch `PRE_KOMPL_DB` path.
- Don't drop rows silently. Never-drop principle applies to every code path that touches Items or Instances.

## Project Memory

Read .project/handoff.md and .project/state.json before resuming. They are the
current operational truth.

Key files:

- .project/prd.md - product/spec source for approved product work
- .project/roadmap.md - direction, milestones, Now/Next/Later
- .project/tasks.yml - Feature -> Task backlog source of truth
- .project/week-plan.md - approved weekly Feature queue and cut line
- .project/implementation-plan.md - active Feature engineering contract
- .project/features/FEATURE-###.md - durable evidence for each started Feature
- .project/quality-policy.md - exact verification commands, smoke runs and protected flows
- .project/health.md - risks, blockers, quality signals
- .project/followups.md - categorized continuity ledger for follow-ups, lessons,
  intended PRD/architecture deviations, and app/tool quirks
- .project/decisions.md - approved product, architecture, process, release, and
  risk-acceptance decisions

Normal implementation scope comes from the active Feature in tasks.yml and the
approved week plan. Do not reread the PRD to expand normal Feature work; use
prd_link for traceability and flag a real contradiction.

## Feature Delivery Rules

- A Feature is the branch, plan, build, review, verification, and close unit.
- Tasks are ordered internal steps inside one Feature.
- The user approves the weekly Feature queue and exception decisions.
- /mvp-slice is mandatory. It runs after /breakdown and again whenever the MVP
  is invalidated; /week-start never picks the MVP itself.
- Normal path: /feature-orchestrator -> fresh feature-researcher run(s)
  when external behavior matters -> implementation-plan-creator -> builder ->
  reviewer -> /feature-close.
- The implementation planner consumes research packets and never browses or
  searches itself. A fully local Feature launches no researcher.
- /feature-orchestrator creates the Feature delivery record; /feature-close
  completes its final evidence.
- Keep durable continuity in followups.md with FU/LL/DEV/QUIRK IDs; keep formal
  approval in decisions.md and point to both from handoff/week-plan rather than
  duplicating detail.
- Plan and close need no routine user approval; the weekly queue approval covers them.
- Run /feature-close checkpoint when pausing an active Feature.
- Use /week-close for the user-approved weekly branch outcome.

## Verification

Use exact commands from .project/quality-policy.md. Do not invent lint, test,
build, deploy, or GitNexus commands. Record failures or skipped checks in
handoff.md. Smoke runs use a fresh copy of the owner's catalog in
`test-fixtures/`, never the real catalog.

## Engineering and security

- Read the active implementation plan before coding.
- Check GitNexus or the plan's fallback evidence before significant edits.
- Match local patterns and keep changes scoped to the active Feature.
- Build for the PRD's real users: no security, privacy, compliance, accessibility, or scale work for audiences that don't exist.
- Never commit secrets, tokens, credentials, real .env files, catalog files or real exports.
- Do not merge, release, or deploy outside the appropriate lifecycle gate.
- `origin` is the public repository `tuirk/pre-KOMPL`. Never push, and never set an upstream on a weekly or Feature branch, without the owner's explicit go.

## Branch rules

```text
main -> week-NN-short-scope -> feature-FEATURE-###-short-name
```

/week-start creates weekly branches. /feature-orchestrator creates feature
branches. /feature-close squash-merges a passing Feature into the weekly branch
as one commit with its close records. /week-close owns weekly-to-default
outcome after user approval, recommending a squash merge (one commit per week).
Never make a commit only to record a push result.

## Lifecycle commands

```text
/project-init
/breakdown
/mvp-slice (required MVP-hypothesis stage)
/week-start
/feature-orchestrator
/implementation-plan
/feature-close
/week-close
/project-close
```

In Claude Code, run these as `/solo-factory:<command>`.

Prefer state.json next_command and the handoff Resume Command.
