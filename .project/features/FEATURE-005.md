# Feature Delivery Record: FEATURE-005

## Identity and Scope Snapshot

Epic: EPIC-002 The agent builds the subject list, and the user can always correct it
Feature: FEATURE-005 The agent proposes the list, and code checks its rules
Type: Feature
Outcome: The agent reads a build sample of 50 saves, writes a one-line summary of each before any list exists, and submits a proposed list of about 20 to 60 subjects; pre-KOMPL stores it only if it passes the list rules, gives each subject a permanent identifier, and keeps it proposed until the trial.
Traceability (prd_link): PRD FR-7, FR-9; Amendment 1 Change 2, FR-23; Amendment 2 Change 1 steps 2 and 3, FR-7 to FR-9 (amended); RA-9; D-005
Week / queue position: week-01, lane A position 2 of 7 (A2, MVP; lanes per D-011)
Feature branch: feature-FEATURE-005-subject-proposals (worktree D:/pre-kompl-wt/FEATURE-005; kept until week-close cleanup)
Weekly branch: week-01-subject-mvp
Status: closed
Research: local-only - the build sample, summaries, list proposal and list-rule checks are local code over catalog rows and the subject tables FEATURE-004 added, through the existing better-sqlite3 driver; the agent's proposals come from the user's own agent, never an LLM inside pre-KOMPL (NFR-1), so no current external fact could change the plan.
Implementation plan: .project/implementation-plan.md (planner run 01, Ready for builder); committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | The agent gets a build sample of 50 saves without GitHub topics (a setting), spread across folders and sources, as JSON with title, description, address, folder words and video tags | smoke | passed | Builder run 02, S1 on a fresh copy in test-fixtures/s/ (394 instances: github 76, web 240, youtube 77, twitter 1; 395 items). Q1 before any write: 346 candidates. `subjects sample`: v1 upgrade line on stderr, backup catalog.db.bak-before-upgrade-v1-20261222-140038; sample smp_8c1f0c28-05a, 50 of 346, sources web 35 / youtube 11 / github 4, top folders Cyber DYOR 28 / Cryptoverse 15 / (no folder) 6 / PURCHASE BOTS 1. Two `--json` runs byte-identical (same sample_id, same 50 ids in order); every save has title, description, address, folder_words, video_tags, summary null; 7 YouTube saves with video_tags, 44 with folder_words. Q2 `50\|0\|3`. `--size 40` refused exit 1 pointing to `--redraw`; `--size 0` refused. `--redraw --json`: new sample smp_0e059e5a-17d, 50 saves, 8 overlap with the first; Q2 `50\|0\|3`; samples count 1. |
| AC-002 | The agent submits a one-line summary for each build-sample save, and a list proposal is refused until the summaries are in | smoke | passed | S2: `propose list22.json` before summaries refused exit 1 `summaries_missing` (50 of 50), `list` prints "No subjects yet.". sum-bad.json refused exit 1 naming `not_in_sample`, `empty_summary`, `line_break`; COUNT(summary) 0. sum-a.json: "Stored 30 summaries. 30 of 50", 20 ids listed missing; propose still refused (20 of 50). sum-b.json through stdin (`-`): 50 of 50; `sample --json` shows summaries_in 50, same sample_id. |
| AC-003 | A proposed list is stored only when every subject has a name, a "for" and a "not for" note, no name or variant appears twice, and each topic group sits in at most one subject; a breaking list is refused naming each broken rule; outside about 20 to 60 subjects it is stored with a warning | smoke | passed | S3: gather 38 topic groups. list-bad.json refused exit 1 with exactly 3 problems: `missing_not_for_note` ("Cybersecurity" (subject 13)), `duplicate_variant` ("python" in "Python programming" and "Machine learning"), `group_in_two_subjects` (group "llm" (llm, llms) through llm and llms); `list` still "No subjects yet."; `--json` gives {stored:false, problems:[3]} exit 1. list-unknown.json refused `unknown_topic_word` ("not-a-topic-xyz"). Extra refusals by stdin: `no_subjects`, `bad_shape` (not JSON; entry not an object; variants not an array), `missing_name`, `duplicate_name` (React / react). list22.json: "Stored 22 proposed subjects: 0 kept their identifiers, 22 new, 0 dropped." no warning, exit 0. list12: stored with "Warning: 12 subjects; the method aims at about 20 to 60. The list is stored." exit 0; `--json` warnings holds it. |
| AC-004 | Each stored subject gets a permanent identifier separate from its name, shows its origin and topic groups in plain and JSON output, and stays proposed until the trial ends | smoke | passed | S4.1: `list` plain and `--json`: 22 subjects, ids `sub_...` differ from names, all state proposed, origin proposal; "Large language models" (held by key `llm`) shows llm (llm, llms); "Open source software" (held by `opensource` only) shows open-source (open-source, opensource); 12 subjects show "Topic groups: none" / `[]`; topic_group_variants 17 = words shown. `subjects sample --redraw` refused exit 1 once a list exists. No command sets a list (list_is_set guard not exercised, as planned). |
| AC-005 | A new proposal replaces the proposed list before the trial ends, and a subject submitted again under the same name keeps its identifier | smoke | passed | S4.2: list22-renamed ("Home networking" -> "Networking at home", "React" -> "react"): "21 kept their identifiers, 1 new, 1 dropped"; list-a vs list-b: 21 names (case-insensitive) same ids, react keeps id and created_at, old Home networking id gone, new id for the renamed one. S4.3 as written used list22 names (incl. "Home networking") against list-b: 11 kept, 1 new, 11 dropped, warning. Rerun on the plan figures: list22-renamed again, then its first 12 names: "12 kept their identifiers, 0 new, 10 dropped" + warning; all 12 ids equal list-b2. Orphan topic_groups 0, orphan variants 0. S5: status 395 items / 394 instances (unchanged), `search agents --limit 3` 66 results, gather 38 groups (unchanged), subject_changes 0, one .bak-before-upgrade-v1 file; C:/Users/tuana/.pre-kompl and the real catalog unchanged. |

