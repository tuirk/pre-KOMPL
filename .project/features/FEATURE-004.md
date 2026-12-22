# Feature Delivery Record: FEATURE-004

## Identity and Scope Snapshot

Epic: EPIC-002 The agent builds the subject list, and the user can always correct it
Feature: FEATURE-004 Subject structure and evidence gathered by code
Type: Feature
Outcome: After upgrading, the catalog holds the subject structure, and pre-KOMPL gathers the evidence the agent proposes from, namely GitHub topic groups made by spelling rules and counts of recurring clues (video tags, title words, sites and channels); nothing is tagged yet.
Traceability (prd_link): PRD FR-7, FR-8, FR-11, FR-13; NFR-1 to NFR-4; Amendment 1 FR-7; Amendment 2 Change 1 step 1, FR-7 and FR-8 (amended); decision review #9 to #12, #21; D-004
Week / queue position: week-01, lane A position 1 of 7 (A1, MVP; lanes per D-011)
Feature branch: feature-FEATURE-004-subject-structure (worktree D:/pre-kompl-wt/FEATURE-004; kept until week-close cleanup)
Weekly branch: week-01-subject-mvp
Status: closed
Research: local-only - the structure change runs through the existing better-sqlite3 driver and the inline versioned upgrade in openDb; spelling-rule grouping (case, plural, hyphen and underscore, spacing) and clue counts are pure local code over existing rows; no network, LLM or outside service may enter the gather (NFR-1), so no current external fact could change the plan.
Implementation plan: .project/implementation-plan.md (planner run 01, Ready for builder); committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | Upgrading an existing catalog backs up the file first and loses no save, bookmark, folder path or topic | smoke | passed | Builder S1, 2026-12-22, fresh copy in test-fixtures: before (read-only `sql`) COUNTS 395/394/14/566/355/394 (items/saves/folder paths/topic links/topic words/FTS rows), meta without schema_version, no backup file. First `status`: stderr "Upgraded the catalog structure to v1 (subject structure). Backup of the previous file: .../test-fixtures/catalog.db.bak-before-upgrade-v1-20261222-133355"; status 395 items, 394 instances. After: 395/394/13/566/355/394; every path kept its count minus the leading `Bookmarks|` segment, `''` 29 -> 40 (folder-root migration, QUIRK-002); meta schema_version 1 and folder_roots_version 1; 8 new tables. Backup read: 395/394/14/566/355/394, no schema_version, original paths. Second `status`: no upgrade line, still one backup. New catalog: 0 items, no backup, schema_version 1. Failure path (pre-made `subject_tags (x)` on a second copy): stderr "upgrading ... to v1 (subject structure) failed: no such column: instance_id. The catalog is unchanged at v0 and still works. Backup of the previous file: ...", status exit 0 with 395/394, no schema_version, `subjects`/`topic_groups` absent (rolled back); copy deleted. Real catalog and the default ~/.pre-kompl folder unchanged |
| AC-002 | GitHub topic words whose group is on at least 3 saves (a user setting) are grouped by spelling rules only, with variants and coverage shown | smoke | passed | Builder S2, upgraded copy: `subjects gather` lists 38 groups from 355 topic words on 48 GitHub saves; multi-variant groups llm (llm 11, llms 3; 13 saves), ai-agents (ai-agents 10, ai-agent 3; 12), agents (agents 6, agent 5; 10), claude-code (claude-code 6, claudecode 1; 7), open-source (open-source 6, opensource 1; 7), multi-agent (multi-agent 3, multiagent 1; 4), skills (skills 2, skill 1; 3); `ai` (14) and `artificial-intelligence` (5) separate. `--min-saves 5`: 19 groups; `--min-saves 0` and `2.5`: error, exit 1. All 45 variants are stored GitHub topic words (one `sql` IN-check: 45); spot checks llms 3, ai-agent 3, claudecode 1 |
| AC-003 | Topic words below the threshold are not grouped, and stay unchanged and searchable | smoke | passed | Builder S2: 310 ungrouped words (310 + 45 grouped variants = 355). `tradingview` (2 saves) is ungrouped and in no group; `search tradingview --status all` returns 10 hits including both saves carrying the topic (`--topic tradingview`: 2). COUNTS after gather: topic links 566, topic words 355; topic_groups, subject_tags, subjects, topic_group_variants, subject_changes all 0 (the gather wrote nothing) |
| AC-004 | Video tags, title words, sites and channels on at least 3 saves are counted as clues and never become variants | smoke | passed | Builder S2: clues at 3 saves: 35 video tags (hacking 10, kali linux 9, trading 9, ethical hacking 8, ...), 154 title words (trading 39, crypto 20, bot 17, ...; no English function word among them; top non-subject noise such as `best`, `found`, `page`, `com` is honest counts), 11 sites (youtube.com 77, github.com 76, doi.org 19, ...), 6 channels (The Inner Circle Trader 8, David Bombal 7, ...). Video tags `kali linux`, `ethical hacking`, `hacking`, `osint` are in no group's variants. Values such as `trading`, `ai`, `python` appear both as a clue and as a variant only because they are also stored GitHub topic words (variants come from topics only; IN-check above) |
| AC-005 | The gathered evidence reads as plain text and as JSON | smoke | passed | Builder S3: plain text shows heading with threshold and catalog figures, one line per group with variants and counts, the ungrouped count with the `--json` pointer, and "Clues (counted, never variants)" lists. `--json` piped to the node one-liner prints `3 38 310 video_tags,title_words,sites,channels` on the upgraded copy, and the same on a fresh not-yet-upgraded copy, where the upgrade line went to stderr only (stdout parsed); copy deleted afterwards |
| AC-006 | A new decision record replaces the deferral of 30 May 2026 and explains the subject design of Amendments 1 and 2 | manual (week close) | manual_pending (MT-003) | Builder: `docs/decisions/subject-design.md` written; `subject-authorities-deferred.md` marked superseded (2026-12-22) with a link to it; both links resolve (same folder). Owner's manual read pending at week close |

