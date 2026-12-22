# Feature Delivery Record: FEATURE-001

## Identity and Scope Snapshot

Epic: EPIC-001 Kind tells the format
Feature: FEATURE-001 Format-only kind list of 21 values across all sources
Type: Feature
Outcome: The kind list holds only the 21 format values, each with a "for" and a "not for" scope note that the user and the agent can read, and existing and new saves carry the new names, with old names still working as search filters.
Traceability (prd_link): PRD FR-3, FR-4, FR-6, FR-16; Amendment 1 Change 1, FR-6 (amended), FR-18; Amendment 2 Change 3, FR-32; decision review
Week / queue position: week-01, lane B position 1 of 3 (B1; lanes per D-011)
Feature branch: feature-FEATURE-001-kind-list (worktree D:/pre-kompl-wt/FEATURE-001; kept until week-close cleanup)
Weekly branch: week-01-subject-mvp
Status: closed
Research: local-only - the kind list, scope notes and renames are fixed by PRD Amendments 1 and 2; the change is internal to this repository's types, pipelines, re-sort and search filter, and no current external fact could change the plan.
Implementation plan: committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | 21 values, each with "for" and "not for" notes, readable as plain text and JSON | smoke | passed | S1 (builder, 2026-12-21): `npx tsx --no-warnings src/cli.ts kinds` printed 21 value blocks (21 `For:` and 21 `Not for:` lines) in plan order, then "Old names still accepted by --kind for one release: creator-page -> profile, github-creator-page -> profile, github-repo -> repository, tweet -> social-post"; `kinds --json` piped to the plan's `node -e` check printed `21 true`, `old_names` present. No catalog file was created (no DB access). |
| AC-002 | A re-sort with no network call leaves no removed or old kind value | smoke | passed | S2 on a fresh copy in test-fixtures/copy: status before `other 216, github-repo 74, video 70, article 22, creator-page 6, github-creator-page 2, paywalled 2, tweet 1, video-playlist 1`; `reclassify` scanned 394, updated 85, transitions `kind github-repo → repository 74`, `kind creator-page → profile 6`, `kind github-creator-page → profile 2`, `kind tweet → social-post 1`, `kind paywalled → website 1`, `kind paywalled → article 1`, no status transitions; status after `other 216, repository 74, video 70, article 23, profile 8, social-post 1, video-playlist 1, website 1`; old-value count in `instances` 0 and in `instances_fts` 0; second `reclassify` "Updated: 0 ... Nothing to reclassify". V2 strict grep (`fetch\(|ogPeek|fcScrape|firecrawl`) on src/reclassify.ts and src/kinds.ts: no hits. |
| AC-003 | A paywalled save keeps the paywall in access status and partial reason; its kind names a format | smoke | passed | S2 sql: `website|paywalled|partial|paywalled|https://www.economist.com/` and `article|paywalled|partial|paywalled|https://www.wired.com/story/remove-personal-info-...`. S4 ingest: the same two kinds with `paywalled / partial / paywalled`. |
| AC-004 | New YouTube, GitHub and X saves get the new names at ingest | smoke | passed | S4 scratch catalog test-fixtures/kind-ingest-db, keys unset, 7-line notes file: youtube `video` (inst_yt_dQw4w9WgXcQ), youtube `profile` (inst_yt_@Securiosity), github `repository` (inst_gh_VoltAgent_voltagent), github `profile` (inst_ghuser_Picocrypt), twitter `social-post` (inst_tw_1445795667826208770), web `article` and `website` (paywalled); instances_fts kinds match; `reclassify` on the scratch catalog "Nothing to reclassify". |
| AC-005 | Old-name filters find the same saves for one release | smoke | passed | S3 on the S2 copy, `search "" --kind <k> --status all --limit 100 --json`: before re-sort `github-repo 74`, `repository 74`, `tweet 1`, `social-post 1`; after re-sort the same counts; sorted ID lists diffed with no output for github-repo vs repository and tweet vs social-post, before and after, and repository before vs after. |
| AC-006 | Decision record with the reason for every removed, renamed and added value | manual (week close) | manual_pending (MT-001) | docs/decisions/kind-list-format-only.md written (TASK-004); MT entry below. |

