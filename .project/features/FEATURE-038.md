# Feature Delivery Record: FEATURE-038

## Identity and Scope Snapshot

Epic: EPIC-008 Subject lists keep their shape
Feature: FEATURE-038 What the user changed or restored is never reversed
Type: Bug
Outcome: A user's undo of an agent or automatic change protects what it restored, the same way a user's own correction does, and replacing the list after a re-proposal keeps every user change and its topic groups intact.
Traceability (prd_link): PRD FR-10 (amended), UJ-5, UJ-7 (FEATURE-006's outcome); D-036; FU-053, FU-054, FU-055
Week / queue position: week-03, C1 (lane C: 038 -> 011)
Feature branch: feature-FEATURE-038-user-changes-kept (worktree D:/pre-kompl-wt/FEATURE-038)
Weekly branch: week-03-method-v4
Status: closed
Research: local-only - every fact the plan needs is in this repository, the PRD's Amendment 3, `.project/method-v4-plan.md` (written from fresh research on 2026-12-22) and the git-ignored run data; no current external API, library, vendor or price can change the plan
Implementation plan: committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | After the user undoes an agent or run change (a rename, notes edit, merge, split or retirement), a later agent or run change that would redo it is refused or skipped with a named reason, and upkeep does not retire a subject whose retirement the user undid. | smoke | passed | Builder run 02, copy test-fixtures/f038/a (seed f012/a). Upkeep run 1 empty: Crypto, Cybersecurity, Gardening, Nutrition. Nutrition: agent rename #7, user undo #8, agent rename again refused protected_user_change "... in change #8 (undo of change #7, rename)"; agent notes for #9, user undo #10, again refused (#10, notes); agent not_for applied #11 (legitimate direction). Programming tools: agent split #12, user undo #13, split again refused (owner of tg_2648289b-7c3). Crypto: agent merge #14, user undo #15, merge again and retire refused (state, #15). Cybersecurity: agent retire #16, user undo #17, retire again refused. Control: agent rename of Trading applied #18. Upkeep run 2: Gardening retired (#20, run), Crypto and Nutrition kept protected_user_change, Cybersecurity kept_after_undo. `subjects log` shows undo rows #8/#10/#13/#15/#17 by user; next undo #20 truthful. typecheck exit 0. |
| AC-002 | An agent merge of a subject the user renamed is refused, the same as any other agent change to a user-protected subject. | smoke | passed | Same copy a: user rename #19 of AI agents and language models to "AI agents and LLMs"; agent merge into Markets and trading refused protected_user_change naming change #19 (rename); agent retire refused the same; upkeep run 2 as in AC-001. |
| AC-003 | When a re-proposal replaces the set list, a kept subject the user retired gets no new topic groups, a subject kept only by a user rename, notes or state change keeps its topic groups, and no save loses a tag or a topic. | smoke | passed | Copy b: propose repro.json stored (kept 4, new 1 Woodworking, dropped 3); trial --size 6, run 1 all no-fit, single-run: fix_round_allowed. User changes #8 retire Programming tools, #9 notes for Trading, #10 rename AI to "AI agents and LLMs". `subjects set --json` set true. Snapshot diff: groups identical (4 groups kept under Trading and AI; replaced.groups inserted [], deleted [], moved []; no python/typescript group, Programming tools retired); subjects diff only Woodworking proposed->set and Cybersecurity set->retired (0 tags returned); live tags identical (1802 lines); kept_user_changes [for:sub_46ee0b36-009, name:sub_bde75ee5-46f, state:sub_ddb36672-410]; `search "" --subject "AI agents and LLMs"` lists 18 saves, origin topic. |
| AC-004 | When replacing the list breaks a list rule, `subjects set` stops with a named refusal and nothing changes, instead of a raw error. | smoke | passed | Copy c (copy b after run 1): user rename #8 of Crypto to "Woodworking" applied. `single-run --max-no-fit 100 --json` refused replacement_breaks_rules (duplicate_name, sub_1cbca498-67d and sub_f49be309-169), exit 1, no stack trace; groups, subjects, tags, trial_runs and change count equal S0; trial still waiting_for_runs. `single-run --json` recorded, fix_round_allowed. `set --json` refused replacement_breaks_rules, exit 1, snapshot equal S1. User undo of #8, then `set --json` set true. |

## Independent Review and Repair

Reviewer decision: pass with findings - week-03 close reviewer run 01 (.project/weeks/week-03/runs/01-reviewer/, git-ignored); no required fix; week audit run 04 Ready with accepted risks
Feature close readiness: Ready by builder evidence; independent review at week close (D-011)
Review findings: (1) nit: replaceList's move case - a kept staged subject the user retired left a topic group deleted from its current holder; fixed by FEATURE-039 (note 1, the `heldOn` kept branch)
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution: each focus item checked by reviewer run 01 (undo protection both ways, agent merge of a user-renamed subject refused, replaceList groups, named refusal at set)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-038` prints these lines):
- .project/features/FEATURE-038/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-038/runs/02-builder/: ok; Build status: Complete

## Branch and Close Evidence

Feature commit: 61a5487 (feature-FEATURE-038-user-changes-kept tip the squash absorbed)
Squash commit: 35f3390 on week-03-method-v4 (post-commit note)
Squash content check: passed (`git diff --cached --quiet feature-FEATURE-038-user-changes-kept -- . ":(exclude).project"` exit 0)
Full suite (once, at close): `npm run typecheck` exit 0 on the feature branch (2026-12-23)
Lines added (product / verification / tooling): 114 / 0 / 0 (`git diff --numstat week-03-method-v4`: src/subject-corrections.ts +53/-6, src/subject-trial.ts +26/-10, src/subject-reproposal.ts +24/-4, src/subject-upkeep.ts +8/-1, docs/decisions/subject-design.md +3/-3)
Manual checks added (MT-...): none
Skipped checks and reasons: independent reviewer and GitNexus detect_changes at week close (D-011); the trial-tags refusal path and the rare move case not smoked (plan); the optional pre-fix run on HEAD skipped (plan marks it optional)
Weekly branch: week-03-method-v4
Push result: skipped - no configured upstream (no push without the owner's go, FU-001)
GitNexus diff impact: week level at the week-03 close: auditor run 04 detect_changes main..afaaca8 (519 symbols, 47 files, critical by reach; every affected process in the subject commands and the harness, none in ingest, search, openDb, rebuild-fts or the sources). Git-diff risk summary: userFacts (CRITICAL reach: guardProblems, replaceList, applyChanges) now also reads live user undo rows; new exports subjectProtection (called by upkeep) and ReplacementRefused (caught in trial-tags, single-run and the re-proposal set); no exported signature changed; no schema step, command or dependency
Roadmap/docs update: docs/decisions/subject-design.md (marks, replacement, rule ids); roadmap not needed (M7 unchanged)
Continuity ledger pointers:
- Follow-ups (FU-...): FU-053 and FU-054 closed; FU-055 (undo and agent merge of a renamed subject done here; once-per-sync and the re-tag offer stay with FEATURE-035); FU-043 (named refusal done; storing the trial run before a failed set stays open); FU-058 new (a user undo of an agent or run add is not protected)
- Lessons (LL-...): none
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): none
- Decisions (DEC-...): D-036 (built), D-011 (review at week close)
Closed at: 2026-12-23T00:20:00+03:00 (corrected at the FEATURE-034 close; the committed copy said 00:25)

## Checkpoint / Resume

Incomplete Tasks: none
Blockers: none
Known risks: over-protection by A2 (a user rename or notes fact also blocks an agent or run retire; undo facts never expire); lane A's FEATURE-032 merges on top of the same corrections code
Safe resume command: N/A - closed
