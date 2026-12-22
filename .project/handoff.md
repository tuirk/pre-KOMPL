# Handoff

## Current Status

Phase: weekly_closed (week-02 closed 2026-12-22 23:30, squash-merged into main locally, not pushed)
Active: none
Done in week-02: FEATURE-012 (run digest and counts), FEATURE-006 (corrections, change log and undo), FEATURE-030 (Claude Code plugin and pi package; LL-001), FEATURE-009 (search by subject), FEATURE-010 (tags follow list changes, import review list and queue counts, `subjects list --out`), FEATURE-013 (upkeep: wishes, re-tags, two retries, retirement, one new proposal); plus fix(FU-036) for the keyword plus --folder crash
Week: week-02 closed; branch week-02-subjects-current kept for its per-Feature commits until the owner deletes it; its 6 feature branches deleted after the safe deletion check
Next week: method v4 from PRD Amendment 3 (approved 2026-12-22 23:09; D-018 to D-035): one set of size rules computed from the catalog, a consolidation round, the easy ways out closed, the trial optional, a whole-catalog titles view, the re-organisation ladder, a fair test with time, and the skill and README rewrite (re-scoped FEATURE-011). Plan: D:/pre-kompl-wt/method-fix-plan/plan.md (Features FEATURE-031 to FEATURE-037, Tasks TASK-077 to TASK-095); amendment text in .project/prd.md and D:/prd-drafts/pre-kompl-taxonomy/amendment-3.md
Owner instruction: "until you really need me dont stop and continue the chain" (stop only at exception gates)

## Current MVP

Status: validated (D-017), preserved at the week-02 close; Feature IDs FEATURE-004, 005, 007, 008, 015, 014, 016. The 2026-12-22 reruns, 4 per model (FU-021), show the pass line is not met reliably (Sonnet 86.2% / 82.5%, Opus 78.7% / 84.8% right); Amendment 3 is the response and recommends no /mvp-slice rerun

## Last completed

/week-close for week-02 (2026-12-22, about 23:30): two week reviewers (pass with findings) and the auditor (Ready with accepted risks), no blocker; FU-036 fixed before the merge (b393309); squash merge into main approved by the owner. Same evening, outside the Feature chain: MVP reruns 4x per model with the fixed skill (FU-021; scores and transcripts in test-fixtures/f016-scores/rerun2/, git-ignored), unsure research (D:/pre-kompl-wt/unsure-research/report.md), taxonomy research and run diagnosis (D:/pre-kompl-wt/taxonomy-research/), a from-scratch README draft with a content-owner review (D:/pre-kompl-wt/readme-draft/, D-035), and the method-v4 plan (FEATURE-031 planner run, .project/features/FEATURE-031/runs/01-implementation-plan-creator/). Details: .project/week-close.md

## Last Verification

Commands/results: `npm run typecheck` exit 0 at b393309 (weekly branch) and on main with the week squash staged; reviewers and auditor exit 0 at 23f0eb8; the auditor's upgrade smoke on a fresh copy of the owner catalog passed (backup first, index v2 to v3, counts unchanged); the FU-036 smoke on a catalog copy passed
Manual checks pending (MT-...): MT-006 and MT-007 (the first real upgrade of her catalog: `pre-kompl status`, then `reclassify`, then the two kind searches), MT-008 (digest texts), MT-009 (the plugin in her own Claude Code), MT-001, MT-002; MT-003 and MT-004 dropped (Amendment 3); MT-005 passed

## Open Risks and Continuity Pointers

Open Follow-Up IDs: FU-001 and FU-025 (before any push), FU-021 and FU-040 (MVP reruns, list shape), FU-052 (timing for the article; a real-catalog run needs her go), FU-053 (user undo protects, D-036), FU-054 (replaceList user-change edges, before the first real re-proposal), FU-055 (upkeep counts calls, not syncs), FU-056 (review nits), FU-039 (notes re-ingest duplicates), FU-041 to FU-043, FU-020, FU-033, FU-037 (skill teaching, FEATURE-011), FU-035 (publish-time plugin items), FU-009, FU-010, FU-011, FU-013, FU-016, FU-017, FU-022, FU-023, FU-024, FU-026; plan.md proposes FU-044 to FU-051 for /breakdown
Lesson IDs to carry: LL-001
PRD / architecture deviation IDs: none
App / tool quirk IDs: QUIRK-001 (GitNexus: `npx gitnexus analyze --index-only`), QUIRK-002 (closes after MT-006), QUIRK-003 (headless `claude -p`), QUIRK-004 (Cursor command-line agent)
Decision IDs: D-001 to D-017; D-018 to D-035 (Amendment 3); D-036 (user undo protects)
Risks: R-001 open (list shape; Amendment 3 mitigates), R-003 mitigated in code (MT-006 pending), R-004
Decision needed: none now. Before any push: FU-001 and FU-025. Her Claude plan ends 2026-12-23: check whether it was renewed before token-heavy runs (week-03 verification runs, D-033)

## Resume

Next recommended action: /breakdown records Amendment 3 Features FEATURE-031 to FEATURE-037 and the re-scoped FEATURE-011 from D:/pre-kompl-wt/method-fix-plan/plan.md section 4 (its proposed MT-009 to MT-011 start from MT-010, since MT-009 is taken), then /week-start for week 03
Resume command: /solo-factory:breakdown
Important context: brownfield repository; keep the existing AGENTS.md product rules (never-drop, FTS maintenance, no test runner without asking; the known-answer harness is approved by D-010). The owner's real catalog is the only copy; use fresh copies in `test-fixtures/` (see quality-policy.md). Never push or publish without her go. Any paid model use needs her yes first and the cheapest fitting model. Her Claude plan ends 2026-12-23.
