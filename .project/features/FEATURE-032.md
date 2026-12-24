# Feature Delivery Record: FEATURE-032

## Identity and Scope Snapshot

Epic: EPIC-008 Subject lists keep their shape
Feature: FEATURE-032 One size policy and the consolidation step
Type: Feature
Outcome: Code computes the floor, keep floor, count band and split-review size from the catalog's size; after the first full tagging a consolidation step retires subjects below the floor and opens one split review for an outsized subject; the run cannot finish before that; and the list can be set without the trial.
Traceability (prd_link): Amendment 3 Changes 1, 2 and 4; FR-48, FR-49; FR-21, FR-25, FR-28 (amended); D-018 to D-021, D-023, D-029, D-030; FU-040
Week / queue position: week-03, A1 (lane A: 032 -> 033 -> 035)
Feature branch: feature-FEATURE-032-size-policy (worktree D:/pre-kompl-wt/FEATURE-032)
Weekly branch: week-03-method-v4
Status: closed
Research: local-only - every fact the plan needs is in this repository, the PRD's Amendment 3, `.project/method-v4-plan.md` (written from fresh research on 2026-12-22) and the git-ignored run data; no current external API, library, vendor or price can change the plan
Implementation plan: committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | `subjects counts` shows the floor, keep floor, band and split-review size for the catalog (5, 3, 6 to 12 and 30 at 150 saves; 12, 6, 7 to 13 and 72 at 394), and `propose` tells the band instead of the 20 to 60 warning; no command takes a flag for these values. | smoke | passed | Builder run 02 (S1 to S6) and repair run 03 (S2, S3, S4c on the merged code); see the evidence sections below |
| AC-002 | `subjects consolidate` refuses until no save waits to be tagged; then it retires every set subject below the floor (sure, topic and unsure saves counted), except one whose retirement the user undid and the last subject, logs each retirement as asked by the run, returns their saves to the queue, and `subjects undo` restores the newest. | smoke | passed | Builder run 02 (S1 to S6) and repair run 03 (S2, S3, S4c on the merged code); see the evidence sections below |
| AC-003 | When the largest subject holds more than 6 floors, consolidation opens one split review; a split sent through `subjects change` (a split may now carry no topic words) or `subjects consolidate --keep "<reason>"` closes it; the review does not reopen for that subject until it has grown 1.5 times. | smoke | passed | Builder run 02 (S1 to S6) and repair run 03 (S2, S3, S4c on the merged code); see the evidence sections below |
| AC-004 | `subjects digest --write` refuses with `consolidation_due` or `split_review_open` until the round after the newest list setting is done, and the digest reports the floor, the retirements, the split review and any kept reason. | smoke | passed | Builder run 02 (S1 to S6) and repair run 03 (S2, S3, S4c on the merged code); see the evidence sections below |
| AC-005 | `subjects set` sets a proposed list that passes the list rules when no trial was drawn (first list and re-proposal); a drawn trial still works, with its share check off and its no-fit trigger at 40%. | smoke | passed | Builder run 02 (S1 to S6) and repair run 03 (S2, S3, S4c on the merged code); see the evidence sections below |

## Build Evidence (builder run 02, 2026-12-23)

All four Tasks were built in one run on the feature branch at 71606e5 (uncommitted). Smoke runs by hand in git-ignored `test-fixtures/v4-smoke/` (keys set empty; rerun2 copies from `D:/pre-kompl/test-fixtures/f016-scores/rerun2/`; fresh nondev loads with `harness/known-answer.ts load`). `npm run typecheck` exit 0 before the first edit and after each Task.

