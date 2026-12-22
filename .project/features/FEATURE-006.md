# Feature Delivery Record: FEATURE-006

## Identity and Scope Snapshot

Epic: EPIC-002 The agent builds the subject list, and the user can always correct it
Feature: FEATURE-006 Corrections on request, with a change log and undo
Type: Feature
Outcome: At any time the user can tell their agent to rename, merge, split or retire a subject, edit its notes, or undo the last change; every change, automatic or asked for, is logged and can be undone, and a change the user asked for is never reversed by an automatic one.
Traceability (prd_link): PRD FR-10, FR-16; Amendment 1 FR-16; Amendment 2 FR-7 and FR-10 (amended), NFR-7, UJ-5, UJ-7
Week / queue position: week-02, lane A position 1 of 4 (A1) (lanes per D-011)
Feature branch: feature-FEATURE-006-corrections (worktree D:/pre-kompl-wt/FEATURE-006)
Weekly branch: week-02-subjects-current
Status: closed
Research: local-only - rename, merge, split, retire, note edits, the change log and undo are local code over the subject tables through the existing better-sqlite3 driver and the list rules of FEATURE-005 (checkListRules); no network, LLM or outside service is involved (NFR-1), so no current external fact could change the plan.
Implementation plan: .project/implementation-plan.md (planner run 01, Ready for builder); committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | Renaming a subject changes only its name; its identifier, variants and the saves it covers stay the same | smoke | passed | Builder run 02, fresh copy of the owner's catalog in test-fixtures/f006/s1/ (394 instances), with a hand-written list of 5 made-up subjects set through propose, trial run 1 and `single-run`, plus one tag batch (change #2). S1: rename of subject B (asked_by agent, change #3): the subject-to-word snapshot differs in one line, B's name; id and groups unchanged; coverage per subject identical; `status` byte-identical; `review --subject` shows the same tag under the new name. |
| AC-002 | Merging two subjects keeps every variant of both under one subject, and splitting moves chosen variants to a new subject with its own identifier | smoke | passed | S2: merge D into B (change #4): D retired, both ids kept, B holds both groups, coverage 14 = 7 + 7 (overlap 0 by SQL). Split of A on one spelling (change #5): new subject "Model families" with its own id, origin split, state set; the whole spelling group (2 words) moved; A kept its id and other 2 groups. |
| AC-003 | Retiring a subject leaves its topic words unmapped but searchable | smoke | passed | S3: retire C (change #6): `subjects list --json` shows C retired with 0 groups; the answer names the unmapped word; `search` on C's word still 10 hits and `--topic` still 8 (as before); status through topic words 35 to 32 and not yet tagged 357 to 360, the 3 saves only C covered (SQL). |
| AC-004 | A note edit, rename, merge or split that would break the list rules is refused with a clear message | smoke | passed | S4: empty "for" note refused `missing_for_note`; rename to another subject's name `duplicate_name`; rename to a variant of A `duplicate_variant`; split whose new name repeats a name (case only differs) `duplicate_name`; each exit 1, changed:false, snapshot identical, log count unchanged. Also seen: no_changes, same_subject, no_change, variant_not_held, unknown_subject, missing_asked_by, bad_shape. |
| AC-005 | Several changes can be applied in one step from a JSON file | smoke | passed | S5: one file with rename G, notes for G by its new name, and a split of A ("Retrieval methods") applied as changes #7 to #9 under one batch id; a second file whose step 2 has a blank "not for" note refused `missing_not_for_note: change 2 (notes)`, snapshot identical, log count unchanged (all or nothing). |
| AC-006 | Every change is logged with old value, new value, date and who asked; the log can be read, and undo reverses the last change so every word maps as before | smoke | passed | S6: `subjects log --json` lists rows 9 to 1 newest first with id, date, action, asked_by, batch id, subject, old, new and undone_at (tag_batch rows summarised with a pointer to `review --batch`), next_undo #9. Repeated `undo --asked-by user`: after #7, #6 (retire, group back with its old id), #5 (split, only the new subject deleted), #4 (merge) and #3 (rename) the snapshot equals the one taken before that change, timestamps included; #2 undone as `tag_batch_undo` with status back to the state before the batch; #1 `list_set` refused `cannot_undo`. |
| AC-007 | A change the user asked for is marked as theirs, and an automatic change that would reverse it is refused | smoke | passed | S7: user rename of A (change #18); an agent file renaming A back refused `protected_user_change` naming A, change #18 and its date; `undo --asked-by agent` refused the same; `undo --asked-by user` restored the old name. User merge D into B (#20): an agent split taking the moved group and an agent retire of B both refused `protected_user_change`; an agent rename of B allowed (#21); two user undos brought the snapshot back to the start. |

## Independent Review and Repair

Reviewer decision: pass with findings (week-02 reviewer run 01, .project/weeks/week-02/runs/01-reviewer/, D-011)
Feature close readiness: Ready on builder evidence; independent review deferred to week close (D-011)
Review findings: Pass with findings: should-fix, a user's undo of an agent change protects nothing (`userFacts` reads no undo rows), owner chose to fix next week (FU-053, D-036); nit, the subject-id regex in `listProblems` also rewrites quoted names (FU-056)
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution: carried to the week-close reviewer (D-011)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-006` prints these lines):

- .project/features/FEATURE-006/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-006/runs/02-builder/: ok; Build status: Complete (TASK-015, TASK-016, TASK-017, TASK-030; S0 to S7 and R1 passed)

## Branch and Close Evidence

Feature commit: 30c8187 (feature-branch tip the squash absorbed; it merges the weekly branch at 1b8884d)
Squash commit: 5d63770 on week-02-subjects-current (post-commit note)
Squash content check: passed (`git diff --cached --quiet feature-FEATURE-006-corrections -- . ":(exclude).project"` exit 0, after the weekly branch was merged into the feature branch to join lane B's src/cli.ts block)
Full suite (once, at close): `npm run typecheck` exit 0 on the weekly branch with the squash staged, 2026-12-22 (no automated suite exists; the week-close type-check still runs per D-011)
Lines added (product / verification / tooling): 797 / 0 / 0. Product: src/subject-corrections.ts +746 (new), src/cli.ts +29, docs/decisions/subject-design.md +13 -4, README.md +3, AGENTS.md +3 -1. Inside the plan's 650 to 800
Manual checks added (MT-...): none (every AC has smoke proof)
Skipped checks and reasons: independent reviewer and GitNexus detect_changes (week close, D-011); the `state_changed` refusal (no writer can make the drift through the product; it could only be forced by editing a copy by hand; code-read only, risk low, the week reviewer reads it)
Weekly branch: week-02-subjects-current
Push result: skipped - no configured upstream (nothing is pushed before FU-001)
GitNexus diff impact: deferred to week close (D-011). Git-diff risk summary: new src/subject-corrections.ts reached only through three new `subjects` subcommands (`change`, `log`, `undo`); no existing function edited (checkListRules, buildTopicIndex, undoBatch and coveredByTopicMapping reused as they are); writes only subjects, topic_groups, topic_group_variants and subject_changes, plus subject_tags through undoBatch for a tag-batch undo; no instance, item, FTS, folder or topic row written; no schema step
Roadmap/docs update: roadmap not needed (M3 advances); docs updated by the Feature (subject-design.md, README command rows, AGENTS.md subcommands and code layout, part of FU-023); the skill still does not teach change, log and undo (FU-020)
Continuity ledger pointers:
- Follow-ups (FU-...): FU-027 (new: a set list that already breaks the rules blocks corrections, FEATURE-010), FU-017 (log reader and undo rules decided), FU-019 (tags stay put; FEATURE-010 reads the merge and split rows), FU-020 (the commands exist; the skill is unchanged), FU-023 (AGENTS.md part done)
- Lessons (LL-...): none
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-001
- Decisions (DEC-...): D-010, D-011
Closed at: 2026-12-22T20:02:43+03:00

## Checkpoint / Resume

Incomplete Tasks: none (TASK-015, TASK-016, TASK-017 and TASK-030 Complete in builder run 02)
Blockers: none
Known risks: undo must restore mappings exactly (snapshot diffs empty for every kind); the asked_by mark is only as true as the agent's word (FU-020)
Safe resume command: none (closed; week-02 squash-merged into main)
