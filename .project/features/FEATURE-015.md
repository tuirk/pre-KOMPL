# Feature Delivery Record: FEATURE-015

## Identity and Scope Snapshot

Epic: EPIC-005 The subject method is proven before release
Feature: FEATURE-015 Known-answer test harness
Type: Enabler
Outcome: The builder can load a test catalog with known answers into a scratch catalog without any network call, and score a finished subject run against its answer key in both mapping directions, with the fit-nothing catch rate, how much more often unsure saves are wrong, tokens per 100 saves, and pass or fail against the pass line.
Traceability (prd_link): Amendment 2 Change 2 items 3, 5 and 6, FR-47, NFR-9; D-010 (harness approved by the owner)
Week / queue position: week-01, lane A position 5 of 7 (A5, MVP Enabler; lanes per D-011)
Feature branch: feature-FEATURE-015-harness (worktree D:/pre-kompl-wt/FEATURE-015; kept until week-close cleanup)
Weekly branch: week-01-subject-mvp
Status: closed
Research: local-only - the loader writes rows through the product's own row code into a scratch catalog with no network call, and the scorer is arithmetic over stored tags and an answer key; the pass line and scoring rules come from PRD Amendment 2 Change 2 and D-010, not from an outside source.
Implementation plan: .project/implementation-plan.md (planner run 01, Ready for builder); committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | A test catalog file (saves with title, description, address, folder, video tags and link state, and each save's planted subject or "fits nothing") loads into a new scratch catalog with no network call, and every save becomes a searchable row | smoke | passed | Builder run 02, S1: `load` of the hand-made 12-save pair (test-fixtures/harness-smoke) gave 12 saves, web 11 + youtube 1, ok 11 + taken_over 1, 12 search rows, exit 0 with the fetch guard on. On run1.db: `sql` instances_fts = 12; web ok 10, web partial/taken_over (access broken) 1, youtube ok 1; `search sourdough` finds s01; `search gaiters --status partial` finds s10 (partial:taken_over); the youtube payload holds s08's 3 video tags. Refusals, no file created: reload onto run1.db = catalog_exists; --db outside test-fixtures (also a mixed-case ..-climb and another drive) = outside_test_folder; a copy with s05's key line removed and s03 link_state "gone" = bad_link_state + unkeyed_save together. A mixed-case path inside test-fixtures was accepted. FU-003 pair (copied into test-fixtures/fu003) loaded unchanged: 60 saves (web 49, youtube 8, github 3), dead 3 + parked 1 = the key notes' 4 dead_or_parked, partial_reason dead_link 3 and parked 1, 60 search rows; no precision-policy change needed. Harness code is 881 lines (test-catalog 529, score 270, entry 82) plus README 195, over the plan's ~650: one message per mistake across 10 rule ids, typed row shapes, and the text formatter. |
| AC-002 | The scorer reports right, wrong and unsure for a run, counted in both directions of the subject mapping, so an over-broad list and an over-split list both lose points | smoke | passed | S3 (run1.db, list b/r/t, S2 tags): right 9 (75.0%), wrong 2 (16.7%: s07, s12), unsure 1 (8.3%: s10), not yet tagged 0; mapping b->B, r->R, t->T and back; equal to the hand-worked figures. S4 (undo-batch, ideal tags): right 11 (91.7%), wrong 0, unsure 1. S5 broad (one subject e, set after the share threshold): e->Bread baking, all three planted->e; right 6 (50.0%), wrong 5 (41.7%: s05-s09), unsure 1 (s10 kept e, wrong), fail. S5 split (x01-x10, list set by single-run): planted->x01/x05/x08 by the name tie rule; right 5 (41.7%: s01, s05, s08, s11, s12), wrong 6 (50.0%), unsure 1 (s10 kept x10, wrong), fail. Both lose points against the ideal 91.7%; every figure equal to the plan's. |
| AC-003 | The scorer reports the share of fit-nothing saves marked "no subject fits", how many times more often unsure saves are wrong than other saves, and tokens per 100 saves from the agent's reported counts | smoke | passed | S3: fit-nothing caught 1 of 2 (50.0%); unsure wrong 1 of 1 (1.00), other wrong 2 of 11 (0.18), times 5.50; --tokens 4800 gives 40000 per 100 saves. S4: caught 2 of 2; rates 1.00 and 0.00, times null with note "unsure wrong, no other save wrong"; tokens "not reported" without the flag. S5: broad times 2.20 (other 0.45), split times 1.83 (other 0.55). S6 silver: times null "no unsure saves". All equal to the hand-worked figures. --tokens 12k refused (bad_tokens). |
| AC-004 | The scorer marks a catalog's run pass or fail against the pass line (>= 85% right, <= 10% wrong, <= 15% unsure, >= half the fit-nothing saves caught, unsure >= 2x as likely to be wrong) | smoke | passed | S3: right_85 false, wrong_10 false, unsure_15 true, fit_nothing_half true (1x2>=2), unsure_2x true (1x11>=2x2x1), result fail (missed right_85, wrong_10). S4: all five met, result pass. S5: broad fail with unsure_2x true (11>=10); split fail with unsure_2x false. Whole-count rules in harness/score.ts; text output names the missed lines and says the mark applies to synthetic catalogs only. |
| AC-005 | For the silver check, the saves with GitHub topics of a catalog copy are loaded with their topics hidden, and their tags are scored against the subjects their topics map to | smoke | passed | S6: the owner's catalog (3 files) copied to test-fixtures/silver-src; 48 GitHub saves with topics (= plan). gather (upgrade backup inside silver-src), sample, ad-hoc summaries, a hand list of 4 subjects holding 6 topic words. `silver` wrote 48 saves, no topics field, key subjects = the 4 proposed names, notes: 33 mapped, 15 fits nothing, 6 ties; an independent recount from the copy agreed on all 48. Guards: --out outside test-fixtures = outside_test_folder (nothing written); second build = out_exists. Loaded run.db: 48 saves, 48 search rows, FTS topics non-empty 0, payload topics 0, `subjects gather --json` 0 topic groups. Chain: sample 48, trial --size 5, run 1, single-run, set, one batch of 8. `score --json` to test-fixtures/silver/score.json: right 6 (12.5%), wrong 42 (87.5%: g31, g37 tagged wrong + 40 not yet tagged), unsure 0, caught 2 of 15, times null "no unsure saves", mapping: one planted subject maps to none and one maps to another planted subject's run subject (names kept only in test-fixtures), fail; equal to the builder's hand-working; the text says the silver mark is not a pass rule. |
| AC-006 | The silver test catalog, built from personal saves, is written only inside the git-ignored test folder, and the committed harness files hold no personal data | security | passed | S6.7: `git status --porcelain` lists no test-fixtures, .db or silver path (only .project/, AGENTS.md, tsconfig.json, harness/); `git check-ignore -v` names .gitignore:13 test-fixtures/ for silver/catalog.json, silver/answer-key.json, silver/score.json and silver-src/catalog.db. A scan of harness/*.ts and README.md for 148 terms from the silver data (repo owners and names, folder segments, subject names, topic words) and the owner's name and paths found only the generic words "agent" and "skill". Examples in README are generic. Path guards on load, score and silver (S1, S6). S7: `npm pack --dry-run` lists 37 files, none under harness/. `git diff --stat aa5ee04 -- src` empty; `npm run typecheck` exit 0 with harness/ included. |

## Independent Review and Repair

Reviewer decision: pass with findings at week close (D-011; .project/weeks/week-01/runs/02-reviewer (lane A), git-ignored; no blocker for this Feature; findings routed to FU-009, FU-023, FU-024, FU-025)
Feature close readiness: Ready on builder evidence; independent review deferred to week close (D-011)
Review findings: none yet (week close). Builder reviewer focus to carry: the scoring definitions in harness/score.ts (the f and g tie rules, unsure saves in the two-way mapping, untagged counted wrong, "caught" meaning `no_fit` only, the zero-denominator notes, and unsure_2x read as not met with no unsure saves) against PRD Change 2 item 5 and method v3 Part B; the silver key rule in `buildSilver` and its report-only label; the loader's twitter and shortener instance writes, which no smoke run covers (also `id_collision` and a mid-transaction failure, read only); no personal data in harness/; the line count; the additions beyond the plan (`pass_line.missed` and `note`, the scorer's own `outside_test_folder`, `no_catalog` and `no_subject_run` guards, leftover -wal/-shm counted as `catalog_exists`, `load_failed`, silver mapping parked and taken_over, a missing key `for`/`not_for` read as "", a leading BOM accepted). The coordinator scanned harness/, AGENTS.md and this record for personal data at close and found none.
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution: carried to the week-close reviewer (D-011)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-015` prints these lines):

- .project/features/FEATURE-015/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-015/runs/02-builder/: ok; Build status: Complete (TASK-046 to TASK-048; S1 to S7 passed, scorer figures equal the hand-worked figures)

## Branch and Close Evidence

Feature commit: 4ed3b81 (feature-branch tip the squash absorbed)
Squash commit: 7f79f96 on week-01-subject-mvp (post-commit note)
Squash content check: passed (`git diff --cached --quiet feature-FEATURE-015-harness -- . ":(exclude).project"` exit 0)
Full suite (once, at close): `npm run typecheck` exit 0 on the weekly branch with the squash staged, now covering harness/ through tsconfig.json, 2026-12-22 15:46 (no automated suite exists; the week-close type-check still runs per D-011)
Lines added (product / verification / tooling): 2 / 1077 / 0. Product: AGENTS.md +2 -1 (docs; no src/ change, `git diff --stat aa5ee04 -- src` empty). Verification: harness/test-catalog.ts +529, harness/score.ts +270, harness/known-answer.ts +82, harness/README.md +195, tsconfig.json +1 -1. The quality policy's "well under half of new product lines" cannot apply: the harness is this Enabler's whole deliverable (FR-47, P0), approved by the owner in D-010 and named file by file in the plan. Harness code 881 lines against the plan's ~550 and README 195 against ~110: one message per mistake across the validation rule ids, typed row shapes, the text formatter, and every scoring definition spelled out in the README
Manual checks added (MT-...): none (AC-006 security proof run by the builder: git status, git check-ignore and a personal-data scan; the coordinator repeated the scan)
Skipped checks and reasons: independent reviewer and GitNexus detect_changes (week close, D-011); the loader's twitter and shortener paths, `id_collision` and a mid-transaction write failure were checked by reading only
Weekly branch: week-01-subject-mvp
Push result: skipped - no configured upstream (nothing is pushed before FU-001)
GitNexus diff impact: deferred to week close (D-011). Git-diff risk summary: new harness/ (not in package.json `files`, so not published; `npm pack --dry-run` lists no harness/ file), run with `npx tsx harness/known-answer.ts load|score|silver`, guarded to catalogs under test-fixtures/; it only calls `upsertItem`, `upsertInstanceFts` (through upsertItem), the canonicalisers, the kind rules and `saveSubjectStates`, all unchanged; tsconfig.json now type-checks harness/. No src/ change
Roadmap/docs update: roadmap not needed (M2 advances); docs: harness/README.md (format, commands, scoring definitions, pass line, safety rules), AGENTS.md layout line and the test-fixtures clause
Continuity ledger pointers:
- Follow-ups (FU-...): FU-016 (narrowed: the harness writes `parked` and `taken_over` for test catalogs), FU-015 (note: harness commands are builder-only and stay out of the skill), FU-013, FU-017, FU-019 (unchanged)
- Lessons (LL-...): none
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-001
- Decisions (DEC-...): D-010, D-011, D-012, D-014
Closed at: 2026-12-22T15:46:35+03:00

## Checkpoint / Resume

Incomplete Tasks: none (TASK-046 to TASK-048 Complete in builder run 02)
Blockers: none
Known risks: verification code must stay well under half of new product lines unless the plan names why (quality-policy.md; the harness is approved by D-010 and the plan names its files); the two-direction mapping is easy to get wrong (the smoke compares with figures worked out by hand); the loader must write rows through the product's own row code so search entries exist, and keep the never-drop rule; the silver catalog holds personal saves and must stay in the git-ignored test folder
Safe resume command: N/A - closed
