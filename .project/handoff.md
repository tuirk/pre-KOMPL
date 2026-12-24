# Handoff

## Current Status

Phase: weekly; week-03 closed 2026-12-24 18:29 and squash-merged into main (this commit; SHA in the next records update); not pushed. Weekly branch week-03-method-v4 kept for its per-Feature commits
Last closed Feature: FEATURE-039 (3a2d1e3 on week-03-method-v4). Week-03 Features: FEATURE-038 35f3390, 031 d668d3e, 032 ab192e8, 034 8738897, 033 394c753, 035 6c578fc, 011 a0f9d30, 036 afaaca8, 039 3a2d1e3
Active Feature / branch: none
Task progress: every week-03 Task Done
Remaining Week Feature Ledger: none
Last verification: `npx tsc --noEmit` exit 0 at 3a2d1e3; squash matches the weekly branch
Owner instructions: "until you really need me dont stop and continue the chain"; "go, unless you really need me dont ask"; "also do parallel tasking"; paid runs pin exact model ids ("keep it stable", D-040)

## Last completed

/feature-close FEATURE-039 on 2026-12-24 17:28.

/week-close week-03 paused on 2026-12-24 14:00: reviewers and audit passed with no required fix; the owner added FEATURE-039 (D-039). Run 03-reviewer's result has no `Decision:` line (the packet asked only for `Review decision:`); not relaunched, its content is complete.

/feature-close FEATURE-036 on 2026-12-24 13:14. Before it: /feature-close FEATURE-011, FEATURE-035.

/feature-close FEATURE-031 on 2026-12-23 00:55. Before it:

/feature-close FEATURE-038 on 2026-12-23 00:25 (first squash of week-03; it also carries the /breakdown, /mvp-slice and /week-start records and .project/method-v4-plan.md). Before it:

/week-start for week-03 on 2026-12-23 00:10 (queue approved by the owner's "43", "go, unless you really need me dont ask" and "also do parallel tasking"). Before it, the same evening:

/breakdown on 2026-12-22 (late): Amendment 3 (method v4, D-018 to D-036) recorded as Features. Engineering plan copied into the repo as `.project/method-v4-plan.md` (from D:/pre-kompl-wt/method-fix-plan/plan.md), so the planners read it from the repo.

## Feature backlog snapshot

- Epics: 8; Features: 39 (Done 26, Ready 9, Backlog 4); Tasks: 102 (.project/tasks.md)
- Next: /week-start picks week 04's queue (M4 sync and gap-filling and the rest of the Ready Features)

## Refinement needed

- FEATURE-037: no AC, test plan or Tasks until a trigger fires (D-022, Q16)
- FEATURE-017 (Q11), FEATURE-020 (Q10), FEATURE-025: unchanged Backlog

## Current MVP

Status: validated (D-017), preserved at the week-03 close: FEATURE-004, 005, 007, 008, 015, 014, 016. Method v4's fair pass line (D-024) is met in FEATURE-036 stage 2 and FEATURE-039's re-runs (week-close.md, MVP Reconciliation).

## MVP Slice Record

/mvp-slice 2026-12-22 (late): validated MVP preserved, no new council (reference: a validated MVP is kept unless a refinement removed or materially altered one of its Features, or the owner asks to reconsider). Checked: all 7 MVP Features exist in tasks.yml, are Done, and the Amendment 3 breakdown did not change them (FEATURE-015 only gained a dependent, FEATURE-031). The open product risk stays R-001 (list shape), addressed by milestone M7 and proven or disproven by FEATURE-036 against D-024's fair pass line.

## Last Verification

Code: `npx tsc --noEmit` exit 0 at 3a2d1e3 (weekly branch), squashed unchanged into main
Backlog lint: PASS (39 Features, 102 Tasks)
Manual checks pending (MT-...): MT-001, MT-002, MT-006 to MT-015 (MT-014 needs her go; MT-006 and MT-007 run on her real catalog after this merge)

## Open Risks and Continuity Pointers

Open Follow-Up IDs: FU-067 (answer-key names in the skill examples), FU-066 (results article, D-038), FU-065 (Sonnet tokens, D-041), FU-064, FU-063, FU-062, FU-061, FU-059, FU-058, FU-057, FU-056, FU-055, FU-051, FU-050 (trial unused; v5), FU-049, FU-001 and FU-025 (before any push); full list in followups.md
Lesson IDs to carry: LL-001, LL-002, LL-003 (reviewer packets ask for both result lines)
PRD / architecture deviation IDs: none
App / tool quirk IDs: QUIRK-001 to QUIRK-005
Decision IDs: D-001 to D-041
Risks: R-001 reduced (method v4 measured; real catalog MT-014 and RA-19 open), R-003 mitigated in code (MT-006 pending), R-004
Decision needed: none now. Before any push: FU-001 and FU-025

## Resume

Next recommended action: /week-start for week 04
Resume command: /solo-factory:week-start
Important context: brownfield repository; keep the existing AGENTS.md product rules (never-drop, FTS maintenance, no test runner without asking; the known-answer harness is approved by D-010). The owner's real catalog is the only copy; use fresh copies in `test-fixtures/` (see quality-policy.md). Never push or publish without her go. Any paid model use needs her yes first and the cheapest fitting model. Paid runs pin exact model ids (D-040).
