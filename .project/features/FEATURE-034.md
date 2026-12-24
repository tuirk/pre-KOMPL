# Feature Delivery Record: FEATURE-034

## Identity and Scope Snapshot

Epic: EPIC-008 Subject lists keep their shape
Feature: FEATURE-034 Whole-catalog evidence before proposing
Type: Feature
Outcome: Before proposing, the agent can read every save's title, site and folder in one compact view, and `propose` warns when two subjects' "not for" notes name each other.
Traceability (prd_link): Amendment 3 Change 5; FR-51; D-031; FU-044
Week / queue position: week-03, B2 (lane B: 031 -> 034 -> 036)
Feature branch: feature-FEATURE-034-titles-view (worktree D:/pre-kompl-wt/FEATURE-034)
Weekly branch: week-03-method-v4
Status: closed
Research: local-only - every fact the plan needs is in this repository, the PRD's Amendment 3, `.project/method-v4-plan.md` (written from fresh research on 2026-12-22) and the git-ignored run data; no current external API, library, vendor or price can change the plan
Implementation plan: committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | `subjects titles` prints one short line per save (short id, title cut to 80 characters, site, last folder), ordered by folder then title, with --limit (default 2,500) and --json, makes no network call, and records that it was read; the digest says whether the view was used. | smoke | passed | Builder run 02: S1 (150-save dev load, order, --limit, --json, refusals, meta row), S1b (digest says not read, then last read), S2 (fresh copy of the owner's catalog: 394 lines, about 8.6k tokens, no network), S4 typecheck |
| AC-002 | `propose` stores the list and warns `mutual_not_for` for each pair of subjects whose "not for" notes name each other. | smoke | passed | Builder run 02: S3 (CSS/JavaScript pair stored with exactly one `mutual_not_for` warning in text and JSON; one-way pair and control list do not fire), S4 typecheck |

## Build Smoke Evidence (builder run 02)

Environment for every run: bash from the worktree, `PRE_KOMPL_DB` / `PRE_KOMPL_HOME` under git-ignored `test-fixtures/v4-smoke/<name>/`, `YOUTUBE_API_KEY= GITHUB_TOKEN= FIRECRAWL_API_KEY= FIRECRAWL_BUDGET=` (empty).

- S4 before the first edit: `npm run typecheck` exit 0. After TASK-088: exit 0.
- S1 (dev load, 150 saves; `harness/known-answer.ts load` into `s1/`): `subjects titles` exit 0, header plus 150 lines `<id without inst_> | <title> | <site> | <last folder>`, folder order with no-folder saves last, 0 lines ending ` [topic]` (the dev catalog's loaded GitHub saves carry no topics; the build sample also counts 150 candidates without topics), longest title 80 characters (79 plus the ellipsis), no left-out note. Wall time: 2.2 to 2.7 s through `npx tsx` (the same as `npx tsx ... status`, 2.2 to 2.5 s: npx start-up), 1.2 s through `node node_modules/tsx/dist/cli.mjs`; the plan's "under 2 s" holds for the command, not for npx start-up. `--json` piped to the plan's node line printed `150 150 150` (limit 2500, `left_out.saves` 0). `--limit 20`: 20 lines plus `130 saves left out by --limit 20: (no folder) 50, Work 20, Dev 18, ...` (exit 0). `--limit 0` and `--limit x`: `--limit must be a whole number of 1 or more (got "...")`, exit 1. `sql "SELECT value FROM meta WHERE key = 'subject_titles_viewed_at'"` printed an ISO time.
- S1b (copy of rerun2 `dev-opus-2` in `s1b/`): `digest --write` first refused `consolidation_due`; `subjects consolidate` retired one subject (no split review). Then `digest --write` (exit 0) printed "The agent has not read the titles of all saves." and the stored JSON had `titles_viewed_at: null`. After one `subjects titles`, `digest --write` printed "The agent last read the titles of all saves on 2026-12-22 21:51 UTC." and the JSON `titles_viewed_at` equalled the meta value (`2026-12-22T21:51:04.672Z`). `subjects digest` (read) printed the stored text byte-for-byte (diff empty). A second fresh copy (`s1b-old/`) read its older stored digest unchanged, with no titles line.
- S2 (fresh copy of the owner's catalog in `s2/`; the first open ran the v1 structure upgrade with a backup, on the copy): `status` Instances 394 (Items 395). `subjects titles` exit 0: 394 lines (header excluded), 48 lines ending ` [topic]`, no left-out note; 34,506 bytes, 34,266 characters (about 8.6k tokens at 4 characters a token; figure for FEATURE-036); wall time 2.4 s through `npx tsx`, 0.9 s through `node .../tsx/dist/cli.mjs`. No network: keys empty, and `subject-sample.ts` imports only `node:crypto`, `node:fs`, `./db.js`, `./config.js`. No title from the copy is written here.
- Checkpoint between Tasks: typecheck exit 0 and S1, S1b, S2 recorded above before TASK-089 started.
- S4 after TASK-089: `npm run typecheck` exit 0.
- S3 (fresh dev load in `s3/`, `subjects sample`, 50 generated summaries stored: "Stored 50 summaries. 50 of 50 ..."): proposal CSS (not_for "JavaScript code and frameworks"), JavaScript (not_for "CSS styling"), Databases (not_for "CSS and page layout") stored, exit 0, printing the band warning (`Warning: 3 subjects; for 150 saves the method aims at 6 to 12 subjects ...`) and then exactly one more line: `Warning (mutual_not_for): "CSS" and "JavaScript" each exclude the other; if their saves are one interest, merge them. The list is stored.` No warning for the one-way Databases/CSS pair. `--json` on the same file: `stored: true`, `warnings` holds the band string and the same `mutual_not_for` string (still `string[]`). Control proposal with JavaScript not_for "Python": stored, exit 0, band warning only; `--json` `warnings` holds only the band string. The re-proposal path's call site was not run (plan: Not tested; read at review).

## Independent Review and Repair

Reviewer decision: pass with findings - week-03 close reviewer run 02 (.project/weeks/week-03/runs/02-reviewer/, git-ignored); no required fix; week audit run 04 Ready with accepted risks
Feature close readiness: Ready by builder evidence (run 02); independent review at week close (D-011)
Review findings: (4) nit: the titles header said "covered by GitHub topic words" - fixed by FEATURE-039 note 5; (5) record only: S2's import list is out of date since FEATURE-035 (a correction note was added to this record by FEATURE-039); `titles` still reaches no network
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution: each focus item checked by reviewer run 02 (titles writes only its meta key; propose warnings and digest JSON additive only), with its own titles smoke

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-034` prints these lines):
- .project/features/FEATURE-034/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-034/runs/02-builder/: ok; Build status: Complete

## Branch and Close Evidence

Feature commit: e15f3dc (feature-FEATURE-034-titles-view tip: builder run 02 work; the weekly branch had not moved, no merge needed)
Squash commit: 8738897 on week-03-method-v4 (post-commit note)
Squash content check: passed
Full suite (once, at close): `npx tsc --noEmit` (npm run typecheck) exit 0 on the feature branch
Lines added (product / verification / tooling): 132 / 0 / 0 (removed 4): src/subject-sample.ts 81, subject-list.ts 28, subject-digest.ts 12, cli.ts 11
Manual checks added (MT-...): none
Skipped checks and reasons: the re-proposal path's warning not run (a set list with a raised flag costs a full tagging cycle; same one-line push, read); reviewer and detect_changes at week close (D-011)
Weekly branch: week-03-method-v4
Push result: skipped - no configured upstream (no push without the owner's go, FU-001)
GitNexus diff impact: week level at the week-03 close: auditor run 04 detect_changes main..afaaca8 (519 symbols, 47 files, critical by reach; every affected process in the subject commands and the harness, none in ingest, search, openDb, rebuild-fts or the sources). Git-diff risk summary: new command `subjects titles` (one meta write, no subject tables); cmdSubjectsPropose (LOW) gains one warning push on each store path; writeDigest and digestText (LOW) gain one field and one line
Roadmap/docs update: roadmap not needed (M7 unchanged); the skill teaches `titles` in FEATURE-011
Continuity ledger pointers:
- Follow-ups (FU-...): FU-044 and FU-045 stay open (judged after FEATURE-036); none new
- Lessons (LL-...): LL-002 applied (the agent sees whole-catalog evidence before proposing)
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-001 (keyword search off; graph tools used)
- Decisions (DEC-...): D-031 built
Closed at: 2026-12-23T00:56:00+03:00

## Checkpoint / Resume

Incomplete Tasks: none
Blockers: none
Known risks: reading the view costs about 8.6k tokens on 394 saves and about 32k at the 2,500 cap (FEATURE-036 measures); `npx tsx` start-up adds about 2 s to any command
Safe resume command: N/A - closed

## Correction note (2026-12-24, FEATURE-039)

The S2 line above lists `subject-sample.ts` importing only `node:crypto`, `node:fs`, `./db.js` and `./config.js`. That was true at this Feature's close; since FEATURE-035 it also imports `./subject-digest.js` and `./subject-reproposal.js` (week-03 reviewer run 02, finding 5). The runtime import tree, read again on 2026-12-24, reaches the subject modules, `db.ts`, `config.ts` (settings only) and `parsers/browser-bookmarks.ts`, and still no network module. The evidence above is left as recorded.
