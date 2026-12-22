# Feature Delivery Record: FEATURE-009

## Identity and Scope Snapshot

Epic: EPIC-003 Subjects on every save, checked by code
Feature: FEATURE-009 Search by subject, with unsure tags shown apart
Type: Feature
Outcome: A search by subject finds every save that has the subject, through a topic variant or an agent tag, shows which way each save got it, shows unsure tags apart, and lists subject counts among the facets; original topics and folders stay unchanged.
Traceability (prd_link): PRD FR-11, FR-12 (amended), UJ-3; Tech notes "Search"; Amendment 2 FR-27
Week / queue position: week-02, lane A position 2 of 4 (A2; lanes per D-011)
Feature branch: feature-FEATURE-009-subject-search (worktree D:/pre-kompl-wt/FEATURE-009)
Weekly branch: week-02-subjects-current
Status: closed
Research: local-only - subject names in the FTS5 index (a column-set change through FTS_SCHEMA_VERSION and upsertInstanceFts), the subject filter, origins, unsure display and facet counts are local code over the catalog through the existing better-sqlite3 driver; search must stay free of network calls (AGENTS.md), so no current external fact could change the plan.
Implementation plan: committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | Filtering a search by a subject returns every save mapped through one of its topic variants and every save the agent tagged with it, shows which way each save got the subject, and shows unsure tags apart from sure ones | smoke | passed | Builder run 02, fresh copies of the owner's catalog in test-fixtures/f009/ (394 instances), with an invented list of 5 subjects set through the subject run; subject S has the spelling groups ai-agents/ai-agent and agents/agent. S3: save A tagged S (sure), save B tagged S with `--min-own-text 100000` (unsure, thin text). `search "" --subject S` gave 20 items (19 through topic words, origin topic, and A, origin agent), `unsure_items` [B], `unsure_count` 1; by id and by a mis-spaced mixed-case name the JSON is identical; 20 equals `subjects counts` for S; plain text shows the subject lines and the unsure section apart. Unknown name and a copy with no list give their errors (exit 1). |
| AC-002 | A keyword search for a subject's name also finds saves that have the subject only through a variant or an agent tag | smoke | passed | S2: right after `subjects set`, with no `rebuild-fts`, a keyword search for S's name found the 19 saves that SQL expects through topic words (while only proposed, 0). S3: a keyword search for S's name found 20 (the topic saves and the agent-tagged A), not relaxed; the unsure B is left out of keyword search by design (sure subjects only). |
| AC-003 | Search results show subject counts among the facets, as plain text and as JSON | smoke | passed | S3: a broad keyword search lists all 5 subjects in `facets.subject` (JSON) and prints `--subject:` lines (plain); the facet counts equal `subjects counts` for each (20, 13, 10, 8, 7). |
| AC-004 | Original folder paths and topics are unchanged, and the folder and topic filters return the same results as before | smoke | passed | S0 on unchanged code and S1/S5 on the new code: folder filter (101 saves), topic filter (25), topic with keyword (2), keyword alone (89) and keyword with creator (3) give the same ids in the same order with the same folders and topics before any list is set; after the list is set and changed, folder and topic filter results are the same ids in the same order (S5); hashes of every item's folder path and every instance payload equal S0; `rebuild-fts` and the per-change sync give the same subject-name hash. Caveat (reviewer, week close): with a keyword, once subject names are in the index, near-tied results reorder slightly (bm25 length; "trading" 9 of 89 positions moved, same set and count, top hits unchanged); recorded in subject-design.md. Keyword with `--folder` crashes before and after this Feature (FU-036). |
| AC-005 | A change to the list (rename, merge, split, retire or undo) or a tag change shows in search results at once | smoke | passed | S4, no `rebuild-fts` anywhere: rename (new name 20, old name 0), merge (24, the union), split (13 and 10), retire (name 0; `--topic` still the same 10 in order) each show in the next keyword and filter search, and each undo restores it; tag batch on a partial save shows with `--status all` (21) and as "1 partial match hidden" by default, `undo-batch` removes it; tag batch on an ok save (21) then `subjects undo --asked-by user` (20). End state equals the state after S3. |

## Independent Review and Repair

Reviewer decision: pass with findings (week-02 reviewer run 02, .project/weeks/week-02/runs/02-reviewer/, D-011)
Feature close readiness: Ready on builder evidence; independent review deferred to week close (D-011)
Review findings: Pass with findings: FU-036 (pre-existing folder-keyword crash) confirmed and fixed before the merge (b393309); nit, unsure_items have no hidden-partial count (FU-056); bm25 near-tie reorder stays a recorded caveat
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution: carried to the week-close reviewer (D-011)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-009` prints these lines):

- .project/features/FEATURE-009/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-009/runs/02-builder/: ok; Build status: Complete

## Branch and Close Evidence

Feature commit: 56d239a (feature-branch tip the squash absorbed; it merges the weekly branch at cd3bd18)
Squash commit: ad1cb91 on week-02-subjects-current (post-commit note)
Squash content check: passed (`git diff --cached --quiet feature-FEATURE-009-subject-search -- .` exit 0, after the weekly branch was merged into the feature branch)
Full suite (once, at close): `npm run typecheck` exit 0 on the weekly branch with the squash staged, 2026-12-22 (no automated suite exists; the week-close type-check still runs per D-011)
Lines added (product / verification / tooling): 410 / 0 / 0. src 395 (search.ts 173, db.ts 117, commands.ts 80, subject-corrections.ts 8, subject-tagging.ts 8, subject-list.ts 4, subject-trial.ts 4, cli.ts 1) and docs 15 (subject-design.md 7, AGENTS.md 4, README.md 4)
Manual checks added (MT-...): none (every AC has smoke proof)
Skipped checks and reasons: independent reviewer and GitNexus detect_changes (week close, D-011); the missing-subject-tables path and a save with both a tag and a topic link for one subject (code-read only, as planned); keyword with `--folder` (crashes before and after, FU-036)
Weekly branch: week-02-subjects-current
Push result: skipped - no configured upstream (nothing is pushed before FU-001)
GitNexus diff impact: deferred to week close (D-011). Planner evidence: `searchCatalog` LOW (one caller); `upsertInstanceFts` and `migrateInstancesFtsIfNeeded` CRITICAL by reach, signatures unchanged; FTS_SCHEMA_VERSION 2 to 3 rebuilds the index on the next read-write open (S1: 394 rows for 394 instances); only `instances_fts` rows are rewritten (item and payload hashes unchanged)
Roadmap/docs update: roadmap not needed (M3 advances); docs updated by the Feature (README search lines, AGENTS.md search flag, FTS rule and FU-031 lines, subject-design.md); the skill does not teach `--subject` yet (FU-033)
Continuity ledger pointers:
- Follow-ups (FU-...): FU-032 (new: later subject writers call `syncSubjectFts`; set subjects only until FEATURE-010), FU-033 (new: the skill teaches subject search), FU-036 (new: keyword with `--folder` crashes, pre-existing), FU-031 (closed: AGENTS.md lines landed)
- Lessons (LL-...): none
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-001
- Decisions (DEC-...): D-010, D-011
Closed at: 2026-12-22T20:42:24+03:00

## Checkpoint / Resume

Incomplete Tasks: none (TASK-022 and TASK-023 Complete in builder run 02)
Blockers: none
Known risks: a later subject writer that skips `syncSubjectFts` makes keyword search drift (FU-032; `rebuild-fts` repairs it)
Safe resume command: none (closed; week-02 squash-merged into main)