- **S1 (AC-001):** `sizePolicy` for 60 / 150 / 394 / 1000 / 2000 / 5000 gives floor 3/5/12/20/20/20, keep floor 3/3/6/10/10/10, band 4-8 / 6-12 / 7-13 / 10-20 / 20-40 / 50-100, split above 18/30/72/120/120/120, matching method plan 2.2. dev-opus-4 copy `counts`: "Size rules for 150 saves: each subject at least 5 saves (a set subject is kept down to 3); 6 to 12 subjects; a subject above 30 saves is reviewed for a split." / "Below 5 saves: Entertainment and events (2), Jobs and careers (2), Monitoring and alerting (2), Deals and coupons (3), Application security (4)" / "Round after tagging: due". JSON `size` {150, 5, 3, 6-12, 30}, `below_floor` 5 entries (Entertainment 1 sure + 1 unsure = 2), `round.state` "due". The `--help` of `counts`, `add-wished` and `consolidate` shows no option that sets a floor, band or split size.
- **S5 (AC-001 at 394):** owner copy `counts` prints "Size rules for 394 saves: each subject at least 12 saves (a set subject is kept down to 6); 7 to 13 subjects; a subject above 72 saves is reviewed for a split." and refuses (exit 1); `--json` gives `shown: false`, `problems`, `size` {394, 12, 6, 7-13, 72}. (Run before TASK-084, so the rule then was `no_trial`; it is now `list_not_set`.) The original's modified times are unchanged (catalog.db 2026-07-17 06:02:12, -wal 2026-12-09 22:04:03, -shm 2026-12-09 22:44:46).
- **S2 (AC-002, AC-004), dev-opus-4 copies:**
  1. On a copy that was not consolidated, `digest --write` refuses `consolidation_due` (exit 1), and `counts` says "New list at the next sync: not judged, because the round after the newest list setting is not done."
  2. `consolidate --json` retires Entertainment and events (2, #5), Jobs and careers (2, #7), Monitoring and alerting (2, #9), Deals and coupons (3, #11) and Application security (4, #13), with `kept` [] and `split_review` null. SQL performance and indexing (6) is not retired.
  3. `queue --json` shows `remaining` 13.
  4. `log` shows the five `retire` rows by `run`, each followed by its `tags_follow` row ("4 saves returned to the tagging queue from "Application security" ...").
  5. `undo --asked-by agent` gives "Undid change #13: retire "Application security" ... its tag moves were reversed: 4 tags back.", and the queue shows 9.
  6. The 9 are tagged as no-fit with a wish (8 no-fit, 1 unsure for a parked page).
  7. `consolidate` prints "Retired: none." / "Kept "Application security" (4 saves): kept_after_undo (its retirement was undone, which counts as its review)." / "Split review: none."
  8. `digest --write` (exit 0) prints "For 150 saves, a subject needs at least 5 saves, and the list aims at 6 to 12 subjects." / "After tagging, 4 subjects with fewer than 5 saves were retired, and their saves went back to be tagged again: Entertainment and events (2), Jobs and careers (2), Monitoring and alerting (2), Deals and coupons (3)." / "Kept with fewer than 5 saves: Application security (4), because its retirement was undone."
- **S3 (AC-003, AC-004), nondev-sonnet-2 copies:**
  1. On `s3a`, `consolidate` gives "Retired: none." / "Split review open: "Home cooking" (35 saves)." plus the next steps (split by meaning through `subjects change`, or `consolidate --keep "<reason>"`; wishes; digest).
  2. On `s3c` (the review is open again after undoing both splits), `digest --write` refuses `split_review_open` with ""Home cooking" (35 saves) is waiting for its split review; split it by meaning through `pre-kompl subjects change`, or keep it with `pre-kompl subjects consolidate --keep "<reason>"`."
  3. On `s3a`, two `split` changes asked by `agent`, with no `variants` (Baking, Weeknight dinners), are applied. The log shows "took no words" and the queue shows 35. Undoing both on `s3c` works ("35 tags back"; the split subjects are deleted).
  4. `consolidate` refuses `tagging_not_done` (35). `digest --write` (exit 0) prints ""Home cooking" (35 saves) was split into narrower subjects." and "Not yet tagged: 35 saves." (FU-057).
  5. On `s3b`, `--keep "too short"` refuses `reason_too_short` (got 9).
  6. The long reason closes the review: "Kept "Home cooking" (35 saves) as one subject: Weeknight cooking and baking are one interest for this person".
  7. A second plain `consolidate` opens no review (`split_review` null), and `--keep` again refuses `no_split_review`.
  8. `digest --write` prints ""Home cooking" (35 saves) was kept as one subject: Weeknight cooking and baking are one interest for this person"; JSON `round.split_review.state` is "kept".
- **S4a (AC-005, AC-001 propose), fresh nondev load:** gather, sample and summaries (50), then `propose` with 4 subjects prints "Warning: 4 subjects; for 150 saves the method aims at 6 to 12 subjects (each subject at least 5 saves). The list is stored." With 6 subjects the same line prints without "Warning:" (JSON `warnings` [] and `size` present). `counts` refuses `list_not_set` ("... set it with `pre-kompl subjects set` (the trial is optional)"). `set` gives "Set the list: 6 subjects, without a trial." `log` shows "#1 list_set: 6 subjects set without a trial". `queue --limit 5` hands out a batch (150 to tag). `digest --write` refuses `consolidation_due` ("tag the 150 waiting saves ...").
- **S4b, fresh nondev load:** after the trial, run 1 has 20 tags to Home cooking and 8 no-fit (2 unsure parked pages; only 20 saves had 4-word titles). `single-run` gives "Largest subject: "Home cooking" 20 of 30 tags (66.7%)" / "No subject fits: 8 of 30 tags (26.7%)" / "List set: 6 subjects." (`list_set` by `run`). `trial-tags --help` and `single-run --help` show no `--max-share`. Extra check on `s4d`: 15 no-fit of 30 (50%) opens the fix round ("no subject fits 50% is above 40%").
- **S4c, nondev-sonnet-2 copy:** `consolidate` opens the review on Home cooking and `--keep` closes it. A `user` merge moves Kids and school's 10 tags into Home cooking, which then has 42 sure saves (28%, not the plan's estimated 46 / 30.7%; it is still above a quarter). `counts` sets the flag. `propose` with 6 subjects stores a re-proposal ("set it with `pre-kompl subjects set`, or draw its trial with `pre-kompl subjects trial`"). `set` gives "Set the list: 6 subjects, without a trial.", and the log shows "#8 list_set: 6 subjects set without a trial, replacing the list (6 kept, 0 new, 0 dropped; 0 tags returned to the queue)". `digest --write` then refuses `consolidation_due`, and `counts` shows "Round after tagging: due" and "not judged, because the round after the newest list setting is not done".
- **S6:** `npm run typecheck` exit 0.

