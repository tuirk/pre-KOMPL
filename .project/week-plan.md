# Week Plan

## Week

ID: week-03
Branch: week-03-method-v4
Base: `main` at 71606e5 (the week-02 squash; resolved default branch from `origin/HEAD` = `origin/main`; local `main` is ahead and not pushed, FU-001)
Carried from week / branch (if any): none (week-02 squash-merged; week-02-subjects-current kept only as history)
Dates: 2026-12-22 to 2026-12-29
Status: active
Scope mode: backlog_week
MVP status: validated (D-017), preserved at /mvp-slice 2026-12-22
MVP Feature IDs: FEATURE-004, 005, 007, 008, 015, 014, 016 (kept as recorded)

## micro.P3 Weekly Initiation

### C1: Common understanding

Product direction: subject lists keep their shape (roadmap M7, PRD Amendment 3, method v4): the size rules come from the catalog, a consolidation round follows the first tagging, the easy ways out are closed, the trial is optional, the list re-organises by the same rules, a user's changes and undos are never reversed, the skill and README teach it, and a fair test with time measures it.
Current milestone: M7.
Prior continuity to carry (FU / LL / DEV / QUIRK IDs): FU-026, FU-040, FU-043, FU-044 to FU-051, FU-053 to FU-055, FU-020, FU-021, FU-023, FU-033, FU-037, FU-041, FU-042, FU-052, FU-001, FU-025, LL-001, LL-002, QUIRK-001, QUIRK-003

### C2: Feasibility

Capacity: about 43 hours of AI-assisted build across three lanes (D-011; the owner asked for parallel work, 2026-12-22). Critical path 032 → 033 → 011 → 036, about 23 hours.
Risks/blockers: the owner's Claude plan ends 2026-12-23 (token-heavy steps first); FEATURE-036's paid runs need the renewal (D-033); lanes A and C both touch `src/subject-corrections.ts`, `src/subject-list.ts`, `src/subject-upkeep.ts` and `src/cli.ts` (merge one at a time, type-check after each).
Integration/E2E proof target: on rerun2 catalog copies, a v4 run (consolidation, refusals, titles view, optional trial) leaves 0 subjects below the floor and no catch-all names, scored by the fair scorer with time and tokens; FEATURE-036 measures it on 12 full runs.

### C3: Go / no-go

Decision: go
Reason: every committed Feature is Ready and in dependency order (FEATURE-031 needs 015, Done; 032 and 038 need nothing open; 033, 034 and 035 need 032; 011 needs 032 and 033 plus Done Features; 036 needs 031, 032, 033 and 011). The owner set the load (about 43h, no cut) on 2026-12-22 and said "go, unless you really need me dont ask" and "also do parallel tasking".

### C4: Focused communication

Who needs to know: the owner only.
What changes: nothing outside this queue; no push, no publish, no paid run without the renewal (D-033).

## Selected Feature Scope

Sprint goal: method v4 (M7): subject lists keep their shape, proven by a fair test with time.

Committed Feature IDs:

| Order | Feature ID | Outcome | Why now / dependency | Estimate |
| --- | --- | --- | --- | --- |
| A1 | FEATURE-032 | One size policy and the consolidation step | The core of v4; nothing open before it | ~9h |
| A2 | FEATURE-033 | The easy ways out are closed | After 032 | ~6h |
| C2 | FEATURE-035 | The list re-organises over time by the same rules | After 032; honours 038's protection; moved from lane A to lane C on 2026-12-23 so three lanes run once 032 closed (dependency order unchanged) | ~6h |
| B1 | FEATURE-031 | A fair known-answer test, with time (harness only) | Independent; needed by 036 | ~6h |
| B2 | FEATURE-034 | Whole-catalog evidence before proposing | After 032 | ~4h |
| B3 | FEATURE-036 | Method v4 measured | After 031, 032, 033, 011; paid runs after the renewal (D-033) | ~3h plus runs |
| C1 | FEATURE-038 | What the user changed or restored is never reversed | Independent; D-036 | ~4h |
| A3 | FEATURE-011 | The skill and README teach method v4 and every subject command | After 032 and 033 | ~5h |
| D1 | FEATURE-039 | The week-03 review notes and the two measured misses are fixed | Added by the owner at the week-03 close (D-039), after all 8; its re-measure needs her yes for the spend | ~6h plus runs |

Stretch Feature IDs: none.