Builder evidence (run 02, 2026-12-21):
- V0 `npm run typecheck`: exit 0 after TASK-001+002 and at the end.
- V1 kind-literal grep: hits only in the allowed places (src/kinds.ts OLD_KIND_NAMES; src/reclassify.ts currentKind `paywalled` / `gist-stub`; src/sources/youtube.ts the two `IN ('profile', 'creator-page')` lookups and their comments; src/sources/web.ts partial reason and access status `"paywalled"`; src/sources/twitter.ts the two `"tweet"` fallback titles; src/types.ts AccessStatus `"paywalled"`).
- V2 plain grep `fetch|ogPeek|fcScrape` hits only four pre-existing comments in src/reclassify.ts (lines 21, 52, 58, 179); the strict call grep has no hits.
- Regression on the copy: `search "agent"`, `partials`, `errors`, `rebuild-fts` ran; instances_fts still had 0 old values after the rebuild.
- Lines added: product 180 (src), verification 0, docs 77 (decision record 71, README/AGENTS/SKILL 6).
- MT for AC-006 (week close): open docs/decisions/kind-list-format-only.md. You should see the removed values `paywalled` and `gist-stub` with reasons; the renames `creator-page` and `github-creator-page` to `profile`, `github-repo` to `repository`, `tweet` to `social-post` with reasons; the ten added values (`tool`, `website`, `model`, `dataset`, `course`, `document`, `audio` from Amendment 1; `webpage`, `image`, `book` from Amendment 2) with reasons; the changed notes of `other`, `tool`, `audio` and `article`; the old-name aliases for one release; and links to PRD Amendments 1 and 2 and D-001 / D-008. Judge whether every reason reads clearly.

## Independent Review and Repair

Reviewer decision: pass with findings at week close (D-011; .project/weeks/week-01/runs/01-reviewer (lanes B and D), git-ignored; no blocker for this Feature; findings routed to FU-009, FU-023, FU-024, FU-025)
Feature close readiness: Ready on builder evidence; independent review deferred to week close (D-011)
Review findings: none yet (week close). Builder reviewer focus to carry: the combined kind and status write in src/reclassify.ts:110-117 (not exercised by S2, which had no status transitions); the YouTube `IN ('profile', 'creator-page')` lookups; the alias expansion in src/search.ts:180-184; kindForPaywalledHost in src/sources/web.ts:17-29; the `kinds --json` shape.
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution:

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-001` prints these lines):
- .project/features/FEATURE-001/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-001/runs/02-builder/: ok; Build status: Complete

## Branch and Close Evidence

Feature commit: d88de93 (feature-branch tip the squash absorbed)
Squash commit: 0ce858a on week-01-subject-mvp (post-commit note)
Squash content check: passed
Full suite (once, at close): `npm run typecheck` exit 0 on the feature branch, 2026-12-21 (no automated suite exists; the week-close type-check still runs per D-011)
Lines added (product / verification / tooling): 180 / 0 / 0 (plus 77 doc lines: decision record 71, README 2, SKILL.md 3, AGENTS.md 1), from `git diff --numstat week-01-subject-mvp` plus the two new files
Manual checks added (MT-...): MT-001 (AC-006, read the kind-list decision record at week close)
Skipped checks and reasons: independent reviewer and GitNexus detect_changes (week close, D-011); keyed ingest and the X JSON export path (no keys by D-007; no export file; same literal covered by the V1 grep and the type-check); macOS not relevant
Weekly branch: week-01-subject-mvp
Push result: skipped - no configured upstream (nothing is pushed before FU-001)
GitNexus diff impact: deferred to week close (D-011). Git-diff risk summary: 12 tracked files plus src/kinds.ts and the decision record; no schema, FTS shape or canonicalization version change; exported-symbol changes limited to the plan (kind type, canonicalize*, pipelines, reclassifyAll, searchCatalog) plus the new kindForPaywalledHost; the planner's impact run rated reclassifyAll and searchCatalog LOW and canonicalize* HIGH by ingest-path position, all proven by S2 to S4
Roadmap/docs update: roadmap not needed (no milestone, direction or question changed); docs updated by the Feature (README, AGENTS.md, SKILL.md kind lines; docs/decisions/kind-list-format-only.md)
Continuity ledger pointers:
- Follow-ups (FU-...): FU-010 (remove the old kind names one release after FEATURE-001 ships)
- Lessons (LL-...): none
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-001 (GitNexus keyword search off)
- Decisions (DEC-...): D-011
Closed at: 2026-12-21T22:19:51+03:00

## Checkpoint / Resume

Incomplete Tasks: none
Blockers: none
Known risks: renamed values break old filters (RA-7, aliases for one release); FTS refresh on every changed row
Safe resume command: N/A - closed
