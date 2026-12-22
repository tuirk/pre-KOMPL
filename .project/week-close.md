# Week Close

## Week

ID: week-02
Weekly branch: week-02-subjects-current
Default branch: main (origin/HEAD -> origin/main; nothing pushed, FU-001, FU-025)
Dates: 2026-12-22
Closure status: closed - squash-merged into main 2026-12-22 (owner-approved); not pushed
Week check: passed with findings, no blocker (see the action board); D-011 moved the independent review, GitNexus impact and the close type-check to this close
Auditor: Ready with accepted risks, run folder .project/weeks/week-02/runs/03-week-close-auditor/ (git-ignored; launched because the week changed a data shape, FTS_SCHEMA_VERSION 2 to 3, before a merge). Reviewers: .project/weeks/week-02/runs/01-reviewer/ (FEATURE-012, 006, 030: pass with findings) and .project/weeks/week-02/runs/02-reviewer/ (FEATURE-009, 010, 013: pass with findings); no auto-repair

## Feature Reconciliation

Sprint goal: subjects stay current and searchable (M3), with the Claude Code plugin and pi package in a side lane (.project/week-plan.md)
Committed Features: FEATURE-006, 009, 010, 013 (lane A); FEATURE-012, 030 (lane B); stretch FEATURE-022 not started (owner's say-so only)
Completed Features: all 6 (Done in tasks.yml, each with a delivery record and a squash commit on the weekly branch: 1b8884d, 5d63770, cd3bd18, ad1cb91, f9faaf2, 23f0eb8)
Unfinished Features: none
Blocked / deferred Features: none
Unfinished nested Tasks: none
Other commit on the weekly branch: b393309 fix(FU-036), the pre-existing keyword plus --folder crash, fixed before the merge on reviewer run 01's advice (the skill teaches that form); `npm run typecheck` exit 0 and a smoke on a copy of the owner's catalog (keyword, --folder, --creator, both, browse)
Feature branch cleanup:
- Squash-merged (deleted after the safe deletion check): all 6 feature branches passed the three checks (tip = the record's Feature commit; squash commit on the weekly branch; content diff outside .project empty), per auditor run 03; their worker run folders were copied into D:/pre-kompl/.project/features/FEATURE-###/runs/ (git-ignored) and their test fixtures into D:/pre-kompl/test-fixtures/week02-archive/ before the worktrees are removed
- Merged (older closes): none
- Active: none
- Carry-forward: none
- Abandoned: none
Feature delivery records:
- Verified (every started/Done Feature): FEATURE-006, 009, 010, 012, 013, 030 (reviewer decision now written into each; FEATURE-009's Worker Runs lines filled in)
- Missing / exception: none

## MVP Reconciliation

MVP status before / after: validated / validated (preserved)
Selected MVP Feature IDs: FEATURE-004, 005, 007, 008, 015, 014, 016
Hypothesis: an agent following only the skill builds a list, runs the trial and tags a whole catalog well enough to meet the pass line on two synthetic catalogs (R-001)
Success / failure evidence: D-017 stands on week 01's single runs. Tonight's reruns with the fixed skill (FU-021), 4 runs per model per catalog: Sonnet 86.2% / 82.5% right (1 pass in 8), Opus 78.7% / 84.8% (0 in 8), Haiku about 51%; 81% of wrong saves are list shape, not tagging (FU-040; D:/pre-kompl-wt/taxonomy-research/run-diagnosis.md). This weakens the MVP's margin but does not falsify it: the agent does build and apply a usable list with no user step. PRD Amendment 3 (method v4, D-018 to D-035) is the response, and its plan recommends no /mvp-slice rerun because the new fair score (D-024) is the better test
Decision: preserve validated

## Verification

Full suite: rerun once on the weekly branch because of the extra fix commit: `npm run typecheck` exit 0 at b393309 (also exit 0 at 23f0eb8 in both reviews and the audit)
E2E/system: auditor's upgrade smoke on a fresh copy of the owner's catalog (backup first, "Upgraded ... v1", search index v2 to v3 with 394 rows, a read-only open does not migrate, counts unchanged at 395 items, 394 instances, 153 authorities; `--kind github-repo` and `--kind repository` both 74) and an end-to-end M3 chain on a scratch synthetic catalog (rename and undo, wishes, add-wished, retag, counts, digest, upkeep retire and undo, an offline import)
Build: none configured (tsx, no build step)
Security/dependency/no-secrets: clean (no .env, .db, keys or personal data in the week's code or docs); no dependency changed this week; origin has an open dependabot branch bumping undici 7.30.0 to 7.30.1 (report only)
CI: none configured
GitNexus full impact: auditor `detect_changes` main..23f0eb8 with the index refreshed at 23f0eb8: critical by reach (673 symbols, 183 processes; openDb CRITICAL with 34 direct callers); syncSubjectFts called by all 10 writers FU-032 names
PRD/spec alignment: each Feature inside its prd_link (FR-10 to FR-16, FR-29 to FR-31, FR-45, NFR-7, NFR-8); PRD Amendment 3 approved tonight for the next week
Roadmap/milestone alignment: M3 Done; M2's "pass line met" note corrected with the rerun averages
Skipped checks and reasons: Claude Code and pi load re-runs (no agent sessions in review; builder evidence accepted; MT-009 added); replaceList retire and rename-while-waiting scenarios not smoked (reasoned from code, FU-054)

## Manual Test

Checks shown (MT-...): MT-006 and MT-007 (the first real upgrade of the owner's catalog), MT-008 (digest texts), MT-009 (the plugin in her own Claude Code, new); MT-001 and MT-002 offered to carry
Passed: none reported this week
Failed, and what happened: none
Carried (still pending): MT-001, MT-002, MT-006, MT-007, MT-008, MT-009
Dropped: MT-003 and MT-004, superseded by Amendment 3's rewrite of subject-design.md and the skill (owner's yes)

## Risks, Satisfaction, and Lessons

Risk reduction: M3 delivered and reviewed; FU-036 fixed; R-001 re-measured honestly (4 runs per model) and diagnosed (list shape)
Founder satisfaction: the owner approved the merge and Amendment 3; she was unhappy with how README patching went (a from-scratch README draft with a content-owner review is ready for week 03, D-035)
Confidence: high on the week's code (two reviews, audit, smoke); medium on the subject method's accuracy, which week 03 addresses
Lessons: single agent runs are too noisy to judge a model or a fix (4-run spreads up to 16 points); concurrent agent runs need their own working folders (G9); the trial cannot see list shape
Process improvements: verification runs use N=3 or more per model at fixed concurrency with per-run folders and scored wall time (Amendment 3 Change 7, D-033)
Technical debt: FEATURE-013 at 1354 product lines against an ~850 plan; FU-043, FU-054 to FU-056
Continuity updates:
- Follow-ups opened / closed / carried (FU-...): opened FU-053 (user undo protects, D-036), FU-054 (replaceList user-change edges), FU-055 (upkeep counts calls, not syncs), FU-056 (review nits), FU-052 (timing for the article, from another session); closed FU-019, FU-027, FU-030, FU-031, FU-032, FU-036, FU-038; updated FU-021, FU-035, FU-040; plan.md's proposed FU-044 to FU-051 and MT-009 to MT-011 keep their numbers for /breakdown except MT-009, now taken (use MT-010 onward)
- Lessons added or adopted (LL-...): LL-001 reworded ("a contributing cause" of Haiku's failure)
- PRD / architecture deviations proposed / approved / implemented (DEV-...): none; PRD Amendment 3 approved instead
- App / tool quirks captured or rechecked (QUIRK-...): QUIRK-001 (index refresh used); QUIRK-003 (headless runs)
- Related decisions (DEC-...): D-018 to D-035 (Amendment 3), D-036 (user undo protects)
Roles needing more attention next week: planner estimates (every Feature over its line budget); the test launcher (per-run folders, timing)

## Branch Decision

Decision: merge
Merge method: squash (one commit per week)
Default-branch commit: this commit (its SHA and push result follow in the next records update)
Weekly branch kept for its per-Feature commits: yes, until the user deletes it
Reason: every committed Feature is Done with reviewer and audit evidence and no blocker; the owner approved ("yes", 2026-12-22)
Next weekly base / carried branch: main after this squash; nothing carried
Active Feature handling / rebase requirement: none
Next command: /breakdown (records Amendment 3's Features from D:/pre-kompl-wt/method-fix-plan/plan.md), then /week-start
