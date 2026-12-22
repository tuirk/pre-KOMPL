# Week Plan

## Week

ID: week-01
Branch: week-01-subject-mvp (kept; re-approved 2026-12-21 21:49 after PRD Amendment 2, with no Feature commits on it yet)
Base: `main` at 1ac4a18 (the project-init commit; resolved default branch from `origin/HEAD` = `origin/main`, local `main` one commit ahead and not pushed)
Carried from week / branch (if any): none
Dates: 2026-12-21 to 2026-12-27
Status: active
Scope mode: mvp_week
MVP status: selected (re-selected 2026-12-21 21:40, D-012)
MVP Feature IDs: FEATURE-004, FEATURE-005, FEATURE-007, FEATURE-008, FEATURE-015, FEATURE-014, FEATURE-016

## micro.P3 Weekly Initiation

### C1: Common understanding

Product direction: subjects built, checked and applied by the user's agent with no user step, proven on known-answer catalogs before release (PRD Amendment 2); formats and install for any agent in side lanes.
Current milestone: M2, subjects set by the agent and proven (holds the MVP); M1 (format-only kinds) and M6 (install) advance in side lanes.
Prior continuity to carry (FU / LL / DEV / QUIRK IDs): FU-001, FU-003, QUIRK-001

### C2: Feasibility

Capacity: about 66 hours of AI-assisted build across three lanes (D-011). Lane A, the MVP, is about 44 hours in a row, so it will probably run into week 2 on this branch. Lanes B (about 16 hours) and D (about 6 hours) fit the week.
Risks/blockers: R-001; Gemini CLI's free tier unchecked before install; parallel merges in `src/cli.ts` and `src/types.ts`; Docker for the Linux install check (it has failed after sleep before).
Integration/E2E proof target: the MVP record of FEATURE-016, with the scorer's figures for the usual model, Haiku and Cursor with a non-Claude model (D-014) on two synthetic catalogs, and the silver check on the owner's topic-tagged repos.

### C3: Go / no-go

Decision: go
Reason: all committed Features are Ready and in dependency order; the owner approved the queue, the three lanes and the Gemini CLI install on 2026-12-21 ("go").

### C4: Focused communication

