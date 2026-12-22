# Handoff

## Current Status

Phase: weekly_closed (week-01 closed 2026-12-22 19:30)
Last week: week-01, goal "take the MVP test as far as it goes, with formats and install in parallel lanes"; all 11 committed Features closed (FEATURE-001, 028, 002, 003, 004, 005, 007, 008, 015, 014, 016)
Outcome: squash-merged into `main` as one commit (the week's records included); not pushed (FU-001, FU-025)
Current branch: main (D:/pre-kompl)
Weekly branch: week-01-subject-mvp kept for its per-Feature commits until the owner deletes it
Feature branches and worktrees: the 11 feature branches and their worktrees under D:/pre-kompl-wt/ are removed after the safe deletion check (week-close.md)
Week report: `.project/week-close.md`

## Current MVP

Status: validated (2026-12-22, the owner's verdict "Pass", D-017)
Feature IDs: FEATURE-004, FEATURE-005, FEATURE-007, FEATURE-008, FEATURE-015, FEATURE-014, FEATURE-016
Evidence: FEATURE-016 MVP Record: usual model 88.0% right (developer-heavy) and 84.0% (non-developer); both miss `unsure_2x` only because no unsure save was wrong (FU-026); Haiku about 49% and never loaded the skill (FU-021); Cursor rows not run (FU-022)

## Last completed

/week-close on 2026-12-22 (19:30): two week reviewer runs (pass with findings) and the week-close auditor (Ready with accepted risks), no blocker; the owner approved the squash merge into main, passed the MVP (MT-005) and carried the other hand checks.

## Last Verification

Commands/results: `npm run typecheck` exit 0 on main with the week's squash staged (2026-12-22 19:30), and at d5d424f in both reviews and the audit; the auditor's smoke on a fresh copy of the owner's catalog passed (upgrade with backup first, counts unchanged, reclassify 323 rows, kind filter aliases equal); GitNexus detect_changes against main recorded in week-close.md
Manual checks pending (MT-...): MT-001, MT-002, MT-003, MT-004, MT-006 (the first real upgrade of her catalog: run `pre-kompl status`, then `reclassify`), MT-007; MT-005 passed

## Open Risks and Continuity Pointers

Open Follow-Up IDs: FU-001 (publishing path before any push), FU-009 (npm publish-time steps; `.env` read only from the package folder after an install), FU-010 (remove the old kind names one release after FEATURE-001 ships), FU-011 (scholarly page labels rarely reach the kind rules), FU-013 (repeated upgrade backups while a step keeps failing), FU-016 (no parked or taken-over signal on real catalogs), FU-017 (log rows for FEATURE-006), FU-019 (re-tag rule for batch tags), FU-020 (corrections teaching for FEATURE-006 and FEATURE-011), FU-021 (skill wording; Haiku never loaded the skill), FU-022 (Cursor tagging runs after the quota reset, 4 Jan 2027), FU-023 (doc nits from the week review), FU-024 (empty trial pool can never finish), FU-025 (personal data and her user name in .project records; `*.db.bak*` ignore rule; before any push), FU-026 (reword `unsure_2x`)
Lesson IDs to carry: none (week-close.md lists the week's lessons)
PRD / architecture deviation IDs: none
App / tool quirk IDs: QUIRK-001 (GitNexus: use `npx gitnexus analyze --index-only`), QUIRK-002 (closes after MT-006), QUIRK-003 (headless `claude -p`), QUIRK-004 (Cursor command-line agent)
Decision IDs: D-001 to D-014, D-015 (Cursor command-line agent installed, print mode only), D-016 (DeepSeek Flash wrote the developer catalog; Cursor rows accepted as not run), D-017 (MVP validated by the owner; merge approved)
Risks: R-001 reduced, R-003 mitigated in code (MT-006 pending), R-004 in health.md
Decision needed: none now. Before any push: FU-001 and FU-025. Her Claude plan ends 2026-12-23: check whether it was renewed before token-heavy runs.

## Resume

Next recommended action: /week-start for week 02 (M3 first: search by subject, corrections on request, digest, upkeep); first, optionally, the carried hand checks (MT-006 upgrades her real catalog with a backup)
Resume command: /solo-factory:week-start
Important context: brownfield repository; keep the existing AGENTS.md product rules (never-drop, FTS maintenance, no test runner without asking; the known-answer harness is approved by D-010). The owner's real catalog is the only copy; use fresh copies in `test-fixtures/` (see quality-policy.md). Never push or publish without her go. Cursor's command-line agent is installed (D-015) and logged in to her account; any paid model use needs her yes first and the cheapest fitting model.
