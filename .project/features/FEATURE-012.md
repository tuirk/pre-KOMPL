# Feature Delivery Record: FEATURE-012

## Identity and Scope Snapshot

Epic: EPIC-003 Subjects on every save, checked by code
Feature: FEATURE-012 Run digest and whole-catalog counts
Type: Feature
Outcome: After each subject run, pre-KOMPL reports the whole-catalog counts, flags one new proposal for the next sync when one subject is too large or many are near-empty, and writes one short digest of plain facts that asks nothing of the person.
Traceability (prd_link): Amendment 2 Change 1 steps 9 and 10, FR-29, FR-30
Week / queue position: week-02, lane B position 1 of 2 (B1) (lanes per D-011)
Feature branch: feature-FEATURE-012-digest (worktree D:/pre-kompl-wt/FEATURE-012)
Weekly branch: week-02-subjects-current
Status: closed
Research: local-only - the counts, the re-proposal flag and the digest are local reads and writes over the subject tables through the existing better-sqlite3 driver; the agent's token figure is whatever the agent reports; no network, LLM or outside service is involved (NFR-1), so no current external fact could change the plan.
Implementation plan: .project/implementation-plan.md (planner run 01, Ready for builder); committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | After tagging, the product reports the largest subject's share, the subjects with 0 or 1 save, and the no-fit and unsure shares, as plain text and as JSON | smoke | passed | Builder run 02, copies of the owner's catalog in test-fixtures/f012/ (394 instances). S1 copy A (single-run trial, hand-written list of 7, one subject about a third), `subjects counts` text and `--json`: 394 saves; largest "Trading and markets" 123 (31.2%); 4 of 7 subjects with 0 or 1 save, each named; no subject fits 232 (58.9%); unsure 19 (4.8%); not yet tagged 0; the partition adds up. S2 copy B (two-run trial): largest 16%, 1 of 7 near empty (14.3%), no fit 69 (17.5%), unsure 19 (4.8%), nothing crossed, flag clear (judged). |
| AC-002 | A largest share above a quarter, or a share of near-empty subjects above a set level (both settings), records a flag asking for one new proposal at the next sync, cleared once that proposal is made | smoke | passed | S1: `crossed` holds largest_share and near_empty, flag set with both reasons; two more `counts --json` runs keep the same set_at (sticky). S2: copy B `counts --max-near-empty 10` crosses near_empty (14.3% > 10) and sets the flag. S4 copy C: a flag written by hand into `meta` is cleared by a fix-round `subjects propose` (`set:false`, `cleared_at`); after `subjects set`, `counts` shows flag clear and not judged ("365 saves are not yet tagged") although near_empty was crossed, so the judging guard holds. The clear on a set list waits for FEATURE-013 (FU-030). |
| AC-003 | Each run writes a digest of plain facts with no task in it (subjects, saves tagged, no-fit, unsure, trial agreement or single run, changes since the last digest, the agent's tokens when reported) | smoke | passed | S3 copy A: `digest` before any is written refused `no_digest` (exit 1); first `digest --write` says "single run", no tokens line, "This is the first digest", and the next-sync line; after `undo-batch` (65 tags), `digest --write --tokens 48000 --json` gives agent_tokens 48000, changes with_subject 143 to 121, no fit 232 to 189, not yet tagged 0 to 65, 1 round of tagging undone, and the tokens line; `digest` and `digest --json` print that digest exactly (compared by script). Copy B: "same answer for 30 of 30 (100%)", no next-sync line. `digest --tokens 5` without `--write` refused `bad_shape`. Word scan of the three texts (no_fit, unsure_reason, trial, fix round, variant, topic group, batch, "?", please, "you should", approve): 0 hits; no line asks anything. |
| AC-004 | A person with technical tendencies who is not a developer understands the digest without the taxonomy's vocabulary | manual (week close) | manual_pending | MT-008 (week close): the owner reads the two digests in "Digest texts for MT-008" below. |

## Digest texts for MT-008

Written by builder run 02 on catalog copies with a hand-written list of 7 subjects (the subject names are made up for the test; the counts come from a copy of the owner's catalog).

Digest 1, copy A's second digest (single run, tokens, changes since the last digest, next-sync line):
```
Subject digest, 2026-12-22 16:51 UTC
The list has 7 subjects: AI agents and language models, Crypto, Cybersecurity, Gardening, Nutrition and health, Programming tools, Trading and markets.
121 of 394 saves have a subject (29 of them from their GitHub topics).
No subject fits: 189 saves (48%).
Unsure: 19 saves (4.8%).
Not yet tagged: 65 saves.
The largest subject is "Trading and markets" with 101 saves (25.6% of all saves).
Subjects with 0 or 1 save: Crypto (0), Cybersecurity (0), Gardening (0), Nutrition and health (0).
Before tagging, the list was tested on 30 saves in a single run (a second, separate run could not be started), so agreement between runs was not measured.
At the next sync the agent will propose a new list, because of the counts on 2026-12-22 16:50 UTC: "Trading and markets" holds 31.2% of all saves, above a quarter, and 4 of 7 subjects (57.1%) have 0 or 1 save, above a quarter.
Since the last digest (2026-12-22 16:51 UTC): saves with a subject 143 to 121 (-22); no subject fits 232 to 189 (-43); not yet tagged 0 to 65 (+65); 1 round of tagging undone.
The agent reported using 48,000 tokens for this run.
```

Digest 2, copy B's digest (two runs, no request):
```
Subject digest, 2026-12-22 16:51 UTC
The list has 7 subjects: AI agents and language models, Crypto, Cybersecurity, Gardening, Nutrition and health, Programming tools, Trading and markets.
306 of 394 saves have a subject (29 of them from their GitHub topics).
No subject fits: 69 saves (17.5%).
Unsure: 19 saves (4.8%).
The largest subject is "AI agents and language models" with 63 saves (16% of all saves).
Subjects with 0 or 1 save: Gardening (0).
Before tagging, the list was tested on 30 saves by two separate runs, which gave the same answer for 30 of 30 (100%).
This is the first digest.
```

## Independent Review and Repair

Reviewer decision: pass with findings (week-02 reviewer run 01, .project/weeks/week-02/runs/01-reviewer/, D-011)
Feature close readiness: Ready on builder evidence; independent review deferred to week close (D-011)
Review findings: Pass with findings: nit, `digest --tokens 0` is accepted (FU-056); FU-030 resolved by FEATURE-013; line overrun (646 against ~380) is an estimate miss, not a policy breach
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution: carried to the week-close reviewer (D-011)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-012` prints these lines):

- .project/features/FEATURE-012/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-012/runs/02-builder/: ok; Build status: Complete (TASK-032, TASK-033; S1 to S4 and the regression passed)

## Branch and Close Evidence

Feature commit: d346e3d (feature-branch tip the squash absorbed)
Squash commit: 1b8884d on week-02-subjects-current (post-commit note)
Squash content check: passed (`git diff --cached --quiet feature-FEATURE-012-digest -- . ":(exclude).project"` exit 0)
Full suite (once, at close): `npm run typecheck` exit 0 on the weekly branch with the squash staged, 2026-12-22 (no automated suite exists; the week-close type-check still runs per D-011)
Lines added (product / verification / tooling): 646 / 0 / 0. Product: src/subject-digest.ts +547 (new), src/cli.ts +26, src/subject-list.ts +5, skills subject-run.md +24 and SKILL.md +6, docs/decisions/subject-design.md +6, README.md +2. Over the plan's about 380: the module holds counts, levels, the flag and the digest text with both commands; no scope added
Manual checks added (MT-...): MT-008 (AC-004, the digest read)
Skipped checks and reasons: independent reviewer and GitNexus detect_changes (week close, D-011); the exact-boundary case of the levels (left to the reviewer's reading); the flag clear on a set list (no set-list proposal path until FEATURE-013, FU-030)
Weekly branch: week-02-subjects-current
Push result: skipped - no configured upstream (nothing is pushed before FU-001)
GitNexus diff impact: deferred to week close (D-011). Git-diff risk summary: new src/subject-digest.ts reached only through two new `subjects` subcommands (`counts`, `digest`); one call added inside `storeProposal` (impact LOW, one caller); writes only two `meta` keys; db.ts, search.ts, commands.ts, subject-tagging.ts and subject-trial.ts unchanged; instance and item totals unchanged in the regression
Roadmap/docs update: roadmap not needed (M3 advances); docs updated by the Feature (skill step 9 and subject-run.md, README rows, subject-design.md)
Continuity ledger pointers:
- Follow-ups (FU-...): FU-030 (new: the flag clear on a set list, FEATURE-013), FU-031 (new: AGENTS.md lines, with FU-023), FU-017 and FU-019 (unchanged; read only)
- Lessons (LL-...): none
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-001
- Decisions (DEC-...): D-010, D-011
Closed at: 2026-12-22T19:56:17+03:00

## Checkpoint / Resume

Incomplete Tasks: none (TASK-032 and TASK-033 Complete in builder run 02)
Blockers: none
Known risks: the quarter and near-empty levels are judgement and stay settings; a digest that reads like a to-do list would bring the user's step back in (MT-008 checks it)
Safe resume command: none (closed; week-02 squash-merged into main)