Who needs to know: the owner only.
What changes: the week-01 queue of 2026-12-21 (FEATURE-004 to FEATURE-007, the user's sitting and sample check) is replaced by the Amendment 2 MVP chain plus two side lanes.

## Selected Feature Scope

Sprint goal: take the MVP test as far as it goes (the subject run proven on known-answer catalogs), with formats and install moving in parallel lanes.

Committed Feature IDs:

| Order | Feature ID | Outcome | Why now / dependency | Estimate |
| --- | --- | --- | --- | --- |
| A1 | FEATURE-004 | Subject structure and evidence gathered by code | MVP; no dependency; starts after the FU-003 dry run | ~6h |
| A2 | FEATURE-005 | The agent proposes the list, and code checks its rules | MVP; after FEATURE-004 | ~6h |
| A3 | FEATURE-007 | Two-run trial with code-checked tags | MVP; after FEATURE-005 | ~8h |
| A4 | FEATURE-008 | Tag everything in batches, with unsure kept apart and batch undo | MVP; after FEATURE-007 | ~6h |
| A5 | FEATURE-015 | Known-answer test harness (Enabler) | MVP; after FEATURE-008 | ~6h |
| A6 | FEATURE-014 | The skill teaches the subject run | MVP; after FEATURE-008 and FEATURE-015 | ~4h |
| A7 | FEATURE-016 | The MVP test on synthetic catalogs | MVP evidence; after FEATURE-014 and FEATURE-015 | ~8h |
| B1 | FEATURE-001 | Format-only kind list of 21 values across all sources | Side lane, starts now; no dependency | ~4h |
| B2 | FEATURE-002 | Kind rules in a fixed order for web saves | After FEATURE-001 | ~8h |
| B3 | FEATURE-003 | Keep page labels and read them in their place in the order | After FEATURE-002 | ~4h |
| D1 | FEATURE-028 | Install from npm and one skill folder for any agent | Side lane, starts now; no dependency | ~6h |

Stretch Feature IDs: FEATURE-030 (Claude Code plugin and pi package, after FEATURE-028), FEATURE-022 (sync from Chrome, Brave, Edge and a drop folder). Only on the owner's say-so.

Cut line / explicitly out of scope: lane A is never cut. If capacity runs short, lane D pauses first, then lane B; unfinished lane A Features carry forward to week 2 on this branch. Out of scope this week: every other Feature, any npm publish, any push.

Backlog approval snapshot:

- tasks.yml revision / commit: uncommitted, /breakdown 2026-12-21 21:30 plus the week-start alignment of FEATURE-016 to Ready (Gemini CLI and Haiku named, Q13 / D-012); lint PASS (30 Features, 27 Ready)
- Feature outcome, AC/proof, and nested Task boundary reviewed: yes (the Week Start Summary listed each Feature's checks, proofs and Tasks; full text in tasks.md)
- Approved by / at: Tuana Irkey, 2026-12-21 21:49 +03:00 ("go")

## Feature Delivery Policy

- WIP limit: 3 Features, one per lane (A, B, D), by the owner's decision D-011 (the factory default is 1)
- Normal authorization: weekly queue approval
- Automatic path: delegated research when needed -> feature plan -> build/test -> feature-close; each lane in its own worktree and feature branch, merged into the weekly branch one at a time; the reviewer runs once over the week's changes at week close (D-011)
- Agent effort: one level below the plugin settings, so xhigh becomes high (D-011)
- Lane A waits for the FU-003 dry run, which waits for the owner's choice of a non-Claude catalog writer (D-013); lanes B and D start at once
- Exception gates (stop and ask the owner):
  - a change to product scope or to a Feature's acceptance criteria;
  - a check or tool that needs a paid service (D-007);
  - Gemini CLI's free tier gone or too small;
  - the dry run clearly below the pass line (for example under 70% right, or fewer than a third of the fit-nothing saves caught): pause lane A;
  - any destructive action, or anything that would write to the owner's real catalog;
  - any push or npm publish (FU-001);
  - a merge conflict whose resolution changes another lane's behaviour.

## Done Criteria

- [ ] Week-level outcome: the MVP record exists and the owner gives a pass or fail, or lane A carries forward with every closed Feature's evidence recorded; lanes B and D closed.
- [ ] Feature evidence: each closed Feature has its smoke runs written down in its delivery record, and every AC marked passed or manual_pending.

## Required Checks

- [ ] Format/lint: none configured (AGENTS.md)
- [ ] Typecheck: `npm run typecheck` by the builder while building; once more over the weekly branch at week close (D-011)
- [ ] Unit: none configured (AGENTS.md)
- [ ] Integration: none configured
- [ ] E2E/system: smoke runs per Feature test plan on fresh catalog copies or scratch catalogs; the MVP record for lane A
- [ ] Security/no-secrets: staged-diff read before every commit (no `.env`, `*.db`, `test-fixtures/`); FEATURE-015 and FEATURE-028 privacy checks
- [ ] Manual checks (the user runs them at week close): FEATURE-001 AC-006 and FEATURE-004 AC-006 (decision records), FEATURE-002 AC-006 (sort ten tool-site pages), FEATURE-014 AC-005 (read the subject-run part of the skill), FEATURE-016 AC-004 (the MVP verdict, MT-005)
- [ ] GitNexus: `detect_changes` over the week's diff and the reviewer pass at week close (D-011); index refreshed by the first implementation plan

## Risks

- R-001: the agent does not tag well enough; tested by the MVP chain, early read from FU-003.
- RISK-W1 (resolved 2026-12-22 by D-014: Cursor, free plan, non-Claude model): Gemini CLI's free access ended on 18 June 2026 (its README); the owner deferred the replacement choice (D-013), so the FU-003 dry run and lane A wait for it.
- RISK-W2: parallel lanes conflict in `src/cli.ts` and `src/types.ts`; merges one at a time, type-check after each merge.
- RISK-W3: lane A is about 44 hours in a row; it carries forward rather than being cut.
- RISK-W4: Docker may need a restart for FEATURE-028's Linux check.

## Continuity Pointers

- Open follow-ups (FU-...): FU-001 (publishing path before any push), FU-009 (npm publish-time steps), FU-010 (old kind names), FU-011 (scholarly labels), FU-013 (repeated upgrade backups), FU-016 (no parked or taken-over signal on real catalogs; test catalogs have one), FU-017 (log rows before the log reader, FEATURE-006), FU-019 (re-tag rule for batch tags, FEATURE-010 and 013), FU-020 (corrections teaching left for FEATURE-006 and 011); FU-003, FU-012, FU-014, FU-015 and FU-018 closed 2026-12-22 (dry run done)
- Lessons to apply (LL-...): none
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-001 (GitNexus keyword search off), QUIRK-002 (folder-root migration pending on the owner's catalog; runs after FEATURE-004's backup)
- Related decisions (DEC-...): D-010 (subject method and MVP test), D-011 (parallel lanes, weekly checks, effort), D-012 (MVP re-selection, dry run), D-013 (Gemini CLI not available), D-014 (Cursor with a non-Claude model writes the catalogs and is the third agent)

## Delivery Ledger Snapshot

Done: FEATURE-001, FEATURE-028, FEATURE-002, FEATURE-003, FEATURE-004, FEATURE-005, FEATURE-007, FEATURE-008, FEATURE-015, FEATURE-014, FEATURE-016
Active: none (every committed Feature is closed)
Next-ready: none - /week-close
Blocked: none
Deferred: none
Stretch: FEATURE-030, FEATURE-022