Cut line / explicitly out of scope: no cut (owner, 2026-12-22: "ok can stay 42", then "43"). Only FEATURE-036 may carry, and only if the Claude plan is not renewed (its runs need it); its records say so. Out of scope: every other Feature (FEATURE-037 stays Backlog behind D-022's triggers), any npm publish, any push.

Backlog approval snapshot:

- tasks.yml revision / commit: uncommitted /breakdown refinement on top of 71606e5 (lands in the first Feature's squash commit)
- Feature outcome, AC/proof, and nested Task boundary reviewed: the owner approved Amendment 3 and the plan (D-018 to D-036); the breakdown summary was shown 2026-12-22; full text in tasks.md
- Approved by / at: the owner, 2026-12-22 ("43", "go, unless you really need me dont ask", "also do parallel tasking"), plus her standing instruction "until you really need me dont stop and continue the chain"

## Feature Delivery Policy

- WIP limit: 3 Features, one per lane (A, B, C), by the owner's decision D-011 and her request for parallel work (the factory default is 1)
- Normal authorization: weekly queue approval
- Automatic path: delegated research when needed -> feature plan -> build/test -> feature-close; each lane in its own worktree under D:/pre-kompl-wt/ and feature branch, merged into the weekly branch one at a time; the reviewer, GitNexus detect_changes and the close type-check run once at week close (D-011)
- Agent effort: high (D-011)
- The owner asked not to be stopped unless she is really needed: run the chain without routine updates
- Exception gates (stop and ask the owner):
  - a change to product scope or to a Feature's acceptance criteria;
  - anything that needs a paid service or paid model runs beyond D-033 (FEATURE-036's stages wait for the plan renewal);
  - any destructive action, or anything that would write to the owner's real catalog;
  - any push or npm publish (FU-001, FU-025);
  - the README's public accuracy numbers (FEATURE-011, FEATURE-036): the owner confirms them before they are written as public text;
  - a merge conflict whose resolution changes another lane's behaviour.

## Done Criteria

- [ ] Week-level outcome: the v4 chain works end to end on rerun2 copies (the integration target above), and FEATURE-036 reports every target of the plan's section 1.3 as met or missed, or is explicitly carried for the renewal.
- [ ] Feature evidence: each closed Feature has its smoke runs in its delivery record, and every AC marked passed or manual_pending.

## Required Checks

- [ ] Format/lint: none configured (AGENTS.md)
- [ ] Typecheck: `npm run typecheck` by the builder while building; after each merge into the weekly branch; once more over the weekly branch at week close (D-011)
- [ ] Unit: none configured (AGENTS.md)
- [ ] Integration: none configured
- [ ] E2E/system: smoke runs per Feature test plan (`.project/method-v4-plan.md` section 5) on harness-loaded catalogs, rerun2 copies or fresh copies in `test-fixtures/`, API keys empty
- [ ] Security/no-secrets: staged-diff read before every commit (no `.env`, `*.db`, `test-fixtures/`)
- [ ] Manual checks (the owner runs them at week close): carried MT-001, MT-002, MT-006 to MT-009; new ones from FEATURE-032 (consolidate and digest wording), 035 (upkeep section), 011 (skill rules, README) and 036 (medoid lists, README table), numbered from MT-010
- [ ] GitNexus: `detect_changes` over the week's diff and the reviewer pass at week close (D-011)

## Risks

- R-001 open (list shape), addressed by this week; RA-19 (the 3% floor on a real catalog, Q15); R-003 mitigated in code, MT-006 pending.
- RISK-W1: the owner's Claude plan ends 2026-12-23; if it lapses mid-week, the chain pauses with checkpoints, and FEATURE-036 carries.
- RISK-W2: lanes A and C touch the same subject files and `src/cli.ts`; merges one at a time with a type-check after each; FEATURE-035 and FEATURE-038 overlap on upkeep, and whichever merges second proves both on one copy.
- RISK-W3: FEATURE-011 waits for 032 and 033 from lane A; FEATURE-036 waits for 011.
- RISK-W4: removing `counts --max-share` and `--max-near-empty` (D-030) changes a public CLI flag; the skill and README follow in FEATURE-011.

## Continuity Pointers

- Open follow-ups (FU-...): FU-026 (FEATURE-031), FU-040 (FEATURE-032, 036), FU-043, FU-053, FU-054 (FEATURE-038), FU-055 (FEATURE-035, 038), FU-042 items 2 and 4 (FEATURE-035), FU-044, FU-045, FU-050 (after FEATURE-036), FU-047, FU-048, FU-049 (FEATURE-031), FU-051 (FEATURE-033, 036), FU-020, FU-021, FU-023, FU-033, FU-037, FU-041 (FEATURE-011), FU-052 (article timing; a real-catalog run needs her go), FU-056 (nits, any slot), FU-001 and FU-025 (before any push)
- Lessons to apply (LL-...): LL-001 (skill frontmatter must parse), LL-002 (judge shape on whole-catalog sizes, not trial agreement)
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-001 (GitNexus: `npx gitnexus analyze --index-only`), QUIRK-003 (headless `claude -p`, for FEATURE-036's runs)
- Related decisions (DEC-...): D-011 (parallel lanes, weekly checks, effort), D-017 (MVP validated), D-018 to D-035 (Amendment 3), D-036 (user undo protects)

## Delivery Ledger Snapshot

Done: none yet
Active: none (lanes A, B and C start with FEATURE-032, FEATURE-031 and FEATURE-038)
Next-ready: FEATURE-032, FEATURE-031, FEATURE-038
Blocked: none
Deferred: none
Stretch: none
