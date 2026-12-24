# Session Log

## 2026-12-21 16:56

Command: /project-init
Session type: init
Feature / tasks: none
Summary: Added Solo Factory project memory and agent rules to the existing pre-KOMPL repository (cloned from tuirk/pre-KOMPL, full history), from the PRD approved on 2026-12-21 for the taxonomy update (kind fix and subject list). Existing code, README.md and .env.example are unchanged; AGENTS.md keeps its product rules with lifecycle sections added; .gitignore gained the two run-folder lines.
Changed files: .project/ (state.json, quality-policy.md, handoff.md, session-log.md, prd.md, roadmap.md, week-plan.md, health.md, followups.md, decisions.md, release-log.md), AGENTS.md, CLAUDE.md, .claude/rules/typescript.md, .gitignore
Verification: `npm run typecheck` passed; smoke `status` on a catalog copy in test-fixtures/ matched the PRD baseline; `sf-run check-product .` printed ok; GitNexus index built.
Evidence limitations: no test runner exists by design, so Feature proof relies on the type-check and smoke runs.
Blockers / decisions: publishing path for `.project/` records is the owner's decision before any push (see handoff.md).
Continuity IDs updated: none
Next: /solo-factory:breakdown

## 2026-12-21 19:25

Command: /breakdown
Session type: planning
Feature / tasks: FEATURE-001 to FEATURE-011, TASK-001 to TASK-028
Summary: Ran the council on the approved PRD. The owner settled Q4 (review after each import), asked for research on kind values and the threshold (research/02-kind-values-and-threshold.md), reviewed the draft and approved PRD Amendment 1 (format-only kinds, agent tagging with a checked 30-save sample, bottom-up proposals, folder words as clues), which was appended to both PRD copies. The backlog was rebuilt from the amended PRD.
Changed files: .project/tasks.yml, .project/tasks.md, .project/roadmap.md, .project/prd.md, .project/decisions.md, .project/followups.md, .project/state.json, .project/handoff.md, .project/session-log.md
Verification: breakdown lint PASS (4 Epics, 11 Features, 28 Tasks, 9 Ready, 2 Backlog)
Evidence limitations: kind counts for the author's catalog are estimates from a throwaway prototype on a read-only copy, not product code.
Blockers / decisions: D-001, D-002, D-003; FEATURE-004 and FEATURE-005 wait for Q3 and Q8 (FU-002); publishing path before any push (FU-001).
Continuity IDs updated: FU-001, FU-002, QUIRK-001, D-001, D-002, D-003
Next: /solo-factory:mvp-slice

## 2026-12-21 19:35

Command: /breakdown (refinement)
Session type: planning
Feature / tasks: FEATURE-004, FEATURE-005 and their Tasks
Summary: The owner set PRD Q3 (3 saves, a setting) and Q8 (50 saves, a setting); the two placeholders were filled and both Features marked Ready.
Changed files: .project/tasks.yml, .project/tasks.md, .project/decisions.md, .project/followups.md
Verification: breakdown lint PASS (11 of 11 Features Ready)
Evidence limitations: none
Blockers / decisions: D-004, D-005; FU-002 closed
Continuity IDs updated: D-004, D-005, FU-002
Next: /solo-factory:mvp-slice (same session)

## 2026-12-21 19:40

Command: /mvp-slice
Session type: planning
Feature / tasks: FEATURE-004, FEATURE-005, FEATURE-006, FEATURE-007
Summary: Risk council ranked the agent's tagging quality (R-001) as the project-killing assumption. Selected the thin vertical FEATURE-004 to FEATURE-007 as the MVP, with the owner's pass line (at most 3 wrong and 6 "no subject fits" of a spread 30-save sample after one round of fixes) and a by-hand dry run before week 1 builds.
Changed files: .project/health.md, .project/roadmap.md, .project/state.json, .project/handoff.md, .project/followups.md, .project/session-log.md
Verification: MVP lint below; tasks.yml and tasks.md unchanged by the selection
Evidence limitations: no evidence yet; the dry run gives an early read outside the product
Blockers / decisions: none
Continuity IDs updated: R-001 to R-004, FU-003
Next: dry run (FU-003), then /solo-factory:week-start

## 2026-12-21 19:41

Command: /week-start
Session type: planning
Feature / tasks: FEATURE-004, FEATURE-005, FEATURE-006, FEATURE-007 (committed); FEATURE-001 (stretch)
Summary: The owner approved the week-01 queue (mvp_week): FEATURE-004 to FEATURE-007 in dependency order, FEATURE-001 as stretch, nothing past FEATURE-007, the MVP run with the owner at week close, and the by-hand dry run (FU-003) before the first build. Branch `week-01-subject-mvp` created from `main` at 1ac4a18; the planning records carry over uncommitted.
Changed files: .project/week-plan.md, .project/state.json, .project/handoff.md, .project/roadmap.md, .project/session-log.md
Verification: week-start lint below; tasks.yml and tasks.md unchanged
Evidence limitations: none
Blockers / decisions: none; exception gates in week-plan.md
Continuity IDs updated: FU-003 (sequenced before FEATURE-004), FU-001, QUIRK-001, D-003, D-004, D-005
Next: FU-003 dry run, then /solo-factory:feature-orchestrator

## 2026-12-21 21:07

Command: none (planning between /week-start and /feature-orchestrator; week-plan exception gate: AC and Task changes)
Session type: planning
Feature / tasks: FEATURE-004 to FEATURE-007 (to be refined)
Summary: The FU-003 dry run was paused when the owner asked for a review of the subject list, then for sync, gap-filling, licence and folder labels, packaging for any agent, and a subject method without the human. Research (taxonomy 03 to 08, sync 01 to 05), a Fable 5.2 critique and two review pages led to D-006 to D-010. PRD Amendment 2 is drafted for approval.
Changed files: .project/decisions.md, .project/followups.md, .project/state.json, .project/handoff.md, .project/session-log.md
Verification: research claims checked against their sources where used; catalog figures from a read-only copy; GitHub API checks of 15 repos
Evidence limitations: no build or test run; the method is untested until the MVP test
Blockers / decisions: Amendment 2 needs the owner's approval
Continuity IDs updated: D-006 to D-010, FU-003 (redefined), FU-006 (closed), FU-007, FU-008
Next: owner approves Amendment 2, then /solo-factory:breakdown

## 2026-12-21 21:08

Command: none (owner approval)
Session type: planning
Feature / tasks: none
Summary: The owner approved PRD Amendment 2 in chat ("yes"); it is appended to both PRD copies and the PRD header names it.
Changed files: .project/prd.md (and D:\prd-drafts\pre-kompl-taxonomy\PRD.md)
Verification: both copies identical after the append
Evidence limitations: none
Blockers / decisions: D-010 (Amendment 2 approved)
Continuity IDs updated: none
Next: /solo-factory:breakdown

## 2026-12-21 21:30

Command: /breakdown (refinement)
Session type: planning
Feature / tasks: all; FEATURE-001 to FEATURE-011 refined, FEATURE-012 to FEATURE-030 added (TASK-029 to TASK-076)
Summary: The backlog was refined for PRD Amendment 2: subjects built, checked and applied by the agent (FEATURE-004, 005, 007, 008, 012, 013), corrections on request (FEATURE-006, no longer the sitting), the known-answer MVP test (FEATURE-015 harness, FEATURE-016 test, FEATURE-017 real links), 21 kinds in a fixed rule order (FEATURE-001 to 003), facets and SKOS (FEATURE-018 to 021), sync and gap-filling (FEATURE-022 to 027), and any-agent packaging and docs (FEATURE-011, 014, 028 to 030). The owner set delivery changes during the run: parallel builds, weekly checks and agents one effort level lower (D-011).
Changed files: .project/tasks.yml, .project/tasks.md, .project/roadmap.md, .project/state.json, .project/handoff.md, .project/session-log.md, .project/decisions.md, .project/followups.md, .project/health.md, .project/quality-policy.md
Verification: breakdown lint PASS (7 Epics, 30 Features, 76 Tasks, 26 Ready, 4 Backlog)
Evidence limitations: planning only; no build or test run
Blockers / decisions: the selected MVP no longer matches the backlog (conflict recorded in handoff.md for /mvp-slice); Q13 holds FEATURE-016
Continuity IDs updated: D-009 (SKOS confirmed), D-011 (new), FU-003, FU-004, FU-005, FU-007, FU-008 (closed into Features), R-002 (retired)
Next: /solo-factory:mvp-slice

## 2026-12-21 21:40

Command: /mvp-slice
Session type: planning
Feature / tasks: MVP re-selected: FEATURE-004, FEATURE-005, FEATURE-007, FEATURE-008, FEATURE-015, FEATURE-014, FEATURE-016
Summary: The Amendment 2 refinement had changed the selected MVP, so the owner resolved the conflict. She chose the full product chain on known-answer catalogs over a scripted spike, the FU-003 dry run on a small known-answer test catalog over her catalog copy, and Gemini CLI on its free tier as the catalog writer and third agent, with Haiku as the weaker Claude model (D-012, Q13 resolved). Q14 added: whether the pass line holds for every agent.
Changed files: .project/health.md, .project/roadmap.md, .project/state.json, .project/handoff.md, .project/decisions.md, .project/followups.md, .project/session-log.md
Verification: post-write lint (selected IDs exist in tasks.yml; tasks.yml and tasks.md unchanged; state, roadmap and handoff agree)
Evidence limitations: planning only; Gemini CLI's free tier is not yet checked
Blockers / decisions: none; D-012
Continuity IDs updated: D-012, FU-003, Q13, Q14, R-001
Next: /solo-factory:week-start

