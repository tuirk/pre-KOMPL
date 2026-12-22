# Week Plan

## Week

ID: week-02
Branch: week-02-subjects-current
Base: `main` at 115fdee (the week-01 squash; resolved default branch from `origin/HEAD` = `origin/main`; local `main` is ahead and not pushed, FU-001)
Carried from week / branch (if any): none (week-01 squash-merged; week-01-subject-mvp kept only as history)
Dates: 2026-12-22 to 2026-12-28
Status: active
Scope mode: backlog_week
MVP status: validated (D-017; MVP Feature IDs kept as recorded: FEATURE-004, 005, 007, 008, 015, 014, 016)

## micro.P3 Weekly Initiation

### C1: Common understanding

Product direction: subjects stay current and searchable once the agent has set them (roadmap M3); the Claude Code plugin and pi package start M6's wrappers in a side lane.
Current milestone: M3 (search by subject, corrections on request, digest, upkeep); M6 advances in lane B.
Prior continuity to carry (FU / LL / DEV / QUIRK IDs): FU-017, FU-019, FU-020, FU-024, FU-021, FU-001, FU-025, QUIRK-001, QUIRK-002

### C2: Feasibility

Capacity: about 34 hours of AI-assisted build across two lanes (D-011). Lane A is FEATURE-006, 009, 010 and 013 in a row (about 26 hours); lane B is FEATURE-012 then FEATURE-030 (about 8 hours). FEATURE-013 waits for FEATURE-012 from lane B.
Risks/blockers: the owner's Claude plan ends 2026-12-23 (token-heavy runs first); both lanes touch `src/cli.ts`, `src/db.ts` and the numbered schema steps (merge one at a time, renumber steps at merge, D-011).
Integration/E2E proof target: on a scratch catalog after a full subject run, a correction (rename, merge, undo) shows in search by subject at once, a later import maps known words and queues new saves, the digest reports the counts, and one upkeep run adds a wished-for subject and retires an empty one with undo.

### C3: Go / no-go

Decision: go
Reason: every committed Feature is Ready and in dependency order (FEATURE-006 needs 004; 009 needs 006 and 007; 010 needs 006 and 008; 012 needs 008; 013 needs 010 and 012; 030 needs 028; all prerequisites Done or earlier in the queue). The owner approved the queue on 2026-12-22 ("Approve").

### C4: Focused communication

Who needs to know: the owner only.
What changes: nothing outside this queue; no push, no publish.

## Selected Feature Scope

Sprint goal: subjects stay current and searchable (M3): corrections with undo, search by subject, tags that follow list changes, a run digest and upkeep after each sync; the Claude Code plugin and pi package in a side lane.

Committed Feature IDs:

| Order | Feature ID | Outcome | Why now / dependency | Estimate |
| --- | --- | --- | --- | --- |
| A1 | FEATURE-006 | Corrections on request, with a change log and undo | M3 base; after FEATURE-004 (Done); closes FU-017 | ~8h |
| A2 | FEATURE-009 | Search by subject, with unsure tags shown apart | After FEATURE-006 and FEATURE-007 | ~4h |
| A3 | FEATURE-010 | Tags follow list changes, and new saves wait for tagging | After FEATURE-006 and FEATURE-008; FU-019 | ~6h |
| A4 | FEATURE-013 | Upkeep after each sync: wishes, re-tags, retries and retirement | After FEATURE-010 and FEATURE-012 | ~8h |
| B1 | FEATURE-012 | Run digest and whole-catalog counts | After FEATURE-008 (Done); starts at once | ~4h |
| B2 | FEATURE-030 | Claude Code plugin and pi package | After FEATURE-028 (Done) | ~4h |

Stretch Feature IDs: FEATURE-022 (sync from Chrome, Brave, Edge and a drop folder). Only on the owner's say-so.

Cut line / explicitly out of scope: lane A is cut last. If capacity runs short, FEATURE-030 pauses first, then FEATURE-013 carries forward. Out of scope: every other Feature, any npm publish, any push.

