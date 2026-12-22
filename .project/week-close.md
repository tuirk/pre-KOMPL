# Week Close

## Week

ID: week-01
Weekly branch: week-01-subject-mvp
Default branch: main (origin/HEAD -> origin/main; nothing pushed, FU-001)
Dates: 2026-12-21 to 2026-12-22
Closure status: closed - squash-merged into main 2026-12-22 (owner-approved); not pushed
Week check: passed with findings, no blocker (see the action board); D-011 moved the independent review, GitNexus impact and the close type-check to this close
Auditor: Ready with accepted risks, run folder .project/weeks/week-01/runs/03-week-close-auditor/ (git-ignored; launched because the week changed a data shape, SCHEMA_STEPS step 1, before a merge). Reviewers: .project/weeks/week-01/runs/01-reviewer/ (lanes B and D: pass with findings; sf-run marked it invalid_result only because the coordinator's launch prompt asked for a `Review decision:` first line instead of `Decision:`; the result is complete) and .project/weeks/week-01/runs/02-reviewer/ (lane A: pass with findings, close readiness Ready, no auto-repair)

## Feature Reconciliation

Sprint goal: see .project/week-plan.md (the MVP chain on known-answer catalogs, lane A; the kind lanes B and D)
Committed Features: FEATURE-001, 028, 002, 003, 004, 005, 007, 008, 015, 014, 016
Completed Features: all 11 (Done in tasks.yml, each with a delivery record and a squash commit on the weekly branch)
Unfinished Features: none
Blocked / deferred Features: none. FEATURE-016 AC-002 failed for the three Cursor tagging rows (Cursor free quota), accepted by the owner (D-016), carried as FU-022
Unfinished nested Tasks: none
Feature branch cleanup:
- Squash-merged (deleted after the safe deletion check): all 11 feature branches passed the three checks (tip = the record's Feature commit; squash commit on the weekly branch; content diff outside .project empty), per auditor run 03; their worktrees under D:/pre-kompl-wt/ are removed first, after FEATURE-016's raw scores are copied to the git-ignored D:/pre-kompl/test-fixtures/f016-scores/
- Merged (older closes): none
- Active: none
- Carry-forward: none
- Abandoned: none
Feature delivery records:
- Verified (every started/Done Feature): FEATURE-001, 002, 003, 004, 005, 007, 008, 014, 015, 016, 028 (reviewer decision now written into each)
- Missing / exception: none

## MVP Reconciliation

MVP status before / after: selected / validated
Selected MVP Feature IDs: FEATURE-004, 005, 007, 008, 015, 014, 016
Hypothesis: an agent following only the skill builds a list, runs the two-run trial and tags a whole catalog well enough that, with the owner's usual model, each of two messy synthetic catalogs meets the pass line (R-001)
Success / failure evidence: FEATURE-016 MVP Record: usual model 88.0% right, 5.3% wrong, 6.7% unsure, 11 of 22 fit-nothing caught (developer-heavy, DeepSeek-written) and 84.0% / 8.7% / 7.3% / 12 of 22 (non-developer, Grok-written); both miss `unsure_2x` because none of their unsure saves was wrong, the non-developer row also misses `right_85` by one point; Haiku about 49% right and never loaded the skill; silver (report only) 62.5% and 37.5%; Cursor rows not run (FU-022)
Decision: validated, on the owner's verdict "Pass" (MT-005, D-017): the `unsure_2x` mark misfires for a cautious, right agent (FU-026) and 84.0% is close enough; the pass line applies to the usual model (Q14)

## Verification

Full suite: last Feature close stands (FEATURE-016 close: `npm run typecheck` exit 0 on the staged weekly tip); the reviewers and the auditor each reran `npm run typecheck` at d5d424f: exit 0. Every commit in main..week-01-subject-mvp is a Feature squash and every record says the squash content check passed
E2E/system: the auditor's smoke on a fresh copy of the owner's catalog: upgrade to v1 with a backup first, counts unchanged, `reclassify` 323 rows with no old kind names, old and new kind filters equal, `subjects gather` 38 groups; reviewer run 02: read-only `sql` makes no upgrade or backup, a second `status` makes no new backup; the Features' smoke runs per record
Build: none configured (tsx)
Security/dependency/no-secrets: no secrets, .env, .db or test-fixtures tracked; `npm pack --dry-run` 38 files, clean; no new dependency; dependency check monthly, not due. Personal data: committed .project records hold some of the owner's catalog words and her Windows user name (FU-025; nothing pushed)
CI: none configured
GitNexus full impact: index refreshed at d5d424f (`--index-only`); `detect_changes` against main: critical by size (60 files, 940 symbols, 156 processes; outside .project 32 files, mostly new subject modules); impact openDb 24 direct callers, upsertInstanceFts 3 direct and 27 processes, saveSubjectStates 5 direct inside the subject modules; covered by the type-check and the smoke runs
PRD/spec alignment: M1 done, M2 built and validated, M6 partly (FEATURE-028); no out-of-scope work (auditor)
Roadmap/milestone alignment: roadmap updated (MVP validated, M1 and M2 done, M6 in progress, Now/Next refreshed)
Skipped checks and reasons: CI (none); dependency audit (monthly, not due); the Features' live-fetch smoke runs not repeated; the owner's hand checks carried (below)

## Manual Test

Checks shown (MT-...): MT-001 to MT-007 (MT-006 and MT-007 added from the audit)
Passed: MT-005 (the MVP verdict: Pass, D-017)
Failed, and what happened: none
Carried (still pending): MT-001, MT-002, MT-003, MT-004, MT-006, MT-007 (the owner chose "Later"; MT-006 is the first real upgrade of her catalog, R-003, QUIRK-002)
None this week - reason: n/a

## Risks, Satisfaction, and Lessons

Risk reduction: R-001 reduced (MVP validated, D-017); R-003 mitigated in code, real upgrade pending MT-006
Founder satisfaction: the owner approved the merge and passed the MVP; she was tired by the end and found the Cursor and DeepSeek detour hard to follow, and objected to an unasked-for expensive model choice (DeepSeek Pro, stopped)
Confidence: high on code and records (two reviews and an audit, no blocker); medium on subject quality beyond the usual model (Haiku about 49%, Cursor not run)
Lessons: confirm cost before choosing a paid model, and prefer the cheapest model that fits; explain detours in one plain sentence before acting; run the Claude-heavy steps first when a plan is ending
Process improvements: launch workers with the exact prompt `sf-run begin` prints (the first reviewer's header mismatch)
Technical debt: FU-013, FU-023, FU-024
Continuity updates:
- Follow-ups opened / closed / carried (FU-...): opened FU-022, FU-023, FU-024, FU-025, FU-026 (and FU-020, FU-021 earlier this week); FU-009 extended; FU-015 closed this week; carried FU-001, FU-009, FU-010, FU-011, FU-013, FU-016, FU-017, FU-019, FU-020, FU-021
- Lessons added or adopted (LL-...): none recorded as LL this week (the lessons above stay in this report)
- PRD / architecture deviations proposed / approved / implemented (DEV-...): none
- App / tool quirks captured or rechecked (QUIRK-...): QUIRK-003 rechecked, QUIRK-004 added; QUIRK-002 closes after MT-006
- Related decisions (DEC-...): D-014, D-015, D-016, D-017
Roles needing more attention next week: the skill's reach for weaker models (Haiku never loaded it, FU-021)

## Branch Decision

Decision: merge
Merge method: squash (one commit for the week on main)
Default-branch commit: this commit (its SHA follows in the next records update; no push, FU-001)
Weekly branch kept for its per-Feature commits: yes, until the owner deletes it
Reason: every committed Feature closed, no blocker in two reviews and the audit, the MVP validated by the owner
Next weekly base / carried branch: main after the squash; no carried branch
Active Feature handling / rebase requirement: none
Next command: /week-start