## 2026-12-21 21:49

Command: /week-start (re-approval after Amendment 2)
Session type: planning
Feature / tasks: week-01 queue: lane A FEATURE-004, 005, 007, 008, 015, 014, 016; lane B FEATURE-001, 002, 003; lane D FEATURE-028; stretch FEATURE-030, FEATURE-022
Summary: The owner approved the week-01 queue with three parallel lanes (D-011) and the Gemini CLI install for the dry run ("go"). FEATURE-016 and its Tasks were aligned to Ready after Q13 (Gemini CLI writes the catalogs and is the third agent; Haiku is the weaker model). The branch week-01-subject-mvp is kept; no new branch, no commit.
Changed files: .project/week-plan.md, .project/state.json, .project/handoff.md, .project/session-log.md, .project/tasks.yml, .project/tasks.md
Verification: breakdown lint PASS after the alignment (27 Ready); week-start lint below
Evidence limitations: none
Blockers / decisions: none; exception gates in week-plan.md
Continuity IDs updated: FU-003 (before lane A), D-011, D-012
Next: Gemini CLI install and the FU-003 dry run; /solo-factory:feature-orchestrator for lanes B and D

## 2026-12-21 21:58

Command: none (week-start follow-up: the approved Gemini CLI install)
Session type: planning
Feature / tasks: FU-003, FEATURE-016
Summary: Before installing, a check of Google's pages found that Gemini CLI's free individual access moved to Antigravity CLI on 18 June 2026 (README). Nothing was installed. The owner deferred the choice of a non-Claude writer until it is needed (D-013). Lanes B and D are unaffected; the dry run and lane A wait for that choice.
Changed files: .project/decisions.md, .project/week-plan.md, .project/handoff.md, .project/followups.md, .project/tasks.yml, .project/tasks.md, .project/session-log.md
Verification: breakdown lint PASS after the risk-note edit
Evidence limitations: Antigravity CLI's free quota has no published number; the free API key limits come from an undated page
Blockers / decisions: D-013
Continuity IDs updated: D-013, FU-003
Next: /solo-factory:feature-orchestrator for lanes B and D

## 2026-12-21 22:00

Command: /feature-orchestrator
Session type: feature delivery
Feature / tasks: FEATURE-001 (TASK-001 to 004), FEATURE-028 (TASK-039 to 041)
Summary: Lanes B and D started in parallel (D-011). Each Feature has its own git worktree under D:/pre-kompl-wt and its own branch off week-01-subject-mvp at 1ac4a18; the uncommitted planning records were copied into both. Both Features and their Epics are In Progress, with delivery records. Research is local-only for both. Planner runs launched at effort high.
Changed files: .project/tasks.yml, .project/tasks.md, .project/state.json, .project/handoff.md, .project/session-log.md; worktree records .project/features/FEATURE-001.md and FEATURE-028.md
Verification: breakdown lint PASS (25 Ready, 2 In Progress, 3 Backlog)
Evidence limitations: none yet
Blockers / decisions: none
Continuity IDs updated: none
Next: builders for both lanes after their plans

## 2026-12-21 22:19

Command: /feature-close (feature_close)
Session type: feature_close
Feature / tasks: FEATURE-001 (TASK-001 to TASK-004)
Summary: FEATURE-001 closed into week-01-subject-mvp as one squash commit. Builder run 02 Complete; smoke S1 to S4 passed on a catalog copy and a scratch catalog (21 kinds with both halves; 85 rows renamed with no network; old values gone from instances and the search index; paywalled saves keep their access status; old-name filters find the same saves; new ingests get the new names). Independent review and GitNexus impact deferred to week close (D-011). The parallel lane's records were folded in: the weekly checkout's uncommitted records were checked identical to the feature commit before the squash.
Changed files: src/kinds.ts (new), src/types.ts, src/canonicalize.ts, src/sources/github.ts, youtube.ts, twitter.ts, web.ts, src/reclassify.ts, src/search.ts, src/cli.ts, README.md, AGENTS.md, skills/pre-kompl-search/SKILL.md, docs/decisions/kind-list-format-only.md (new); project records
Verification: `npm run typecheck` exit 0; squash content check passed; staged-diff secret scan clean
Evidence limitations: the combined kind-and-status write was not exercised (no status transitions on the copy); keyed ingest and the X export path not run (D-007, no export file)
Blockers / decisions: none
Continuity IDs updated: FU-010 (new), MT-001 (new)
Next: lane B FEATURE-002; lane D FEATURE-028 Linux check (builder relaunch running)

## 2026-12-21 22:24

Command: /feature-orchestrator (paused)
Session type: checkpoint
Feature / tasks: FEATURE-002 (planning), FEATURE-028 (TASK-041)
Summary: FEATURE-002's worktree, branch and record were created off 0ce858a, and its planner launched; it was stopped after two minutes because the owner is near her usage limit (run 01 recorded failed; relaunch on resume). FEATURE-028's Linux check (builder run 03) was left to finish, after the owner started Docker herself.
Changed files: .project/handoff.md, .project/state.json, .project/tasks.yml, .project/session-log.md; worktree record .project/features/FEATURE-002.md
Verification: none new
Evidence limitations: FEATURE-028's Linux result not yet read
Blockers / decisions: none
Continuity IDs updated: none
Next: on resume, close FEATURE-028, then relaunch the FEATURE-002 planner

## 2026-12-22 11:38