Backlog approval snapshot:

- tasks.yml revision / commit: 115fdee (no change at this week start)
- Feature outcome, AC/proof, and nested Task boundary reviewed: yes, as summarized in the week-start question (full text in tasks.md)
- Approved by / at: the owner, 2026-12-22 ("Approve (Recommended)"), plus her standing instruction "until you really need me dont stop and continue the chain"

## Feature Delivery Policy

- WIP limit: 2 Features, one per lane (A, B), by the owner's decision D-011 (the factory default is 1)
- Normal authorization: weekly queue approval
- Automatic path: delegated research when needed -> feature plan -> build/test -> feature-close; each lane in its own worktree under D:/pre-kompl-wt/ and feature branch, merged into the weekly branch one at a time; the reviewer, GitNexus detect_changes and the close type-check run once at week close (D-011)
- Agent effort: high (D-011)
- The owner asked not to be stopped unless she is really needed: run the chain without routine updates
- Exception gates (stop and ask the owner):
  - a change to product scope or to a Feature's acceptance criteria;
  - anything that needs a paid service (D-007, D-016);
  - any destructive action, or anything that would write to the owner's real catalog;
  - any push or npm publish (FU-001, FU-025);
  - a merge conflict whose resolution changes another lane's behaviour.

## Done Criteria

- [ ] Week-level outcome: the M3 chain works end to end on a scratch catalog (the integration target above); lane B closed or explicitly paused.
- [ ] Feature evidence: each closed Feature has its smoke runs in its delivery record, and every AC marked passed or manual_pending.

## Required Checks

- [ ] Format/lint: none configured (AGENTS.md)
- [ ] Typecheck: `npm run typecheck` by the builder while building; once more over the weekly branch at week close (D-011)
- [ ] Unit: none configured (AGENTS.md)
- [ ] Integration: none configured
- [ ] E2E/system: smoke runs per Feature test plan on scratch catalogs or fresh copies in `test-fixtures/`
- [ ] Security/no-secrets: staged-diff read before every commit (no `.env`, `*.db`, `test-fixtures/`)
- [ ] Manual checks (the owner runs them at week close): carried MT-001 to MT-004, MT-006, MT-007; any new manual AC from this week's Features (for example FEATURE-012 AC-004, the digest read by a non-developer)
- [ ] GitNexus: `detect_changes` over the week's diff and the reviewer pass at week close (D-011)

## Risks

- R-001 reduced (MVP validated); R-003 mitigated in code, MT-006 pending; R-004 in health.md.
- RISK-W1: the owner's Claude plan ends 2026-12-23; if it lapses mid-week, the chain pauses with a checkpoint.
- RISK-W2: both lanes touch `src/cli.ts`, `src/db.ts` and the schema steps; merges one at a time with step renumbering and a type-check after each.
- RISK-W3: FEATURE-013 needs FEATURE-012 from lane B; lane A waits if lane B is late.

## Continuity Pointers

- Open follow-ups (FU-...): FU-017 (change-log rows before a reader, FEATURE-006), FU-019 (re-tag rule for batch tags, FEATURE-010 and 013), FU-020 (corrections teaching, FEATURE-006), FU-024 (empty trial pool), FU-021 (skill wording), FU-001 and FU-025 (before any push), FU-009, FU-010, FU-011, FU-013, FU-016, FU-022, FU-023, FU-026
- Lessons to apply (LL-...): none
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-001 (GitNexus: `npx gitnexus analyze --index-only`), QUIRK-002 (closes after MT-006), QUIRK-003 (headless `claude -p`)
- Related decisions (DEC-...): D-010, D-011 (parallel lanes, weekly checks, effort), D-017 (MVP validated)

## Delivery Ledger Snapshot

Done: FEATURE-012, FEATURE-006, FEATURE-030, FEATURE-009, FEATURE-010, FEATURE-013
Active: none (every committed Feature closed; /week-close next)
Next-ready: none
Blocked: none
Deferred: none
Stretch: FEATURE-022