## Repair run 03 (builder-repair attempt 1, 2026-12-23, after merging week-03-method-v4 at e3494b3)

Changes (uncommitted): `cmdSubjectsSet`'s no-trial path (`setWithout`) now runs inside FEATURE-038's `refusedReplacement` (src/subject-trial.ts); the undo refusal for a `list_set` / `fix_round` / `reproposal` row now says "list history (the set list and its trial, when one was drawn)" (src/subject-corrections.ts); upkeep's `reproposal_open` says "waiting to be set (with or without its trial)" (src/subject-upkeep.ts). Fresh copies from `D:/pre-kompl/test-fixtures/f016-scores/rerun2/` in `test-fixtures/v4-smoke/r3-*` (keys empty). GitNexus index is at 71606e5, stale for the merge; `applyOne`, the split branch, `applyChanges`, `userFacts`, `subjectProtection` and `consolidate` were read in the merged code instead.

- **S4c steps 1 to 6 (`r3-s4c`, nondev-sonnet-2):** consolidate opens the review on Home cooking (35), `--keep` closes it; user merge of Kids and school (10 tags moved); `counts` requests a new list (28%); `propose` stores a re-proposal; `set` gives "Set the list: 6 subjects, without a trial." and log #8 "list_set: 6 subjects set without a trial, replacing the list (6 kept, 0 new, 0 dropped; 0 tags returned to the queue)"; `digest --write` refuses `consolidation_due` (exit 1); `counts` shows the round due and the flag not judged. `log` shows the new undo wording: "it is list history (the set list and its trial, when one was drawn), which undo does not reverse".
- **Forced refusal (`r3-force`, nondev-sonnet-2):** flag raised as in S4c, then a re-proposal of 7 subjects with a new "Board games"; a `user` rename "Travel planning" -> "Board games" (#10); `subjects set` exits 1 with "Refused; the list was not set (1 problem): replacement_breaks_rules: Replacing the list would break the list rule duplicate_name: The name "Board games" appears 2 times ... Nothing was set, and the set list stays in use." and no stack trace; `--json` gives `stored: false` with the same problem. The `subjects` rows, `subject_tags` and `topic_groups` match their snapshots byte for byte and `subject_changes` stays at 10 rows. After `undo --asked-by user` (#11), `set` gives "Set the list: 7 subjects, without a trial." (#12 "6 kept, 1 new, 0 dropped").
- **S3 split (`r3-s3`, nondev-sonnet-2):** `consolidate` opens the review; `digest --write` refuses `split_review_open`; two agent `split` changes with no `variants` apply ("took no words", 35 saves returned); `queue` remaining 35; `consolidate` refuses `tagging_not_done` (35); `digest --write` prints ""Home cooking" (35 saves) was split into narrower subjects." and "Not yet tagged: 35 saves."; both splits undo ("35 tags back"), the two split subjects are gone and the queue is 0.
- **S2 retirement (`r3-s2`, dev-opus-4):** `digest --write` refuses `consolidation_due`; `consolidate --json` retires Entertainment and events (2, #5), Jobs and careers (2, #7), Monitoring and alerting (2, #9), Deals and coupons (3, #11), Application security (4, #13), each logged `by run` with its `tags_follow`; `kept` [], `split_review` null; queue 13. This time the undo is asked by the user (the FEATURE-038 path): "Undid change #13 ... 4 tags back", queue 9; the 9 tagged (8 no-fit, 1 unsure parked); `consolidate` keeps "Application security" (4) with `kept_after_undo`; `digest --write` exits 0 with the floor line, the four retirements and "Kept with fewer than 5 saves: Application security (4), because its retirement was undone."
- **FEATURE-038 protection (`r3-prot`, dev-opus-4):** a `user` rename "Deals and coupons" -> "Deals and discounts", then `consolidate` retires the other four and prints "Kept "Deals and discounts" (3 saves): protected_user_change (the user changed it, and only the user can retire it)." The run retirement goes through `applyChanges(..., "run")`, whose `userFacts` guard refuses it; `consolidate` records the refusal rule as the kept reason, and the digest has a plain sentence for it.
- **S6:** `npm run typecheck` exit 0 after the edits.

## Independent Review and Repair

Reviewer decision: pass with findings - week-03 close reviewer run 01 (.project/weeks/week-03/runs/01-reviewer/, git-ignored); no required fix; week audit run 04 Ready with accepted risks
Feature close readiness: Ready by builder evidence (run 02 and repair run 03); independent review at week close (D-011)
Review findings: (2) nit: docs/decisions/subject-design.md still named `no_trial` as a set refusal and said the list is "tried twice"; fixed by FEATURE-039 (TASK-100)
Automatic repair attempts: 1
Repair history: attempt 1 (run 03), after merging the weekly tip (FEATURE-038, FEATURE-031): wrapped the no-trial set in refusedReplacement, re-proved S2, S3, S4c and a forced replacement_breaks_rules case, two wording fixes
Reviewer-attention resolution: each focus item checked by reviewer run 01 (floor counting, consolidate retirements and undo, split review and --keep, the digest gate, set without the trial); removed flags and changed JSON keys have no remaining reader (run 01 and the week audit)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-032` prints these lines):
- .project/features/FEATURE-032/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-032/runs/02-builder/: ok; Build status: Complete
- .project/features/FEATURE-032/runs/03-builder-repair/: ok; Build status: Complete

## Branch and Close Evidence

Feature commit: 75df126 (feature-FEATURE-032-size-policy tip: run 02 work 0e06c44, the weekly tip d668d3e merged in at e3494b3 keeping this Feature's plan, then repair run 03)
Squash commit: ab192e8 on week-03-method-v4 (post-commit note)
Squash content check: passed
Full suite (once, at close): `npm run typecheck` exit 0 on the feature branch after the repair
Lines added (product / verification / tooling): 614 / 0 / 0 (removed 104): new src/subject-shape.ts 359 and src/subject-size.ts 58; subject-digest, trial, list, cli, corrections, upkeep, tagging. Over the plan's 380 to 450, mostly subject-shape.ts: for the week-close reviewer
Manual checks added (MT-...): MT-010 (the owner reads the consolidate and digest wording)
Skipped checks and reasons: the setListTrial fix has no smoke that can show it (read and type-checked); growth to 1.5 times through ingest shown by the rule only (plan); reviewer and detect_changes at week close (D-011)
Weekly branch: week-03-method-v4
Push result: skipped - no configured upstream (no push without the owner's go, FU-001)
GitNexus diff impact: week level at the week-03 close: auditor run 04 detect_changes main..afaaca8 (519 symbols, 47 files, critical by reach; every affected process in the subject commands and the harness, none in ingest, search, openDb, rebuild-fts or the sources); the index is at 71606e5 and stale for the merged code. Git-diff risk summary: tagGate (CRITICAL reach) changes only for no list and no trial; setList (HIGH) gains a no-trial path wrapped in refusedReplacement; applyOne's split may carry no topic words; trial-tags and single-run lose --max-share and add-wished loses --min-saves (approved, D-029, D-030); every existing catalog with a set list meets consolidation_due at its next digest (FR-49)
Roadmap/docs update: roadmap not needed (M7 unchanged); the skill and README name the removed flags until FEATURE-011
Continuity ledger pointers:
- Follow-ups (FU-...): FU-040 updated (code now retires subjects below the floor and opens a split review; FEATURE-036 measures it); FU-057 (open); FU-059 new (the floor does not bind a subject the user changed)
- Lessons (LL-...): LL-002 applied (shape judged on whole-catalog sizes after tagging)
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-001 (index stale after the weekly merge; reading used instead)
- Decisions (DEC-...): D-018 to D-021, D-023, D-029, D-030 built; D-036 honoured by consolidation
Closed at: 2026-12-23T00:38:00+03:00 (corrected at the FEATURE-034 close; the committed copy said 01:25)

## Checkpoint / Resume

Incomplete Tasks: none
Blockers: none
Known risks: Q15 / RA-19 (the floor of 12 at 394 saves retires small real interests); FU-057 (digest before re-tagging); FU-059
Safe resume command: N/A - closed
