# Feature Delivery Record: FEATURE-010

## Identity and Scope Snapshot

Epic: EPIC-003 Subjects on every save, checked by code
Feature: FEATURE-010 Tags follow list changes, and new saves wait for tagging
Type: Feature
Outcome: After a later import, new topic words that are already variants map by themselves, other new topic words wait in the review list and new saves wait in the tagging queue, with both counts shown; agent tags follow list changes; and the whole list can be read in one view and exported.
Traceability (prd_link): PRD FR-14, FR-15; UJ-2; Amendment 1 FR-14, FR-24; Amendment 2 Change 1 step 11, FR-31 (new saves); decision D-002
Week / queue position: week-02, lane A position 3 of 4 (A3; lanes per D-011)
Feature branch: feature-FEATURE-010-tags-follow (worktree D:/pre-kompl-wt/FEATURE-010)
Weekly branch: week-02-subjects-current
Status: Done
Research: local-only - mapping known topic variants at ingest, the review list, the tagging queue, tags following list changes and the list export are local code over the catalog through the existing better-sqlite3 driver and the existing ingest pipeline; no new outside API is involved, so no current external fact could change the plan.
Implementation plan: committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | A new topic word that is already a variant of a subject maps to it on import with no action from anyone | smoke | passed | Builder run 02, S1 on a fresh copy of the owner catalog (394 saves) with a hand-set 5-subject list: offline stub ingest of 4 GitHub repos + 1 web save (stub log named only those 5 addresses, 8 GitHub API calls answered locally). repo-one carries the stored word `ai-agents` and maps at once; repo-four carries `AI_Agents` (not a catalog word before the run), which joined subject S by spelling (summary: "Joined by spelling: 1 word (AI_Agents -> S)"). `search "" --subject S` and a keyword search for S's name both list repo-one and repo-four with origin `topic`, no `rebuild-fts`. `subjects log` shows the `import_join` row (by run); `subjects undo --asked-by agent` reversed it (repo-four back in the queue, out of `--subject S`); re-running the stub ingest joined nothing (undone word not rejoined), 0 instances created, same counts |
| AC-002 | New topic words that match no variant wait in the review list, new uncovered saves wait in the tagging queue, and the import summary and status show both counts | smoke | passed | S1: summary "Waiting for review: 1 word in 1 group" (`f010-quarkweave`, 3 saves, 3 since the list was set; the one-off `f010-oneoff` is not listed) and "Waiting to be tagged: 364 saves, 3 from this import"; `subjects queue --json` remaining 364 lists repo-two, repo-three and the web save, not repo-one or repo-four; `subjects new-words --json` shows only the new group, while `subjects gather` has 33 older unmapped groups at the threshold that do not appear; `status` shows "Not yet tagged: 364" and "Topic words waiting for review: 1 (in 1 group)". S4 on a second fresh copy with no list: no Subjects block, no review line, `subject_changes` and `topic_group_variants` stay 0, `new-words` refused `list_not_set` (exit 1) |
| AC-003 | Agent tags follow their subject through renames and merges; when a subject is split or retired, its tagged saves return to the tagging queue | smoke | passed | S2 (all `asked_by: agent`): rename S -> `review --subject <new name>` shows A, `search --subject` count 14 unchanged. Merge T into S -> review S shows A, B, C, T none; `search --subject S` lists B and C with origin `agent`; log shows the merge plus `tags_follow` "2 tags moved"; status "With a subject" unchanged (34). Retire U -> D in the queue, `tags_follow` "1 save returned"; tagged 5 -> 4 (not-yet-tagged rose by 3, not 1, because retiring U also unmapped its topic word `rag`, which covered 2 GitHub saves: FEATURE-006 behaviour). Split V's `finance` group into W -> E back in the queue, V set with `trading`, W no tags. Three newest-first undos (split, retire, merge), one each, no `state_changed`; live-tag snapshot byte-identical to step 0, `subjects counts --json` equal to step 0 by subject id (only the rename's name and sort order differ, as planned). S2b: retire U, `undo-batch` D's batch, `subjects undo` -> retire reversed, 0 tags back, D stays not yet tagged. FTS check: `subject_names` hash equal before and after `rebuild-fts` on a copy |
| AC-004 | The whole list (names, variants, notes, states and origins) can be read in one view and exported as a plain file | smoke | passed | S3 (after one more merge so a retired subject exists): `subjects list --out test-fixtures/f010/list.txt` printed "Wrote 5 subjects"; the file holds all 5 subjects (4 set, 1 retired; `SELECT COUNT(*) FROM subjects` = 5) with name, state, origin, For, Not for and topic groups with variants, and equals the screen view byte for byte. Second run refused `file_exists`, exit 1, file md5 unchanged. `subjects list --json --out list.json` equals `subjects list --json` stdout |