Command: /feature-close (feature_close)
Session type: feature_close
Feature / tasks: FEATURE-028 (TASK-039 to TASK-041)
Summary: FEATURE-028 closed into week-01-subject-mvp as one squash commit. Builder runs 02 and 03 Complete; smoke S1 to S5 passed on Windows and Linux (package file installs globally from a scratch prefix, status runs with the native SQLite module, install-skill leaves one up-to-date copy in ~/.agents/skills and ~/.claude/skills, the catalog stays in ~/.pre-kompl or PRE_KOMPL_HOME, the package holds only bin/, src/, skills/, README, LICENSE and package.json). Before the squash, week-01-subject-mvp (0ce858a, FEATURE-001) was merged into the feature branch; the only conflict was the expected src/cli.ts import line, resolved by keeping both imports. The worktree's stale record copies were replaced by the weekly checkout's records, and FU-009 (lost from the weekly checkout's ledger) was restored. Independent review and GitNexus impact deferred to week close (D-011).
Changed files: package.json (`files` list), src/cli.ts (install-skill command), src/skill-install.ts (new), README.md; project records
Verification: `npm run typecheck` exit 0 after the merge; `npm pack --dry-run` re-check: 30 files, no forbidden names; squash content check passed; staged-diff secret scan clean
Evidence limitations: macOS untested (RA-16, FU-009); the Linux smoke ran before the weekly-branch merge, which changed no install or package line; no registry install (not published)
Blockers / decisions: none
Continuity IDs updated: FU-009 (restored to the ledger)
Next: lane B, the FEATURE-002 planner relaunch in D:/pre-kompl-wt/FEATURE-002

## 2026-12-22 12:06

Command: /feature-orchestrator, then /feature-close (feature_close)
Session type: feature_close
Feature / tasks: FEATURE-002 (TASK-005 to TASK-007)
Summary: FEATURE-002's branch was fast-forwarded to 905a4e6 and the GitNexus index refreshed there; planner run 02 (relaunch 1 of 2) returned Ready for builder; builder run 03 Complete. Web saves now get their kind from one pure rule function (src/kind-rules.ts) in the fixed order, at ingest and in reclassify; status reports "Format still unknown". S1 on a catalog copy: 323 rows updated, no status transition, unknown format 216 of 394 (55%) before and 139 of 394 (35%) after, second reclassify "Nothing to reclassify", FTS kinds equal instance kinds. S2: 29 synthetic addresses each got the planned kind, reclassify changed none. S3: all 21 values seen. V1: no network call in the rules or reclassify. Closed into week-01-subject-mvp as one squash commit. Independent review and GitNexus impact deferred to week close (D-011).
Changed files: src/kind-rules.ts (new), src/sources/web.ts, src/reclassify.ts, src/commands.ts, src/cli.ts, README.md, docs/decisions/kind-rule-order.md (new), docs/decisions/kind-list-format-only.md; project records
Verification: `npm run typecheck` exit 0; squash content check passed; staged-diff secret scan clean
Evidence limitations: 448 product TypeScript lines against the plan's 300-350; ingest no longer takes kind from page labels until FEATURE-003, so label-derived `article` saves were re-sorted by address (accepted by FEATURE-003 AC-003); RA-4 accepted misfiles (a doi.org dataset reads as paper, a two-letter path as a locale front page)
Blockers / decisions: none
Continuity IDs updated: MT-002 (new)
Next: lane B FEATURE-003; lane A waits for FU-003 and the writer choice (D-013)

## 2026-12-22 12:28

Command: /feature-orchestrator, then /feature-close (feature_close)
Session type: feature_close
Feature / tasks: FEATURE-003 (TASK-008, TASK-009)
Summary: FEATURE-003 started in its own worktree off 822e56c (research local-only); planner run 01 Ready for builder; builder run 02 Complete. New web saves store `page_labels` (og:type and JSON-LD types, following @graph and mainEntity) in source_payload_json, and step 3 of the fixed kind order reads them through the same function at ingest and in reclassify, with scholarly labels giving `paper` first and generic Article, page-part types and front pages giving no answer. S1 live ingest: OSTI and IJCAI pages labelled ScholarlyArticle became `paper` (AC-001), every row stored labels, reclassify after changed nothing (AC-002). S2: edited stored labels on a copy moved exactly the two expected rows with no fetch. S3: the post-FEATURE-002 catalog copy has no stored labels and reclassify changed no kind (AC-003). Closed into week-01-subject-mvp as one squash commit; EPIC-001 is Done and lane B is complete. Independent review and GitNexus impact deferred to week close (D-011).
Changed files: src/kind-rules.ts, src/sources/web.ts, src/reclassify.ts, src/parsers/web-peek.ts, docs/decisions/kind-rule-order.md, README.md; project records
Verification: `npm run typecheck` exit 0; squash content check passed; staged-diff secret scan clean
Evidence limitations: 24 of 26 scholarly hosts tried gave no ScholarlyArticle label to og-peek (sign-in redirects, 403s, the 64 KiB limit), so most saved journal pages keep their address kind (FU-011); several label rows were checked only on edited stored labels, not live pages; existing saves gain labels only by re-ingest (FEATURE-026)
Blockers / decisions: lane A, the only remaining committed lane, waits for the owner's writer choice (D-013) before the FU-003 dry run
Continuity IDs updated: FU-011 (new)
Next: owner decision on D-013, then the FU-003 dry run and FEATURE-004

## 2026-12-22 12:40

Command: /feature-orchestrator (paused at an exception gate)
Session type: checkpoint
Feature / tasks: none active; lane A (FEATURE-004 next) waits for FU-003
Summary: After lane B closed, no committed Feature was next-ready. The owner chose Cursor for D-013 (screenshot of her free plan, no Pro). Recorded D-014: Cursor on the free plan, always with a non-Claude model, writes the known-answer catalogs and is the third agent; FEATURE-016 and FU-003 wording follow it. Wrote the dry-run prompt for Cursor's editor agent to test-fixtures/fu003/PROMPT-for-cursor.md (60 saves, 6 planted subjects, 2 overlapping pairs, about 9 fit-nothing, misleading folders, thin titles, dead or parked pages; answer key in a separate file).
Changed files: .project/decisions.md, .project/followups.md, .project/tasks.yml, .project/week-plan.md, .project/state.json, .project/handoff.md, .project/session-log.md; test-fixtures/fu003/PROMPT-for-cursor.md (git-ignored)
Verification: none (records only)
Evidence limitations: Cursor's free-plan model choices not yet seen; the owner confirms a non-Claude model in the picker
Blockers / decisions: waits for the owner to run the prompt in Cursor
Continuity IDs updated: D-014 (new), FU-003 (writer and trigger)
Next: FU-003 dry run on catalog.json, then FEATURE-004

## 2026-12-22 13:05

Command: /feature-orchestrator (FU-003 dry run, then FEATURE-004 start)
Session type: feature delivery
Feature / tasks: FU-003; FEATURE-004 (TASK-010 to TASK-012)
Summary: The owner ran the prepared prompt in Cursor with Grok 4.6 (a non-Claude model, D-014), which wrote a 60-save known-answer catalog and a separate key in test-fixtures/fu003/. The dry run of subject method v3 Part A used fresh Claude subagents as the agent (proposal on a 30-save build sample, two independent trial runs in different list orders, one whole-catalog pass) and scripts for the code checks; the key was read only at scoring. The proposal found exactly the 6 planted subjects; trial agreement 29 of 30, no fix round; 78% right, 2% wrong, 20% unsure with a length-based thin rule, or 90%, 2%, 8% with dead or parked pages only; fit-nothing caught 8 or 9 of 9; unsure saves 8 or 22 times as likely to be wrong. Not clearly below the pass line, so FU-003 closed and lane A started: FEATURE-004's worktree, branch, record and planner launched (research local-only).
Changed files: .project/followups.md (FU-003 closed, FU-012 new), .project/tasks.yml (FEATURE-004 and EPIC-002 In Progress), .project/state.json, .project/handoff.md, .project/session-log.md, .project/features/FEATURE-004.md (new); test-fixtures/fu003/ (git-ignored)
Verification: catalog and key shape checked blind; list rules, quote and thin checks by script
Evidence limitations: one small clean catalog and one tagging model; subagent token counts include fixed overhead (about 272k for 60 saves)
Blockers / decisions: none
Continuity IDs updated: FU-003 (closed), FU-012 (new)
Next: FEATURE-004 planner, builder and close, then FEATURE-005

## 2026-12-22 13:41

Command: /feature-orchestrator, then /feature-close (feature_close)
Session type: feature_close
Feature / tasks: FEATURE-004 (TASK-010, TASK-011, TASK-012)
Summary: Planner run 01 Ready for builder (local-only research); builder run 02 Complete. Existing catalogs now upgrade through numbered structure steps in src/db.ts: on a read-write open with a step pending, the catalog file is checkpointed and copied to `catalog.db.bak-before-upgrade-v<N>-<time>` first, each step runs in one transaction with its version write, a failed step rolls back and the catalog keeps working, and read-only opens never upgrade. Step 1 adds 8 empty subject tables. New `pre-kompl subjects gather [--min-saves <n>] [--json]` groups GitHub topic words by spelling rules only (38 groups on a catalog copy) and counts recurring video tags, title words, sites and YouTube channels as clues, writing nothing. docs/decisions/subject-design.md replaces the 30 May 2026 deferral. Smoke S1 to S3 passed on catalog copies (unchanged counts, backup readable, second open silent, rollback on a forced failure). Closed into week-01-subject-mvp as one squash commit; independent review and GitNexus impact deferred to week close (D-011).
Changed files: src/db.ts, src/subject-gather.ts (new), src/cli.ts, docs/decisions/subject-design.md (new), docs/decisions/subject-authorities-deferred.md, README.md, AGENTS.md; project records
Verification: `npm run typecheck` exit 0 (builder, and at close on the weekly branch with the squash staged); squash content check passed; staged-diff secret scan clean
Evidence limitations: the busy-checkpoint backup failure was not run (needs a second process); TypeScript lines 457 against the plan's ~330; title-word clues carry honest non-subject noise (`best`, `page`, `com`)
Blockers / decisions: none. The owner's real catalog upgrades (with a backup) at her first command on code that carries this Feature, together with the pending folder-root migration (QUIRK-002)
Continuity IDs updated: FU-013 (new), QUIRK-002 (new at planning), MT-003 (new)
Next: FEATURE-005 (lane A)

## 2026-12-22 13:46

Command: /feature-orchestrator
Session type: feature delivery
Feature / tasks: FEATURE-005 (TASK-013, TASK-014, TASK-029)
Summary: After FEATURE-004 closed (c32e8a1), lane A moved on: GitNexus re-indexed at c32e8a1 (a plain `analyze` wrote GitNexus boilerplate into AGENTS.md, CLAUDE.md and .claude/skills; reverted, QUIRK-001 now says use --index-only); worktree D:/pre-kompl-wt/FEATURE-005 on feature-FEATURE-005-subject-proposals from the weekly tip; npm ci; record created; research local-only; planner launched.
Changed files: .project/tasks.yml (FEATURE-005 In Progress), .project/state.json, .project/handoff.md, .project/session-log.md, .project/features/FEATURE-005.md (new)
Verification: none (start of Feature)
Evidence limitations: none
Blockers / decisions: none
Continuity IDs updated: QUIRK-001 (refresh guardrail)
Next: FEATURE-005 planner, builder and close, then FEATURE-007

## 2026-12-22 14:07

Command: /feature-orchestrator, then /feature-close (feature_close)
Session type: feature_close
Feature / tasks: FEATURE-005 (TASK-013, TASK-014, TASK-029)
Summary: Planner run 01 Ready for builder (local-only); builder run 02 Complete. New `pre-kompl subjects sample` draws and stores a 50-save build sample of saves without GitHub topics, stratified by source and top folder (`--size`, `--redraw` only before any list, `--json`); `subjects summaries` takes one line per sampled save; `subjects propose` refuses a list until the summaries are in and checks the list rules (both notes, no name or variant twice, a topic group in at most one subject, variants are stored topic words), naming each broken rule, stores a passing list as proposed with permanent identifiers and origin `proposal`, warns outside 20 to 60, and replaces an earlier proposed list keeping identifiers by normalised name; `subjects list` shows it in plain text and JSON. Smoke S1 to S5 passed on one catalog copy. Closed into week-01-subject-mvp as one squash commit; independent review and GitNexus impact deferred to week close (D-011).
Changed files: src/subject-sample.ts (new), src/subject-list.ts (new), src/cli.ts, src/subject-gather.ts (two exports), README.md, AGENTS.md, docs/decisions/subject-design.md; project records
Verification: `npm run typecheck` exit 0 (builder, and at close on the weekly branch with the squash staged); squash content check passed; staged-diff secret scan clean
Evidence limitations: the `list_is_set` gate is not reachable before FEATURE-007; the stratified draw leaves out one-save strata on the owner's catalog (accepted by the precision policy); product lines 806 against ~520-600
Blockers / decisions: none
Continuity IDs updated: FU-014 (new at planning), FU-015 (new)
Next: FEATURE-007 (lane A)

## 2026-12-22 14:12

Command: /feature-orchestrator
Session type: feature delivery
Feature / tasks: FEATURE-007 (TASK-018, TASK-019, TASK-031)
Summary: After FEATURE-005 closed (ea8e18f), lane A moved on: GitNexus re-indexed at ea8e18f with `--index-only` (no boilerplate written); worktree D:/pre-kompl-wt/FEATURE-007 on feature-FEATURE-007-trial from the weekly tip; npm ci; record created; research local-only; planner launched with FU-012 and FU-014 to settle.
Changed files: .project/tasks.yml (FEATURE-007 In Progress), .project/state.json, .project/handoff.md, .project/session-log.md, .project/features/FEATURE-007.md (new)
Verification: none (start of Feature)
Evidence limitations: none
Blockers / decisions: none
Continuity IDs updated: none
Next: FEATURE-007 planner, builder and close, then FEATURE-008

## 2026-12-22 14:47

Command: /feature-orchestrator, then /feature-close (feature_close)
Session type: feature_close
Feature / tasks: FEATURE-007 (TASK-018, TASK-019, TASK-031)
Summary: Planner run 01 Ready for builder (local-only; FU-012 and FU-014 decided); builder run 02 Complete. New `subjects trial` draws a 30-save trial sample outside the build sample and topic mappings, stratified, with two recorded list orders (run 2 the reverse of run 1); `subjects trial-tags` takes each run's tags, refuses unknown subjects and malformed answers by rule id, accepts a subject only with a whole-word quote in the save's own title, description, address or video tags (a folder-only or missing quote becomes no-fit with the wish kept), and stores dead-page and thin-text saves as unsure; after both runs it reports agreement, no-fit and largest share, sets the list at once or allows exactly one fix round through `propose` (left-out subjects retired); `subjects single-run` records "single run"; `subjects set` sets the list. Smoke S0 to S6 passed on three catalog copies (agreement 22 of 30 allowed one fix round and refused a second; identical runs set the list at once; single run recorded and set; no instance or item changed). Closed into week-01-subject-mvp as one squash commit; independent review and GitNexus impact deferred to week close (D-011).
Changed files: src/subject-trial.ts (new), src/subject-checks.ts (new), src/subject-list.ts, src/subject-sample.ts, src/cli.ts, README.md, AGENTS.md, docs/decisions/subject-design.md; project records
Verification: `npm run typecheck` exit 0 (builder, and at close on the weekly branch with the squash staged); squash content check passed; staged-diff secret scan clean
Evidence limitations: the reuse fallback, parked or taken-over reasons and one-subject orders were not exercised; the thin-rule default of 15 rests on one small synthetic catalog and one real distribution; product lines 1157 against ~800
Blockers / decisions: none
Continuity IDs updated: FU-012 and FU-014 (closed), FU-015 (extended), FU-016, FU-017, FU-018 (new at planning)
Next: FEATURE-008 (lane A)

## 2026-12-22 14:52

Command: /feature-orchestrator
Session type: feature delivery
Feature / tasks: FEATURE-008 (TASK-020, TASK-021)
Summary: After FEATURE-007 closed (b575f44), lane A moved on: GitNexus re-indexed at b575f44 with `--index-only`; worktree D:/pre-kompl-wt/FEATURE-008 on feature-FEATURE-008-tag-all from the weekly tip; npm ci; record created; research local-only; planner launched with FU-018 to settle.
Changed files: .project/tasks.yml (FEATURE-008 In Progress), .project/state.json, .project/handoff.md, .project/session-log.md, .project/features/FEATURE-008.md (new)
Verification: none (start of Feature)
Evidence limitations: none
Blockers / decisions: none
Continuity IDs updated: none
Next: FEATURE-008 planner, builder and close, then FEATURE-015

## 2026-12-22 15:14

Command: /feature-orchestrator, then /feature-close (feature_close)
Session type: feature_close
Feature / tasks: FEATURE-008 (TASK-020, TASK-021)
Summary: Planner run 01 Ready for builder (local-only; FU-018 decided); builder run 02 Complete. New `subjects queue` lists the saves still to tag; `subjects tag` takes a batch only after a recorded trial and a set list, runs every tag through FEATURE-007's quote check and thin-evidence rule, stores saves the trial runs disagreed on as unsure (`trial_disagreed`), and stores the batch whole or not at all with a `tag_batch` log row; `subjects undo-batch` removes exactly one batch's tags and logs the undo; `subjects review` shows tags by batch or by subject with unsure apart and writes nothing; `status` gains a `Subject tags` section with the four counts (with a subject through topic words or tags, unsure, no subject fits, not yet tagged). Smoke S0 to S5 passed on catalog copies (counts add up to 394 at every point; undo leaves the other batch byte-identical; no instance or item changed). Closed into week-01-subject-mvp as one squash commit; independent review and GitNexus impact deferred to week close (D-011). The MVP's product chain (FEATURE-004 to 008) is complete; the harness (FEATURE-015), the skill (FEATURE-014) and the MVP test (FEATURE-016) remain.
Changed files: src/subject-tagging.ts (new), src/cli.ts, src/commands.ts, README.md, docs/decisions/subject-design.md; project records
Verification: `npm run typecheck` exit 0 (builder, and at close on the weekly branch with the squash staged); squash content check passed; staged-diff secret scan clean
Evidence limitations: the status "not available" branch for a v0 catalog was not exercised; product lines 758 against ~470-620
Blockers / decisions: none
Continuity IDs updated: FU-018 (closed), FU-017 and FU-015 (extended), FU-019 (new at planning)
Next: FEATURE-015 (lane A)

## 2026-12-22 15:20

Command: /feature-orchestrator
Session type: feature delivery
Feature / tasks: FEATURE-015 (TASK-046, TASK-047, TASK-048)
Summary: After FEATURE-008 closed (aa5ee04), lane A moved on: GitNexus re-indexed at aa5ee04 with `--index-only`; worktree D:/pre-kompl-wt/FEATURE-015 on feature-FEATURE-015-harness from the weekly tip; npm ci; record created; research local-only; planner launched.
Changed files: .project/tasks.yml (FEATURE-015 In Progress), .project/state.json, .project/handoff.md, .project/session-log.md, .project/features/FEATURE-015.md (new)
Verification: none (start of Feature)
Evidence limitations: none
Blockers / decisions: none
Continuity IDs updated: none
Next: FEATURE-015 planner, builder and close, then FEATURE-014

## 2026-12-22 15:46

Command: /feature-orchestrator, then /feature-close (feature_close)
Session type: feature_close
Feature / tasks: FEATURE-015 (TASK-046, TASK-047, TASK-048)
Summary: Planner run 01 Ready for builder (local-only); builder run 02 Complete. New harness/ (not published; `npx tsx harness/known-answer.ts`): `load` validates a known-answer catalog and its separate key and writes every save through the product's row code into a new scratch catalog under test-fixtures/ with no network call (link states onto `dead_link`, `parked`, `taken_over`); `score` scores a finished subject run in both mapping directions (right, wrong, unsure, fit-nothing caught, unsure-to-other wrong ratio, tokens per 100 saves) and marks pass or fail against the D-010 pass line; `silver` builds a hidden-topic catalog and key from a catalog copy's GitHub saves, report-only. Smoke S1 to S7 passed: 12-save file loads to 12 searchable rows, the FU-003 pair loads unchanged, scorer figures equal the hand-worked figures (fail at 75% right; pass after a re-tag at 91.7%; one-subject and one-per-save lists both fail), the silver catalog holds 48 saves with no topics, nothing personal is tracked, npm pack ships no harness/. Closed into week-01-subject-mvp as one squash commit; independent review and GitNexus impact deferred to week close (D-011).
Changed files: harness/test-catalog.ts, harness/score.ts, harness/known-answer.ts, harness/README.md (all new), tsconfig.json, AGENTS.md; project records
Verification: `npm run typecheck` exit 0 (builder, and at close on the weekly branch with the squash staged, covering harness/); squash content check passed; staged-diff secret scan clean; personal-data scan of harness/ and the record clean
Evidence limitations: the loader's twitter and shortener paths were read, not run; the scoring definitions and the silver key rule are judgement calls for the week-close reviewer; harness code 881 lines against ~550
Blockers / decisions: none
Continuity IDs updated: FU-016 (narrowed), FU-015 (harness note)
Next: FEATURE-014 (lane A)

## 2026-12-22 15:52

Command: /feature-orchestrator
Session type: feature delivery
Feature / tasks: FEATURE-014 (TASK-037, TASK-038)
Summary: After FEATURE-015 closed (7f79f96), lane A moved on: GitNexus re-indexed at 7f79f96 with `--index-only`; worktree D:/pre-kompl-wt/FEATURE-014 on feature-FEATURE-014-skill-run from the weekly tip; npm ci; record created; research local-only; planner launched with FU-015 and the corrections gap (FEATURE-006 not in this week's queue) to settle.
Changed files: .project/tasks.yml (FEATURE-014 In Progress), .project/state.json, .project/handoff.md, .project/session-log.md, .project/features/FEATURE-014.md (new)
Verification: none (start of Feature)
Evidence limitations: none
Blockers / decisions: none
Continuity IDs updated: none
Next: FEATURE-014 planner, builder and close, then FEATURE-016

## 2026-12-22 16:23

Command: /feature-orchestrator, then /feature-close (feature_close)
Session type: feature_close
Feature / tasks: FEATURE-014 (TASK-037, TASK-038)
Summary: Planner run 01 Ready for builder (local-only); builder run 02 Complete. The skill gains "The subject run" (where am I, 9 steps, how to tag a save, what a user's change does at each stage, what the agent never does) and a new subject-run.md beside it (every subjects command's usage, JSON fields, input shapes with invented examples, rule ids, the Trial run brief). S1 ran every example as written on catalog copies; S2 ran a headless `claude -p` session in a scratch folder with only the skill on the FU-003 catalog (probe first: no user skills, plugins or MCP, the answer-key decoy read denied): session 1 strayed 4 times (temp-folder files, piped and compound commands), the skill was fixed, session 2 completed with no unnamed step (7 subjects, 10/10 agreement with a fresh subagent sending run 2, no fix round, 2 batches, nothing left untagged); S3 found the fresh-run, single-run and never-reverse lines; S4 matched the skill against the owner's folder and topic words (17 example values replaced; only ordinary words left); S5 install-skill and npm pack ship subject-run.md. Closed into week-01-subject-mvp as one squash commit; independent review and GitNexus impact deferred to week close (D-011).
Changed files: skills/pre-kompl-search/SKILL.md, skills/pre-kompl-search/subject-run.md (new), docs/decisions/subject-design.md; project records
Verification: `npm run typecheck` exit 0 (builder, and at close on the weekly branch with the squash staged); squash content check passed; staged-diff secret scan clean; coordinator word-list match of the committed files clean
Evidence limitations: one model (the owner's default) on one 60-save catalog; other models and larger catalogs are FEATURE-016's; the optional score on S2 was 78.3% right (below the pass line, FEATURE-016's measure)
Blockers / decisions: none
Continuity IDs updated: FU-015 (closed), FU-020 (new, planner), QUIRK-003 (new, builder), MT-004 (new)
Next: FEATURE-016 (lane A)

## 2026-12-22 16:30

Command: /feature-orchestrator
Session type: feature delivery
Feature / tasks: FEATURE-016 (TASK-049, TASK-050, TASK-051)
Summary: After FEATURE-014 closed (2725619), lane A moved on: GitNexus re-indexed with `--index-only`; worktree D:/pre-kompl-wt/FEATURE-016 on feature-FEATURE-016-mvp-test from the weekly tip; npm ci; record created; research local-only; planner launched to settle the Cursor prompts (catalog writing and the third agent), the Claude Code runs and the token caps.
Changed files: .project/tasks.yml (FEATURE-016 In Progress), .project/state.json, .project/handoff.md, .project/session-log.md, .project/features/FEATURE-016.md (new)
Verification: none (start of Feature)
Evidence limitations: none
Blockers / decisions: none yet; owner Cursor steps expected after the plan
Continuity IDs updated: none
Next: FEATURE-016 planner

## 2026-12-22 18:40

Command: /feature-orchestrator, then /feature-close (feature_close)
Session type: feature_close
Feature / tasks: FEATURE-016 (TASK-049, TASK-050, TASK-051)
Summary: Planner run 01; builder part 1 (run 02: silver build, probes, silver Claude runs, owner step sheet); the owner chose to have Claude run the Cursor steps, so the Cursor command-line agent was installed and she logged in (D-015); builder part 2 (run 03: Cursor probe, QUIRK-004; the Cursor free quota ran out during the two writer runs; non-dev catalog from the Grok writer's script; non-dev Claude runs). After the owner's choices, the coordinator had DeepSeek-V4.1-Flash write the developer catalog in one API call with her key (D-016; a first Pro call stopped at her request), checked and loaded it, ran the dev Haiku and dev usual Claude runs and updated the MVP Record. Usual model: 88.0% right (dev) and 84.0% (non-dev), both failing `unsure_2x` (no unsure save wrong), non-dev also `right_85`; Haiku near 49% and never loaded the skill. Cursor tagging rows not run (quota), owner-accepted, FU-022. The owner decides pass or fail at week close (MT-005).
Changed files: project records only
Verification: `npm run typecheck` exit 0 on the weekly branch with the squash staged; squash content check passed; staged-diff secret scan clean
Evidence limitations: one attempt per pair; AI-written catalogs (RA-13); silver mapping builder-authored; Cursor rows not run
Blockers / decisions: D-015, D-016; AC-002 shortfall accepted by the owner
Continuity IDs updated: FU-021, FU-022, QUIRK-003, QUIRK-004, MT-005
Next: /week-close

## 2026-12-22 19:30

Command: /week-close
Session type: week close
Feature / tasks: week-01 (FEATURE-001, 028, 002, 003, 004, 005, 007, 008, 015, 014, 016)
Summary: Week check with the deferred D-011 checks: reviewer run 01 (lanes B and D) and run 02 (lane A), both pass with findings, and the week-close auditor run 03 (Ready with accepted risks; launched because of the schema change before a merge). No blocker. Findings routed to FU-009 (extended), FU-023 to FU-026; MT-006 and MT-007 added. The owner answered: merge (squash into main, local), MVP Pass (D-017, mvp_status validated), hand checks later. Records written, audit committed on the weekly branch, week squash-merged into main.
Changed files: project records (week-close.md, state, handoff, tasks.yml, tasks.md, roadmap, health, followups, decisions, manual-tests, Feature records)
Verification: npm run typecheck exit 0 on main with the squash staged; reviewer and auditor checks per week-close.md
Evidence limitations: Cursor rows not run (FU-022); hand checks carried
Blockers / decisions: D-017
Continuity IDs updated: FU-009, FU-022 to FU-026, MT-005 to MT-007, D-017
Next: /week-start (week 02)

## 2026-12-22 19:45

Command: /week-start
Session type: week start
Feature / tasks: week-02 queue FEATURE-006, 009, 010, 013 (lane A); FEATURE-012, 030 (lane B); stretch FEATURE-022
Summary: backlog_week after the MVP was validated (D-017). Sprint goal: subjects stay current and searchable (M3), with the Claude Code plugin and pi package in a side lane. The owner approved the queue ("Approve") and asked not to be stopped unless needed. Weekly branch week-02-subjects-current created from main at 115fdee.
Changed files: week-plan.md, state.json, handoff.md, session-log.md
Verification: none (week start runs no checks)
Evidence limitations: none
Blockers / decisions: none
Continuity IDs updated: none
Next: /feature-orchestrator

## 2026-12-22 19:56

Command: /feature-orchestrator (feature_close FEATURE-012)
Session type: feature delivery (lanes A and B, D-011)
Feature / tasks: FEATURE-012 (TASK-032, TASK-033) closed; FEATURE-006 building
Summary: Planner runs 01 for FEATURE-006 and FEATURE-012 (both Ready for builder), builder run 02 for FEATURE-012 Complete (S1 to S4 and the regression passed), FEATURE-012 squash-merged into week-02-subjects-current. Builder run 02 for FEATURE-006 still running.
Changed files: src/subject-digest.ts (new), src/cli.ts, src/subject-list.ts, skills, README, subject-design.md, project records
Verification: npm run typecheck exit 0 with the squash staged
Evidence limitations: reviewer and detect_changes at week close (D-011); MT-008 manual
Blockers / decisions: none
Continuity IDs updated: FU-030, FU-031, MT-008
Next: FEATURE-030 (lane B), then FEATURE-006 close (lane A)

## 2026-12-22 20:02

Command: /feature-orchestrator (feature_close FEATURE-006)
Session type: feature delivery (lanes A and B, D-011)
Feature / tasks: FEATURE-006 (TASK-015, TASK-016, TASK-017, TASK-030) closed
Summary: Builder run 02 Complete (S0 to S7 and R1 passed, every per-kind undo diff empty). The weekly branch (FEATURE-012) was merged into the feature branch to join both src/cli.ts blocks, then FEATURE-006 squash-merged into week-02-subjects-current. FEATURE-030 research run 01 running in lane B.
Changed files: src/subject-corrections.ts (new), src/cli.ts, subject-design.md, README, AGENTS.md, project records
Verification: npm run typecheck exit 0 with the squash staged
Evidence limitations: reviewer and detect_changes at week close (D-011); state_changed refusal code-read only
Blockers / decisions: none
Continuity IDs updated: FU-017, FU-019, FU-020, FU-023, FU-027
Next: FEATURE-009 (lane A), FEATURE-030 planning (lane B)

## 2026-12-22 20:26

Command: /feature-orchestrator (feature_close FEATURE-030)
Session type: feature delivery (lanes A and B, D-011)
Feature / tasks: FEATURE-030 (TASK-044, TASK-045) closed; lane B done
Summary: Researcher run 01 (Complete), planner run 02 (Ready), builder run 03 Complete: the plugin (skills/ as the plugin root) loads with --plugin-dir and its skill ran pre-kompl search in one claude -p run (about 0.48 USD of plan usage); pi 1.11.0 in a scratch prefix listed the skill with no model or sign-in. The skill frontmatter had not parsed since week 01 (LL-001), fixed. FEATURE-009 builder run 02 still running in lane A. The owner asked for a page of what is built; it was made as a private artifact.
Changed files: skills/.claude-plugin/plugin.json (new), SKILL.md, package.json, README, docs/decisions/agent-plugin-layout.md, project records
Verification: npm run typecheck exit 0 with the squash staged
Evidence limitations: reviewer and detect_changes at week close (D-011); marketplace route untested (FU-035)
Blockers / decisions: none
Continuity IDs updated: FU-035, LL-001, FU-021, QUIRK-003, R-001
Next: FEATURE-009 close, then FEATURE-010 (lane A)

## 2026-12-22 20:42

Command: /feature-orchestrator (feature_close FEATURE-009)
Session type: feature delivery (lane A, D-011)
Feature / tasks: FEATURE-009 (TASK-022, TASK-023) closed
Summary: Planner run 01 (Ready), builder run 02 Complete (S0 to S5 passed): subject names in the search index (FTS version 3), `search --subject` with origins and unsure saves apart, subject facet counts, and a sync in every subject writer. Found a pre-existing crash (keyword with --folder, FU-036) and a slight reorder of near-tied keyword results once subject names are indexed (left for the week reviewer).
Changed files: src/db.ts, src/search.ts, src/commands.ts, src/cli.ts, four subject modules, README, AGENTS.md, subject-design.md, project records
Verification: npm run typecheck exit 0 with the squash staged
Evidence limitations: reviewer and detect_changes at week close (D-011)
Blockers / decisions: none
Continuity IDs updated: FU-031 (closed), FU-032, FU-033, FU-036
Next: FEATURE-010 (lane A)

## 2026-12-22 21:55

Command: /feature-orchestrator (feature_close FEATURE-010)
Session type: feature delivery (lane A, D-011)
Feature / tasks: FEATURE-010 (TASK-024, TASK-025, TASK-026) closed
Summary: Planner run 01 (Ready), builder run 02 Complete (S0 to S4 passed): after an import, known spellings join their subject, new words wait in `subjects new-words` and new saves in the queue, with both counts in the summary and `status`; agent tags follow merges and return to the queue on split or retire, logged and undone with the correction; `subjects list --out` exports the list. Haiku MVP rows rerun with the fixed skill (65.3% and 70.7% right, FU-021).
Changed files: src/subject-import.ts (new), subject-corrections.ts, subject-list.ts, commands.ts, orchestrator.ts, cli.ts, types.ts, subject-tagging.ts, subject-digest.ts, README, AGENTS.md, subject-design.md, project records
Verification: npm run typecheck exit 0 with the squash staged
Evidence limitations: reviewer and detect_changes at week close (D-011); FU-027 bridge case and a forced import-step failure not smoked
Blockers / decisions: none
Continuity IDs updated: FU-021, FU-027 (closed), FU-039
Next: FEATURE-013 (lane A, last), then /week-close

## 2026-12-22 23:05

Command: /feature-orchestrator (feature_close FEATURE-013)
Session type: feature delivery (lane A, D-011)
Feature / tasks: FEATURE-013 (TASK-034, TASK-035, TASK-036) closed; every committed Feature of week-02 closed
Summary: Planner run 01 (Ready), builder run 02 Complete (S0 to S4 passed): wished-for subjects become new subjects through the list rules (logged, undoable), the re-tag offer and `--retag` batches that replace live tags and restore them on undo, at most two retries of an unsure save, upkeep runs that retire a subject empty at two runs in a row, and one new proposal on a set list through its own trial and fix round. MVP rows rerun 4x per model (FU-021, FU-040).
Changed files: src/subject-upkeep.ts (new), src/subject-reproposal.ts (new), subject-tagging.ts, subject-corrections.ts, subject-list.ts, subject-trial.ts, subject-digest.ts, cli.ts, README, AGENTS.md, subject-design.md, project records
Verification: npm run typecheck exit 0 with the squash staged
Evidence limitations: reviewer and detect_changes at week close (D-011); topic-word paths, re-tag undo through `subjects undo` and kept_user_changes not smoked
Blockers / decisions: none
Continuity IDs updated: FU-019, FU-021, FU-030, FU-032, FU-038, FU-040, FU-041, FU-042, FU-043
Next: /week-close

## 2026-12-22 23:30

Command: /week-close (week-02)
Session type: week close
Feature / tasks: FEATURE-012, 006, 030, 009, 010, 013 (all Done); fix(FU-036)
Summary: Two week reviewers (parts 1 and 2: pass with findings) and the auditor (Ready with accepted risks), no blocker. FU-036 fixed before the merge. Owner approved the squash merge into main (no push), the Amendment 3 records in the week commit, and D-036 (her undo protects). Same evening: MVP reruns 4x per model (FU-021), unsure and taxonomy research, run diagnosis, README draft and review, and the method-v4 plan; PRD Amendment 3 approved (D-018 to D-035).
Changed files: src/search.ts (FU-036), project records (week-close.md, handoff, state, roadmap, health, followups, decisions, manual-tests, prd.md, six Feature records)
Verification: npm run typecheck exit 0 at b393309 and with the squash staged on main
Evidence limitations: manual checks MT-006 to MT-009 carried; plugin load in her own setup not re-run (MT-009)
Blockers / decisions: none
Continuity IDs updated: FU-019, FU-021, FU-027, FU-030, FU-031, FU-032, FU-035, FU-036, FU-038, FU-040, FU-052 (another session), FU-053 to FU-056, LL-001, D-018 to D-036, MT-003, MT-004, MT-009
Next: /breakdown for Amendment 3, then /week-start week 03

## 2026-12-22 23:59

Command: /breakdown (refine for PRD Amendment 3)
Session type: backlog refinement
Feature / tasks: new FEATURE-031 to 038 (TASK-077 to TASK-097), EPIC-008; FEATURE-011 re-scoped; docs ACs added to FEATURE-018, 019, 022, 026
Summary: Recorded method v4 from the plan's section 4 with real decision IDs (D-018 to D-036), plus FEATURE-038 for the user-undo protection (D-036, FU-053), the replaceList edges (FU-054, FU-043) and part of FU-055; FEATURE-035 takes FU-055's once-per-sync rule and FU-042 item 2. Plan copied to .project/method-v4-plan.md. Roadmap: M7 added, Now/Next updated, Q15 and Q16 added. Follow-ups FU-044 to FU-051 and LL-002 recorded. tasks.md regenerated (it was stale for six week-02 Features).
Changed files: .project/tasks.yml, tasks.md, roadmap.md, followups.md, handoff.md, state.json, session-log.md, method-v4-plan.md (new)
Verification: backlog lint PASS (38 Features, 97 Tasks, Ready 17, Backlog 4)
Evidence limitations: none; no code changed
Blockers / decisions: none; week-03 cut line at /week-start (about 43h planned against about 34h)
Continuity IDs updated: FU-043, FU-044 to FU-051, FU-053 to FU-055, LL-002
Next: /mvp-slice

## 2026-12-22 (late, after /breakdown)

Command: /mvp-slice
Session type: MVP check
Feature / tasks: MVP FEATURE-004, 005, 007, 008, 015, 014, 016 (all Done)
Summary: Validated MVP preserved without a new council: the Amendment 3 breakdown did not remove or alter any MVP Feature. R-001 (list shape) stays the top risk, now M7's work, measured by FEATURE-036. The owner set week-03 to about 43h with all eight Features kept ("ok can stay 42", then "43").
Changed files: .project/state.json, handoff.md, roadmap.md, health.md, session-log.md
Verification: MVP Feature IDs resolve in tasks.yml; tasks.yml and tasks.md unchanged by this step
Evidence limitations: none
Blockers / decisions: none
Continuity IDs updated: none
Next: /week-start week 03

## 2026-12-23 00:10

Command: /week-start (week-03)
Session type: week start
Feature / tasks: committed FEATURE-032, 033, 035 (lane A), FEATURE-031, 034, 036 (lane B), FEATURE-038, 011 (lane C)
Summary: Weekly branch week-03-method-v4 created from main at 71606e5. Sprint goal M7 (method v4). The owner set the load at about 43h with no cut and asked for parallel work: three lanes under D-011, WIP 3. Only FEATURE-036 may carry, if the Claude plan is not renewed (D-033).
Changed files: .project/week-plan.md, state.json, handoff.md, session-log.md
Verification: week-plan lint (Ready Features, dependency order, no Task commitments); no code changed
Evidence limitations: none
Blockers / decisions: none
Continuity IDs updated: none
Next: /feature-orchestrator

## 2026-12-23 00:30

Command: /feature-orchestrator (week-03, three lanes)
Session type: feature delivery (D-011 lanes A, B, C)
Feature / tasks: FEATURE-032 (lane A), FEATURE-031 (lane B), FEATURE-038 (lane C) started
Summary: GitNexus re-indexed at 71606e5 (--index-only, up to date). Worktrees D:/pre-kompl-wt/FEATURE-032, -031, -038 on their feature branches off week-03-method-v4 at 71606e5, with the uncommitted records copied in and npm ci run. Records created; the three Features and EPIC-008 In Progress. Research local-only for all three (method-v4-plan.md is the engineering source). Three planner runs launched in parallel at effort high.
Changed files: .project/tasks.yml, tasks.md, state.json, session-log.md; worktree records .project/features/FEATURE-031.md, 032.md, 038.md
Verification: backlog lint PASS after the status change
Evidence limitations: none yet
Blockers / decisions: none
Continuity IDs updated: none
Next: builders after the plans

## 2026-12-23 00:20

Command: /feature-close (feature_close FEATURE-038)
Session type: feature_close (lane C, D-011)
Feature / tasks: FEATURE-038 (TASK-096, TASK-097) closed
Summary: Planner run 01 Ready, builder run 02 Complete: a user's undo of an agent or run change now protects what it restored (D-036), an agent merge or retire of a user-renamed subject is refused, upkeep calls the protection before each retirement, and replacing the list after a re-proposal keeps user changes and their topic groups, with a named refusal `replacement_breaks_rules` instead of a raw error. AC-001 to AC-004 passed by smoke on copies with topic groups. First squash of the week: it also carries the /breakdown, /mvp-slice and /week-start records and .project/method-v4-plan.md.
Changed files: src/subject-corrections.ts, subject-reproposal.ts, subject-trial.ts, subject-upkeep.ts, docs/decisions/subject-design.md, project records
Verification: npm run typecheck exit 0 on the feature branch; squash content check passed
Evidence limitations: reviewer and detect_changes at week close (D-011); trial-tags refusal path and the rare move case not smoked
Blockers / decisions: none
Continuity IDs updated: FU-053, FU-054 (closed), FU-055, FU-043 (updated), FU-058 (new)
Next: lanes A and B keep building; lane C waits for FEATURE-032 and 033 before FEATURE-011

## 2026-12-23 00:27

Command: /feature-close (feature_close FEATURE-031)
Session type: feature_close (lane B, D-011)
Feature / tasks: FEATURE-031 (TASK-077 to TASK-080) closed
Summary: Planner run 01 Ready, builder run 02 Complete: the harness gives a fair score beside the unchanged strict one, shape classes, B-cubed F and split VI, a pass line without unsure_2x, answer key v2, a stability report across runs, wall time, phases, tokens and cost from transcripts, and harness/run-agent.sh (one folder per run, keys empty; dry runs only). All 12 rerun2 strict figures unchanged; fair, stability and time figures equal the plan's pinned values. Weekly tip merged into the feature branch first (plan file kept).
Changed files: harness/score.ts, known-answer.ts, test-catalog.ts, run-agent.sh (new), harness/README.md, project records; v2 keys in git-ignored test-fixtures
Verification: npm run typecheck exit 0 after the weekly merge; squash content check passed
Evidence limitations: no live launcher run (paid, FEATURE-036); harness lines 520 against the plan's 360 (reviewer); reviewer and detect_changes at week close
Blockers / decisions: none
Continuity IDs updated: FU-026, FU-048 (closed), FU-049 (updated)
Next: lane A merges the weekly tip into FEATURE-032 and runs a builder-repair; lane B waits for FEATURE-032 before FEATURE-034

## 2026-12-23 00:38

Command: /feature-close (feature_close FEATURE-032)
Session type: feature_close (lane A, D-011)
Feature / tasks: FEATURE-032 (TASK-081 to TASK-084) closed
Summary: Planner run 01 Ready, builder run 02 Complete (S1 to S6), weekly tip merged into the feature branch, repair run 03 Complete (the no-trial set wrapped in FEATURE-038's named refusal; S2, S3, S4c and a forced refusal re-proved; two wording fixes). Code computes the floor, keep floor, band and split-review size; `subjects consolidate` retires subjects below the floor and opens one split review; the digest waits for the round; the list can be set without the trial. MT-010 added (wording).
Changed files: src/subject-size.ts, src/subject-shape.ts (new), subject-digest, trial, list, cli, corrections, upkeep, tagging; project records
Verification: npm run typecheck exit 0 after the repair; squash content check passed
Evidence limitations: setListTrial fix not smokeable; reviewer and detect_changes at week close; 614 product lines against the plan's 450
Blockers / decisions: none
Continuity IDs updated: FU-040 (updated), FU-059 (new), MT-010
Next: lanes A FEATURE-033, B FEATURE-034, C FEATURE-035 (moved from lane A so three lanes run); FEATURE-011 after FEATURE-033

## 2026-12-23 00:56

Command: /feature-close (feature_close FEATURE-034)
Session type: feature_close (lane B, D-011)
Feature / tasks: FEATURE-034 (TASK-088, TASK-089) closed
Summary: Planner run 01 Ready, builder run 02 Complete (S1, S1b, S2, S3, S4). `subjects titles` prints one line per save (394 lines, about 8.6k tokens on a copy of the owner's catalog) and records that it was read; the digest says whether it was; `propose` warns `mutual_not_for` on both store paths.
Changed files: src/subject-sample.ts, subject-list.ts, subject-digest.ts, cli.ts; project records
Verification: npx tsc --noEmit exit 0; squash content check passed
Evidence limitations: re-proposal path warning read, not run; reviewer and detect_changes at week close
Blockers / decisions: none
Continuity IDs updated: none new
Next: lanes A FEATURE-033 and C FEATURE-035 building; lane B waits for FEATURE-036 (after 033, 011)

## 2026-12-23 01:09

Command: /feature-close (feature_close FEATURE-033)
Session type: feature_close (lane A, D-011)
Feature / tasks: FEATURE-033 (TASK-085 to TASK-087) closed
Summary: Planner run 01 Ready, builder run 02 Complete (S1 to S6), repair run 03 Complete (the name rule refused real names such as "General relativity"; now only names made of catch-all or weak words, or ending in a catch-all word, are refused). Catch-all names refused for agent and run requests; a missing or weak quote is refused once, then stored unsure `quote_failed`; placeholder wishes refused once, then dropped; dead pages no longer make a tag unsure. Weekly tip merged into the feature branch; S1c re-run on the merged code.
Changed files: src/subject-tagging.ts, subject-checks.ts, subject-list.ts, subject-corrections.ts, subject-trial.ts; docs/decisions/subject-design.md; harness/test-catalog.ts (comment); project records
Verification: npx tsc --noEmit exit 0 after the merge; squash content check passed
Evidence limitations: trial's dead-page change type-checked only; reviewer and detect_changes at week close
Blockers / decisions: none
Continuity IDs updated: FU-060 (recorded at planning), FU-061 new
Next: lane A FEATURE-011 (moved from lane C3: its dependencies are Done); lane C FEATURE-035 building; FEATURE-036 last

## 2026-12-23 01:13

Command: /feature-orchestrator (paused)
Session type: checkpoint (owner: "stop after builder 035 done")
Feature / tasks: FEATURE-035 (TASK-090 to TASK-092) built, not closed
Summary: Builder run 02 Complete in one run: upkeep uses the keep floor and the split review, a run counts once per sync, the re-proposal flag follows the band (two judged syncs) and doubling, --max-share and --max-near-empty removed, sample --redraw under a raised flag or open re-proposal keeps old samples, the re-tag offer names re-proposal and split subjects, skill upkeep section written. Checkpoint commit 61215b1 on the feature branch.
Verification: npx tsc --noEmit exit 0 (pre-merge); S1 to S7 passed on copies
Evidence limitations: real-ingest growth not run (pure call); old-shape meta read in code only; merged-tip check due at close; 298 product lines against 180 to 240
Blockers / decisions: none; paused by the owner
Continuity IDs updated: FU-062 new
Next: close FEATURE-035, then FEATURE-011, then FEATURE-036 (paid runs after the renewal)

## 2026-12-23 11:22

Command: /feature-close (feature_close FEATURE-035), after the owner's "ok go on"
Session type: feature_close (lane C, D-011)
Feature / tasks: FEATURE-035 (TASK-090 to TASK-092) closed
Summary: Weekly tip 394c753 merged into the feature branch keeping its plan; type-check exit 0; S1 re-run on the merged code (same-sync call, run 2 retires both small subjects, user undo) and the S5 end-state offer re-read; removed flags still unknown. AC-001 to AC-004 passed; AC-005 manual (MT-011).
Changed files: src/subject-digest.ts, subject-upkeep.ts, subject-tagging.ts, subject-sample.ts, subject-import.ts, subject-trial.ts, cli.ts; skills/pre-kompl-search/SKILL.md (upkeep section); docs/decisions/subject-design.md; project records
Verification: npx tsc --noEmit exit 0 after the merge; squash content check passed
Evidence limitations: real-ingest growth not run; old-shape meta read in code only; reviewer and detect_changes at week close; 298 product lines against 240
Blockers / decisions: none
Continuity IDs updated: FU-055 narrowed, FU-042 item 2 done, FU-062, MT-011
Next: FEATURE-011 (lane A), then FEATURE-036 (paid runs after the renewal)

## 2026-12-23 12:14

Command: /feature-close (feature_close FEATURE-011)
Session type: feature_close (lane A, D-011)
Feature / tasks: FEATURE-011 (TASK-027, TASK-028) closed
Summary: Planner run 01 Ready; builder run 02 Partial by time (TASK-027 Complete: skill rewritten for v4 with "Rules with numbers", corrections, subject search, after an import, upkeep; every example run, all rule ids matched); builder run 03 Complete (TASK-028: README rewritten from the reviewed draft with E1 to E19, docs/subjects.md new, AGENTS.md complete; every command run or marked not run). No public figures: the README's results section is a placeholder for FEATURE-036 and the owner. Documents only.
Changed files: skills/pre-kompl-search/SKILL.md, subject-run.md; README.md; docs/subjects.md (new); AGENTS.md; harness/README.md; docs/decisions/kind-rule-order.md; project records
Verification: npx tsc --noEmit exit 0; code diff empty; squash content check passed
Evidence limitations: global install steps not run; AC-002 and AC-004 wait for the owner (MT-012, MT-013); reviewer at week close
Blockers / decisions: none
Continuity IDs updated: FU-020, FU-023, FU-033, FU-037, FU-041, FU-060 closed; FU-021 updated; FU-063 new; MT-012, MT-013
Next: FEATURE-036 (paid runs wait for the Claude plan renewal, D-033), then /week-close

## 2026-12-23 12:48

Command: /feature-orchestrator (FEATURE-036 plan and Run A)
Session type: feature delivery, paused at an exception gate (paid runs, D-033)
Feature / tasks: FEATURE-036 TASK-093 part 1 done; TASK-093 part 2, TASK-094, TASK-095 waiting
Summary: Planner run 01 Ready (four builder runs; B to D gated). Builder run 02 (Run A, 0 tokens): the 12 rerun2 runs re-scored with the fair scorer equal FEATURE-031's figures run by run; stability equal; before row per group against the 1.3 targets recorded; 4 launcher dry runs with no model call. Checkpoint commit on the feature branch.
Verification: npx tsc --noEmit exit 0; seeds byte-equal after scoring
Blockers / decisions: the owner confirms the Claude plan renewal before stage 1 and stage 2 (D-033)
Next: on the owner's yes, Runs B to D; then /week-close

## 2026-12-23 16:28

Command: /feature-orchestrator (FEATURE-036 Run B)
Session type: feature delivery (paid, D-037)
Feature / tasks: FEATURE-036 TASK-093 Complete (before row and stage 1)
Summary: 12 stage-1 consolidation replays in two waves of 6, all clean (no timeout, no rate-limit error, no failed run); $7.74 of $192. Fair and strict right met in all 4 groups; 0 below the floor, 0 catch-all names, 0 placeholder wishes; count in band in 11 of 12; ARI missed in dev-opus (0.79); unsure and dead-page unsure missed in 3 groups, all in runs that did not re-tag (stage 2 is the real test). Checkpoint 4514910.
Blockers / decisions: the transcripts show the seven-day usage window at 97-98% until 2026-12-24 06:00 local; stage 2 is about 3 times stage 1. Owner decides when Run C starts.
Next: Run C (stage 2), Run D, /week-close

## 2026-12-23 17:20

Command: /feature-orchestrator (FEATURE-036 Run C)
Session type: feature delivery (paid, D-037)
Feature / tasks: FEATURE-036 TASK-094 Complete (stage 2)
Summary: 12 full runs in two waves of 6, all clean (usage window 0.99 allowed_warning, nothing rejected, no overage); stage 2 $22.39, total $30.13 of $192. Met in every group: fair right, strict right, unsure 0, dead-page unsure 0, fit-nothing caught, 0 below the floor / catch-all / placeholder, count in band 12 of 12, ARI 0.89 to 0.95, wall per 100 saves. Missed: fair wrong in nondev-sonnet (one run at 12); tokens per 100 saves for both Sonnet groups. Trial used in 0 of 12. Checkpoint cb3988d.
Continuity IDs updated: FU-064 new (a quote of the whole address passes the weak-quote check)
Next: Run D (results, no model call), then the owner reads the medoid lists and OKs the README figures; /week-close

## 2026-12-24 12:48

Command: /feature-orchestrator (FEATURE-036 Run D, resumed)
Session type: feature delivery (0 tokens of paid runs)
Summary: Run D stopped on 2026-12-23 when the account's weekly usage limit was hit (HTTP 429, before any write). Resumed after the 06:00 reset on the owner's "go on where its left".
Next: Run D results, then the owner's medoid reading (AC-003) and README OK (AC-004); /week-close

## 2026-12-24 13:14

Command: /feature-close (feature_close FEATURE-036)
Session type: feature_close (lane B, D-011)
Feature / tasks: FEATURE-036 (TASK-093 to TASK-095) closed; every committed week-03 Feature is Done
Summary: Runs A to D: before row equal to FEATURE-031; stage 1 and stage 2 (24 paid runs, all clean, $30.13 of $192); stage 2 met every 1.3 target in every group except fair wrong in nondev-sonnet (one run) and tokens per 100 saves for both Sonnet groups. Owner read the medoid lists (no problem; Sonnet's names broader, closer to how people name things) and decided the README holds no measured results (D-038): the seam is replaced by a no-figure section and the runs become a separate article (FU-066).
Changed files: README.md (results seam); project records
Verification: npx tsc --noEmit exit 0; squash content check passed
Evidence limitations: 3 runs per group; reviewer and detect_changes at week close
Blockers / decisions: D-038
Continuity IDs updated: FU-044, 045, 050, 051, 059, 061, 062, 063 evidence; FU-064, FU-065, FU-066 new; D-037, D-038
Next: /week-close for week-03

## 2026-12-24 17:28

Command: /feature-close (feature_close FEATURE-039)
Session type: feature_close (added at the week-03 close, D-039)
Feature / tasks: FEATURE-039 (TASK-098 to TASK-102) closed
Summary: the week-03 review notes are fixed (replaceList kept group, trial leaves out every build sample, thin-save wish, strike age, titles header, replay phase times); short wishes stay on their save as a tag word (D-039); the docs match the code; the scorer reads cumulative modelUsage (QUIRK-005); `tag --json` lists only flagged saves; the skill asks for write-and-send in one turn and a subject for a topic with floor-many titles inside the band. Re-measure (D-040, 6 Sonnet runs pinned to claude-sonnet-5, $8.70; D-033 total $38.83 of $192): fair wrong met in all 6, nondev tokens met, dev tokens missed (2,152,051 per 100 saves; AC-005 failed in part, reported, FU-065).
Changed files: src/subject-checks.ts, subject-reproposal.ts, subject-sample.ts, subject-tagging.ts, subject-trial.ts, subject-upkeep.ts; harness/score.ts, run-agent.sh; skills SKILL.md, subject-run.md; docs/subjects.md, docs/decisions/subject-design.md; project records
Verification: npx tsc --noEmit exit 0; squash content check passed; reviewer run 04 pass with findings
Evidence limitations: Opus not re-measured; 3 runs per Sonnet group
Blockers / decisions: D-039, D-040; AC-005 dev-sonnet miss needs the owner's acceptance at the week close
Continuity IDs updated: FU-065 evidence, FU-067 new, LL-003, QUIRK-005
Next: /week-close for week-03 (resume)

## 2026-12-24 18:29

Command: /week-close (week-03)
Session type: week_close
Feature / tasks: FEATURE-038, 031, 032, 034, 033, 035, 011, 036 and FEATURE-039 (added at this close, D-039), all Done
Summary: three week reviewers (pass with findings) and the auditor (Ready with accepted risks); the owner asked for the review notes and the two measured misses to be fixed first, which became FEATURE-039 (closed 3a2d1e3, 6 Sonnet re-runs pinned to claude-sonnet-5, $8.70, D-040); she accepted the developer-catalog token miss and approved the merge (D-041). Squash-merged into main locally; not pushed
Changed files: week-03 code, skill, docs and harness (see week-close.md); project records
Verification: npx tsc --noEmit exit 0 at 3a2d1e3; squash matches the weekly branch; auditor detect_changes main..afaaca8
Evidence limitations: Opus not re-measured after FEATURE-039's skill lines; manual checks carried
Blockers / decisions: D-039, D-040, D-041
Continuity IDs updated: FU-044, FU-045 closed; FU-065 evidence; FU-067 new; LL-003; QUIRK-005; MT-011 amended; MT-014, MT-015 new
Next: /week-start