## Independent Review and Repair

Reviewer decision: pass with findings at week close (D-011; .project/weeks/week-01/runs/02-reviewer (lane A), git-ignored; no blocker for this Feature; findings routed to FU-009, FU-023, FU-024, FU-025)
Feature close readiness: Ready on builder evidence; independent review deferred to week close (D-011)
Review findings: none yet (week close). Builder reviewer focus to carry: in `openDb` the order is `upgradeSchemaIfNeeded` (read-write only), then the FTS and folder-root migrations, with no early return before the backup while steps are pending except a failed backup, which changes nothing; the step transaction covers the meta write; the read-only path is unchanged; the step-1 DDL against the ACs of FEATURE-005 to 008; the gather opens read-write but only SELECTs; `TITLE_STOP_WORDS` holds function words only (NFR-4); the JSON shape; the plural rule (`ies`>`y`, `es`, `s` but not `ss`, checked against the vocabulary); `SCHEMA_SQL` and the canonicalization meta insert still run before the upgrade (no-ops on an existing catalog); repeated backups while a step keeps failing (FU-013). The coordinator read the upgrade code at close and found the backup-first order and the rollback as planned.
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution: carried to the week-close reviewer (D-011)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-004` prints these lines):

- .project/features/FEATURE-004/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-004/runs/02-builder/: ok; Build status: Complete (TASK-010 to TASK-012; S1 to S3 passed, including the backup, second-open, new-catalog and failure-rollback runs)

## Branch and Close Evidence

Feature commit: bd0c620 (feature-branch tip the squash absorbed)
Squash commit: c32e8a1 on week-01-subject-mvp (post-commit note)
Squash content check: passed (`git diff --cached --quiet feature-FEATURE-004-subject-structure -- . ":(exclude).project"` exit 0)
Full suite (once, at close): `npm run typecheck` exit 0 on the weekly branch with the squash staged, 2026-12-22 13:41 (no automated suite exists; the week-close type-check still runs per D-011)
Lines added (product / verification / tooling): 507 / 0 / 0. Product: 457 TypeScript (src/subject-gather.ts +261 new, src/db.ts +181, src/cli.ts +15) and 50 docs (docs/decisions/subject-design.md +44 new, AGENTS.md +3 -2, docs/decisions/subject-authorities-deferred.md +2 -1, README.md +1), from `git diff --numstat` against 1a2ce52. Over the plan's ~330 + ~90 estimate on the TypeScript side: the step-1 DDL with its WHY comments, the gather's types, the stop-word list and the plain-text printer
Manual checks added (MT-...): MT-003 (AC-006, read the new decision record and the superseded note)
Skipped checks and reasons: independent reviewer and GitNexus detect_changes (week close, D-011); the busy-checkpoint backup failure (needs a second process holding the catalog; the code returns before any change; reviewer at week close)
Weekly branch: week-01-subject-mvp
Push result: skipped - no configured upstream (nothing is pushed before FU-001)
GitNexus diff impact: deferred to week close (D-011). Git-diff risk summary: src/db.ts gains `SCHEMA_STEPS` (step 1: 8 empty subject tables), `upgradeSchemaIfNeeded` and `backupStamp`, and `openDb` makes one added call on the read-write path before the FTS and folder-root migrations; `openDb`'s signature and read-only path are unchanged (8 direct callers, CRITICAL by count in the plan's impact run); new src/subject-gather.ts is read-only over existing rows and reached only through the new `subjects gather` command in src/cli.ts. No change to canonicalization, FTS_SCHEMA_VERSION, upsertInstanceFts, search, ingest or reclassify
Roadmap/docs update: roadmap not needed (M2 starts; no milestone, direction or question changed); docs updated by the Feature (docs/decisions/subject-design.md new and the deferral marked superseded; README and AGENTS.md command lines; AGENTS.md notes the numbered structure steps)
Continuity ledger pointers:
- Follow-ups (FU-...): FU-013 (new: repeated backups while an upgrade step keeps failing), FU-012 (unchanged, FEATURE-007)
- Lessons (LL-...): none
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-002 (new at planning: the owner's catalog still has the folder-root migration pending; it now runs after this Feature's backup), QUIRK-001
- Decisions (DEC-...): D-004, D-010, D-011, D-012
Closed at: 2026-12-22T13:41:32+03:00

## Checkpoint / Resume

Incomplete Tasks: none (TASK-010 to TASK-012 Complete in builder run 02)
Blockers: none
Known risks: first structure change since the search index (backup first; a failed migration must leave the catalog usable, NFR-2); read-only opens must never migrate; spelling rules can join words that differ in meaning (RA-2); no LLM, embedding or network in the gather (NFR-1)
Safe resume command: N/A - closed
