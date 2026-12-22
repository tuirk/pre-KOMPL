# Feature Delivery Record: FEATURE-008

## Identity and Scope Snapshot

Epic: EPIC-002 The agent builds the subject list, and the user can always correct it
Feature: FEATURE-008 Tag everything in batches, with unsure kept apart and batch undo
Type: Feature
Outcome: Once the list is set, the agent tags the remaining saves in batches under the same quote and thin-evidence checks; saves the trial runs disagreed on are stored as unsure; each batch is logged and can be undone; and the status command shows saves with a subject, unsure, no subject fits and not yet tagged.
Traceability (prd_link): Amendment 1 FR-16, FR-20, FR-22; Amendment 2 Change 1 step 8, FR-21 and FR-22 (amended), FR-26, FR-27
Week / queue position: week-01, lane A position 4 of 7 (A4, MVP; lanes per D-011)
Feature branch: feature-FEATURE-008-tag-all (worktree D:/pre-kompl-wt/FEATURE-008; kept until week-close cleanup)
Weekly branch: week-01-subject-mvp
Status: closed
Research: local-only - batch intake, the reused quote and thin-evidence checks, the batch log and undo, tag review and status counts are local code over catalog rows and the subject tables through the existing better-sqlite3 driver; the agent's tagging comes from the user's own agent, never an LLM inside pre-KOMPL (NFR-1).
Implementation plan: .project/implementation-plan.md (planner run 01, Ready for builder); committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | Bulk tagging is refused until the trial is recorded (two runs or "single run") and the list is set; afterwards the agent can submit tags in batches | smoke | passed | Builder run 02, copy A (fresh copy of the owner's catalog, 394 instances). S1: with no trial, `subjects tag batch0.json` refused `no_trial` (exit 1; `--json` gives `{ stored: false, problems: [ { rule: "no_trial" } ] }`) and `subjects queue` refused `no_trial`; subject_tags 0 and tag_batch% log rows 0. After `subjects trial`: tag refused `trial_not_complete`, queue `--json` refused the same. Run 1 and run 2 (fresh, 8 saves D1-D8 changed) gave agreement 22 of 30 (73.3%), fix round allowed, list still proposed: tag and queue refused `list_not_set` (message points to `propose` or `set`; `--json` `{ stored: false, problems: [ { rule: "list_not_set" } ] }`), still 0 batch rows. After `subjects set` (22 subjects): `queue --json --limit 400` gave remaining 356 = 394 - 38 covered (SQL count 38), 0 covered saves, all 50 build and 30 trial saves, id order, 22 subjects with notes; plain `queue` printed "356 saves still to tag (showing 50)" and 50 lines; batches then stored (S2). S5 copy C (single run): queue and a 3-tag batch accepted. |
| AC-002 | Every batch tag goes through the quote check and the thin-evidence rule, and saves the two trial runs disagreed on are stored as unsure | smoke | passed | S2 copy A, batch-bad (7 mistakes) refused exit 1 naming `unknown_subject`, `missing_quote`, `quote_too_short`, `missing_wish`, `duplicate_save`, `unknown_save`, `covered_by_topic`; counts 60 tags / 1 log row before and after. `no_tags` and `bad_shape` refusals seen. Batch 1 (10 tags) stored bat_20aa0333-bda: T1 subject/quote_found/title (lower-cased quote, punctuation changed); F no_fit/quote_only_in_folder, wish "AI agents", subject null; I no_fit/quote_not_found; N no_fit/agent_no_fit; Dd unsure/dead_page, Cybersecurity kept; X1 (D1) unsure/trial_disagreed, Linux kept; A (agreed trial save) subject; remaining 346 = 356 - 10. Re-send refused 10 x `already_tagged` naming bat_20aa0333-bda. Batch 2 `--min-own-text 9` stored bat_90cd7cda-76b: S (own text 8) unsure thin text, X2 (D2, run 2's answer) unsure "the two trial runs disagreed", T2 with a subject, "340 saves still to tag". Rows: b1 subject 5/no_fit 3/unsure 2, b2 subject 4/unsure 2; all 16 made_by agent, trial_run_id NULL; trial rows still 60. Snapshots of instances (id, title, topics) and items (id, folder path) diff exit 0 after S2 and after S3. S5 copy C (single-run trial, list_set single_run 1): 3 saves (all trial saves) stored as subject/quote_found, none trial_disagreed. |
| AC-003 | Each batch is logged with its saves, subjects, agent-made mark and date, and the user can undo a whole batch | smoke | passed | S3 copy A log: row 1 list_set, rows 2-3 tag_batch, asked_by agent, made_by agent, 2026-12-22, n 10 and 6, with trial id, min_own_text and counts; json_each lists every save, subject and outcome. `undo-batch bat_90cd7cda-76b`: "6 tags removed ... (346 saves still to tag)"; b2 rows 0; batch 1 rows byte-identical (diff exit 0); queue remaining 346 holds all 6 b2 saves again; b2 log row undone_at set and new tag_batch_undo row (asked_by user, undoes_change_id 3, tags_removed 6, the 6 saves); `review --batch` b2 still shows its 6 tags marked undone. Undo again refused `batch_already_undone`; `bat_nope` refused `unknown_batch` (exit 1). Re-tag S alone (batch3, `--min-own-text 9`): accepted, unsure thin text. |
| AC-004 | Tags can be reviewed by batch and by subject, and doing so is never required | smoke | passed | S3.2 copy A: `review` listed 2 batches newest first with counts, per-subject sure/unsure, and the four counts; `review --batch` b1 showed its 10 tags with titles, outcome, subject or wish, quote, check and unsure reason; `review --subject linux` and `--json`: T1 and T2 sure, X1 under "Unsure (shown apart)" with trial_disagreed. `--batch nope` refused `unknown_batch`, `--batch` with `--subject` refused `bad_shape`, unknown subject refused `unknown_subject`. Counts 76 tags / 3 log rows before and after review. S1-S2 gated, stored and checked with no review call (never required). |
| AC-005 | The status command shows, separately, saves with a subject, unsure saves, saves where no subject fits, and saves not yet tagged | smoke | passed | S4 copy A `status` (lines above `Subject tags` identical to status-0 in all 4 later outputs): S0 no list yet 0 (0, 0) / 0 / 0 / 394; after set (list set, 22 subjects) 38 (38 topic, 0 tagged) / 0 / 0 / 356; after S2 47 (38, 9) / unsure 4 (Dd, X1, S, X2) / no fit 3 (F, I, N) / 340; after undo 43 (38, 5) / 2 / 3 / 346; after re-tag S 43 (38, 5) / 3 / 3 / 345 (SQL: subject 5, unsure 3, no_fit 3); each adds to 394. Empty catalog copy E: all four 0, no list yet, no error. Copy C after 3 tags: 41 (38, 3) / 0 / 0 / 353. |

## Independent Review and Repair

Reviewer decision: pass with findings at week close (D-011; .project/weeks/week-01/runs/02-reviewer (lane A), git-ignored; no blocker for this Feature; findings routed to FU-009, FU-023, FU-024, FU-025)
Feature close readiness: Ready on builder evidence; independent review deferred to week close (D-011)
Review findings: none yet (week close). Builder reviewer focus to carry: the gate order in `tagGate` (a trial with the fix round open is refused `list_not_set`); `setListTrial` reads the newest `list_set` row's trial, and `trialDisagreed` is empty for a single run; the `trial_disagreed` override comes after `checkTag` and only when the outcome is not already unsure; `saveSubjectStates` precedence (live batch tag, then topic mapping, then untagged; trial tags ignored); `undoBatch` deletes only `batch_id = ?` rows in one transaction with both log writes (its already-undone check reads before the transaction; single process); `printSubjectTags` appended after "By ingest status", with a v0 "not available" branch not exercised; the refusal JSON false key per command (`stored`, `undone`, `shown`), a builder choice; batch ids keep the hyphen of `randomUUID().slice(0, 12)` like the other ids. The coordinator read `undoBatch` at close.
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution: carried to the week-close reviewer (D-011)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-008` prints these lines):

- .project/features/FEATURE-008/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-008/runs/02-builder/: ok; Build status: Complete (TASK-020, TASK-021; S0 to S5 passed)

## Branch and Close Evidence

Feature commit: 5210093 (feature-branch tip the squash absorbed)
Squash commit: aa5ee04 on week-01-subject-mvp (post-commit note)
Squash content check: passed (`git diff --cached --quiet feature-FEATURE-008-tag-all -- . ":(exclude).project"` exit 0)
Full suite (once, at close): `npm run typecheck` exit 0 on the weekly branch with the squash staged, 2026-12-22 15:14 (no automated suite exists; the week-close type-check still runs per D-011)
Lines added (product / verification / tooling): 758 / 0 / 0. Product: 744 TypeScript (src/subject-tagging.ts +682 new, src/cli.ts +39, src/commands.ts +23) and 14 docs (docs/decisions/subject-design.md +9 -2, README.md +5 -1). Over the plan's 450-600: one statement per line and the three review views; no scope added
Manual checks added (MT-...): none (every AC has smoke proof)
Skipped checks and reasons: independent reviewer and GitNexus detect_changes (week close, D-011); the status "not available" branch for a v0 catalog whose upgrade could not back up (not in the smoke plan)
Weekly branch: week-01-subject-mvp
Push result: skipped - no configured upstream (nothing is pushed before FU-001)
GitNexus diff impact: deferred to week close (D-011). Git-diff risk summary: new src/subject-tagging.ts (`subjects queue`, `tag`, `undo-batch`, `review`, and the shared reads `tagGate`, `trialDisagreed`, `saveSubjectStates`, `subjectCounts`, `undoBatch`) reached only through new `subjects` subcommands and one appended call in `cmdStatus` (src/commands.ts; impact LOW, one caller); writes go only to subject_tags and subject_changes, each in one transaction; src/subject-trial.ts, src/subject-checks.ts, src/db.ts and src/search.ts unchanged (empty stat); snapshots show no instance or item change
Roadmap/docs update: roadmap not needed (M2 advances; the product chain of the MVP is complete, the harness and the test remain); docs updated by the Feature (subject-design.md, README command and status rows)
Continuity ledger pointers:
- Follow-ups (FU-...): FU-018 (closed: decided and built here), FU-017 (extended with `tag_batch` and `tag_batch_undo`), FU-019 (new at planning), FU-015 (extended with this Feature's commands and rule ids), FU-013 and FU-016 (unchanged)
- Lessons (LL-...): none
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-001, QUIRK-002
- Decisions (DEC-...): D-010, D-011, D-012
Closed at: 2026-12-22T15:14:29+03:00

## Checkpoint / Resume

Incomplete Tasks: none (TASK-020 and TASK-021 Complete in builder run 02)
Blockers: none
Known risks: batch undo must restore exactly the state before the batch, including no-fit and unsure answers; bulk tagging costs the user's agent time and tokens (RA-6, RA-17), so batches let the agent stop and go on; the unsure share can be high on catalogs with thin titles (the MVP test caps it at 15%); FU-018 (trial tags and reuse of the checks) is this Feature's to settle
Safe resume command: N/A - closed