## Independent Review and Repair

Reviewer decision: pass (week-02 reviewer run 02, .project/weeks/week-02/runs/02-reviewer/, D-011)
Feature close readiness: closed on builder evidence; review deferred to week close (D-011)
Review findings: Pass: AC-001 to AC-004 confirmed; the join guard, never-drop around afterImport and the additive JSON shapes hold; the FU-027 bridge case read and sound
Automatic repair attempts: 0
Repair history:
Reviewer-attention resolution: carried to the week-close reviewer: undoLast follow ordering and the batchUndone skip, the joinKnownSpellings guard (bridge case unsmoked), never-drop around afterImport, additive JSON shapes, list screen output unchanged, the offline stub's placeholder token

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-010` prints these lines):

- .project/features/FEATURE-010/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-010/runs/02-builder/: ok; Build status: Complete (TASK-024, TASK-025, TASK-026; S0-S4 passed; `npm run typecheck` exit 0)

## Branch and Close Evidence

Feature commit: 2cd8dc5
Squash commit: f9faaf2 on week-02-subjects-current (post-commit note; lands with the next commit)
Squash content check: `git diff --cached --quiet feature-FEATURE-010-tags-follow -- .` exit 0
Full suite (once, at close): `npm run typecheck` exit 0 in the worktree before the Feature commit and in D:/pre-kompl with the squash staged
Lines added (product / verification / tooling): builder run 02: 569 / 0 committed (+44-line git-ignored stub `test-fixtures/f010/offline-ingest.ts`) / 0. src 552 (subject-import.ts 237 new, subject-corrections.ts 206, subject-list.ts 36, commands.ts 30, cli.ts 12, orchestrator.ts 13, types.ts 11, subject-tagging.ts 5, subject-digest.ts 2), docs 17 (subject-design.md 8, README.md 7, AGENTS.md 2). Over the plan budget of about 380 product lines: the tag-follow undo path and the import module are larger than estimated
Manual checks added (MT-...): none
Skipped checks and reasons: builder run 02: the FU-027 bridge case (a new word joining two subjects' groups) and a forced failure of the post-import step were not smoked (plan: reviewer reads the code); real GitHub API not called (owner rule)
Weekly branch: week-02-subjects-current
Push result: not pushed (no push without the owner's go)
GitNexus diff impact: deferred to week close (D-011); builder re-ran impact on undoLast, applyChanges, ingestFolder (LOW)
Roadmap/docs update: README, AGENTS.md, docs/decisions/subject-design.md (builder run 02); roadmap unchanged
Continuity ledger pointers:
- Follow-ups (FU-...): FU-027 closed; FU-021 (Haiku rerun with the fixed skill noted 2026-12-22); FU-039 (new, builder run 02: notes-file re-ingest adds duplicate save events); FU-019, FU-027, FU-032 built as planned (FEATURE-010 halves); FU-037, FU-038 unchanged
- Lessons (LL-...):
- PRD / architecture deviations (DEV-...):
- App / tool quirks (QUIRK-...):
- Decisions (DEC-...):
Closed at: 2026-12-22T21:55:00+03:00

## Checkpoint / Resume

Incomplete Tasks: none
Blockers: none
Known risks: out-of-order undo of a split or retire after a later batch is refused `state_changed` (untested); spelling joins can join different meanings (undoable); FU-038 baseline; FU-039
Safe resume command: none (closed; week-02 squash-merged into main)