## Independent Review and Repair

Reviewer decision: pass with findings at week close (D-011; .project/weeks/week-01/runs/02-reviewer (lane A), git-ignored; no blocker for this Feature; findings routed to FU-009, FU-023, FU-024, FU-025)
Feature close readiness: Ready on builder evidence; independent review deferred to week close (D-011)
Review findings: none yet (week close). Builder reviewer focus to carry: rule ids in `checkListRules` and one message per mistake (`group_in_two_subjects` only when holders reach a group through different words; a subject holding `python` and `py` against another holding `python` reports both a duplicate variant and a group conflict); the delete order in `storeProposal` (proposed subjects' variants, their groups, update or insert subjects, delete dropped subjects, insert groups and variants) under foreign keys; `subject-gather.ts` changed by two `export` keywords only; the `--redraw` guard and the `--size` refusal; `resolveVariant` (exact stored word, then the spelling key against the gather vocabulary); no `subject_changes` rows; the untested `list_is_set` gate; the summaries refusal JSON and its rule ids, chosen by the builder (FU-015). The coordinator read the store transaction at close.
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution: carried to the week-close reviewer (D-011)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-005` prints these lines):

- .project/features/FEATURE-005/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-005/runs/02-builder/: ok; Build status: Complete (TASK-013, TASK-014, TASK-029; S1 to S5 passed)

## Branch and Close Evidence

Feature commit: 632be38 (feature-branch tip the squash absorbed)
Squash commit: ea8e18f on week-01-subject-mvp (post-commit note)
Squash content check: passed (`git diff --cached --quiet feature-FEATURE-005-subject-proposals -- . ":(exclude).project"` exit 0)
Full suite (once, at close): `npm run typecheck` exit 0 on the weekly branch with the squash staged, 2026-12-22 14:07 (no automated suite exists; the week-close type-check still runs per D-011)
Lines added (product / verification / tooling): 806 / 0 / 0. Product: 790 TypeScript (src/subject-list.ts +377 new, src/subject-sample.ts +374 new, src/cli.ts +37, src/subject-gather.ts +2 -2 export keywords) and 16 docs (docs/decisions/subject-design.md +9 -2, README.md +4, AGENTS.md +3 -1). About 35% over the plan's 520-600: plain-text output, refusal messages and WHY comments; no scope added
Manual checks added (MT-...): none (every AC has smoke proof)
Skipped checks and reasons: independent reviewer and GitNexus detect_changes (week close, D-011); the `list_is_set` gate (no command sets a list before FEATURE-007)
Weekly branch: week-01-subject-mvp
Push result: skipped - no configured upstream (nothing is pushed before FU-001)
GitNexus diff impact: deferred to week close (D-011). Git-diff risk summary: two new modules reached only through four new `subjects` subcommands (sample, summaries, propose, list) in src/cli.ts; they write only the step-1 tables samples, sample_saves, subjects, topic_groups and topic_group_variants, each write in one transaction; src/subject-gather.ts exports two existing helpers. No change to src/db.ts, openDb, schema steps, ingest, FTS, search or reclassify
Roadmap/docs update: roadmap not needed (M2 advances); docs updated by the Feature (subject-design.md "Where it lives", README and AGENTS.md command lines)
Continuity ledger pointers:
- Follow-ups (FU-...): FU-014 (new at planning, for FEATURE-007), FU-015 (new: the skill documents the subject command contracts), FU-013 (unchanged; no schema step 2)
- Lessons (LL-...): none
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-001
- Decisions (DEC-...): D-005, D-010, D-011, D-012
Closed at: 2026-12-22T14:07:35+03:00

## Checkpoint / Resume

Incomplete Tasks: none (TASK-013, TASK-014, TASK-029 Complete in builder run 02)
Blockers: none
Known risks: a 50-save sample can miss small topics (RA-9; upkeep adds them later, FEATURE-013); no LLM inside pre-KOMPL (NFR-1, RA-17); code checks the order of summaries and proposal and the list rules, not whether the subjects are good (quality is the MVP test's, EPIC-005); the build sample must stay apart from FEATURE-007's trial sample
Safe resume command: N/A - closed
