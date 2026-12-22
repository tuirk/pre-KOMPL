# Feature Delivery Record: FEATURE-013

## Identity and Scope Snapshot

Epic: EPIC-003 Subjects on every save, checked by code
Feature: FEATURE-013 Upkeep after each sync - wishes, re-tags, retries and retirement
Type: Feature
Outcome: After each sync or import, the agent's upkeep run adds a subject for each group of 3 or more wished-for subjects, re-tags the saves a new subject affects, retries unsure saves at most twice, retires subjects left empty for two syncs, and makes the one new proposal the digest asked for; every change is logged and can be undone.
Traceability (prd_link): Amendment 2 Change 1 steps 9 and 11, FR-29, FR-31, NFR-7; UJ-2, UJ-6
Week / queue position: week-02, lane A position 4 of 4 (A4; lanes per D-011)
Feature branch: feature-FEATURE-013-upkeep (worktree D:/pre-kompl-wt/FEATURE-013)
Weekly branch: week-02-subjects-current
Status: Done
Research: local-only - wishes, grouping, re-tag lists, retries, retirement and the re-proposal run are local code over the catalog through the existing better-sqlite3 driver, the list rules and the trial; no outside API is involved, so no current external fact could change the plan.
Implementation plan: committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | The product gives the agent the wished-for subjects of no-fit saves as JSON and accepts its grouping by meaning; a group on 3 or more saves (a setting) becomes a new subject only through the list rules, logged and undoable. | smoke | passed (builder smoke; reviewer at week close, D-011) | S1 on the synthetic catalog `test-fixtures/f013/s` (27 saves, list Gardening / Bread baking / Cycling / Chess openings set by the first-time chain). `subjects wishes --json` listed the 9 no-fit saves (H1-H4, O1-O3, X1, X2) with a tally by spelling, `used` 0. `add-wished` with Beekeeping [H1-H4] and Origami [O1, O2]: Beekeeping added (set, origin `wish`, change #3 `add` by `run`), Origami in `below_threshold`. Refusals, nothing written (3 changes, 5 subjects before and after): `duplicate_name` ("Gardening" on X1, X2, O3), `not_a_wish` (B1), `wish_already_used` x4 (Beekeeping again). `subjects undo --asked-by agent` undid #3 (`undo` row #4), list back to 4 set, `wishes` listed 9 again; Beekeeping re-added as change #5 |
| AC-002 | After a new subject, the product lists for re-tagging the no-fit saves, the unsure saves and every save whose own text names the new subject or one of its variants. | smoke | passed (builder smoke; reviewer at week close, D-011) | S1 step 5: `queue --retag --json` held 12: H1-H4, O1-O3, X1, X2 (`no_fit_after_new_subject`), D1, D2 (`retry`, retries 0), G6 (`names_new_subject`, current subject Gardening); no B, C or other G save. Step 6: `tag retag1.json --retag` stored bat_2c5237cc-527 with 5 replaced rows; `review --subject Beekeeping` 5 sure, Gardening lost G6; `search "" --subject Beekeeping` 5 hits, keyword `search beekeeping` 5 (index in step); offer down to 7. Step 7: `undo-batch` reported 5 removed, 5 restored; the live-tag snapshot (ids, batches, times) was byte-equal to the one before step 6; retag1 sent again (bat_962b1cc2-94e). Step 8: plain `tag` on H1 refused `already_tagged` with the `--retag` hint; `tag --retag` on B1 refused `not_offered` |
| AC-003 | Unsure saves are offered for a retry with the current list at most twice; after that they stay unsure and are no longer offered. | smoke | passed (builder smoke; reviewer at week close, D-011) | S2 step 1: D1 re-tagged once (stored, still unsure `dead_page`; `queue --retag` showed retries 1), twice (D1 no longer listed; `not_offered.retry_limit` 1), a third time refused `retry_limit` ("stays unsure: it was retried twice") |
| AC-004 | A subject with no saves after two upkeep runs is retired and logged, and undo brings it back. | smoke | passed (builder smoke; reviewer at week close, D-011) | S2: upkeep run 1 empty [Chess openings], nothing retired. `add-wished` Origami [O1-O3] added after run 1 (change #11). Run 2 retired Chess openings (change #12 `retire` by `run`); Origami empty but kept (not in run 1's list). `subjects undo --asked-by agent` set Chess openings again. Run 3 kept Chess (`kept_after_undo`) and retired Origami (empty at runs 2 and 3, change #14). Checklist printed with the 5 ordered steps |
| AC-005 | When the re-proposal flag is set, the upkeep run asks the agent for one new proposal, which passes the list rules, the trial and at most one fix round before it replaces the list; tags on subjects that keep their identifier stay, and the saves of dropped subjects return to the tagging queue. | smoke | passed (builder smoke; reviewer at week close, D-011) | S3: counts `--max-share 10` set the flag (Beekeeping 18.5%). User rename Bread baking -> Breadmaking (#15); a proposal naming "Bread baking" refused `protected_user_change` (drops Breadmaking), flag still set. `propose repro.json` stored `reproposal: true`, kept 4, new 1 (Woodworking, `proposed`), dropped 1 (Cycling); counts then showed flag clear with `cleared_at` and not judged "a new proposed list is already waiting"; a second propose refused `reproposal_waiting`. Old list in use: `queue --json` passed its gate, `search "" --subject Cycling` 5 hits, `digest --write` wrote, upkeep skipped retirement. `trial --size 6` drew smp_cd7fe7c2-045 with the staged ids (Gardening sub_9010c804-fc6, Woodworking sub_820f4449-97d) and staged notes. Runs 1 and 2 (fresh): no-fit 25%, one fix round allowed. Fix round renamed Woodworking -> "Woodwork and carpentry" (`fix_round` #17, Woodworking retired, new id sub_fb00c888-a5d); a second propose refused `fix_round_used`. `subjects set`: 4 kept ids set, Cycling retired, the new subject set; the 22 live tags off Cycling byte-equal to the snapshot before the proposal; C1-C5 in `subjects queue`; log shows `reproposal`, `fix_round`, `list_set` with `replaced` (5 tags returned); `undo` refused `cannot_undo`; `new-words --json` `list_set_at` = the new row's time; `search --subject Cycling` errors "no set subject"; `digest --write` ended the run |

## Independent Review and Repair

Reviewer decision: pass with findings (week-02 reviewer run 02, .project/weeks/week-02/runs/02-reviewer/, D-011)
Feature close readiness: closed on builder evidence; review deferred to week close (D-011)
Review findings: Pass with findings: should-fix, `replaceList` gives topic groups to a kept subject the user retired while the re-proposal waited, and drops the groups of a subject kept only by a user change (FU-054); nits, out-of-order undo-batch of a middle re-tag batch (FU-056) and FU-043 confirmed; auditor: upkeep counts calls, not syncs (FU-055)
Automatic repair attempts: 0
Repair history:
Reviewer-attention resolution: carried to the week-close reviewer: the trialState/tagGate truth table, re-tag undo through `subjects undo`, the topic-word half of names_new_subject and replaceList's topic-group diff (not smoked), kept_user_changes, FU-043 and the fix-round name match, retagOffer cost
## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-013` prints these lines):

- .project/features/FEATURE-013/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-013/runs/02-builder/: ok; Build status: Complete (TASK-034, TASK-035, TASK-036; S0-S4 passed; typecheck exit 0)

## Branch and Close Evidence

Feature commit: 2571662
Squash commit: 23f0eb8 on week-02-subjects-current (note committed with the week-02 close)
Squash content check: `git diff --cached --quiet feature-FEATURE-013-upkeep -- .` exit 0
Full suite (once, at close): `npm run typecheck` exit 0 in the worktree before the Feature commit and in D:/pre-kompl with the squash staged
Lines added (product / verification / tooling): builder count against week-02-subjects-current: product 1354 added (src) + 22 docs lines changed in place; verification 0 committed (about 20 git-ignored JSON inputs in `test-fixtures/f013/`); tooling 0
Manual checks added (MT-...): none
Skipped checks and reasons: the `names_new_subject` topic-word path is not smoked (harness catalogs store no GitHub topics; reviewer focus); the re-tag batch reversal through `subjects undo` (rather than `undo-batch`) is not smoked; the reviewer, `detect_changes` and the close type-check run at week close (D-011)
Weekly branch: week-02-subjects-current
Push result: not pushed (no push without the owner's go)
GitNexus diff impact: deferred to week close (D-011); builder re-ran impact on trialState (CRITICAL, 6 callers) and undoBatch (LOW)
Roadmap/docs update: README, AGENTS.md, docs/decisions/subject-design.md (builder run 02); roadmap unchanged
Continuity ledger pointers:
- Follow-ups (FU-...): FU-019, FU-030, FU-032, FU-038 (FEATURE-013 halves, built as planned); FU-041, FU-042 (open, planner); FU-043 (new, builder: `replaceList` rule failure surfaces as a raw error)
- Lessons (LL-...):
- PRD / architecture deviations (DEV-...):
- App / tool quirks (QUIRK-...):
- Decisions (DEC-...):
Closed at: 2026-12-22T23:05:00+03:00
## Checkpoint / Resume

Incomplete Tasks: none (builder run 02 built TASK-034, TASK-035 and TASK-036; product changes uncommitted in the worktree for the close)
Blockers: none
Known risks: `trialState` / `tagGate` reach every subject command (first-time chain re-run unchanged on a fresh load, S4); re-tag superseding and undo (S1 step 7 byte-equal); the largest write is `replaceList` (S3 byte-equal kept tags); FU-043; product lines about 1354 against the plan's about 850 budget
Safe resume command: none (closed; week-02 squash-merged into main)
