# Feature Delivery Record: FEATURE-031

## Identity and Scope Snapshot

Epic: EPIC-005 The subject method is proven before release
Feature: FEATURE-031 A fair known-answer test, with time
Type: Enabler
Outcome: The harness scores a run fairly (clean splits, declared merges and acceptable extra groups count as right), reports the strict score beside it, the shape of the list, stability across runs, tokens and wall time, and launches every run in its own folder at a recorded concurrency.
Traceability (prd_link): Amendment 3 Change 7; FR-47 (amended), NFR-9 (amended), success metrics (amended); D-024, D-032, D-034; FU-026, FU-040, FU-048
Week / queue position: week-03, B1 (lane B: 031 -> 034 -> 036)
Feature branch: feature-FEATURE-031-fair-test (worktree D:/pre-kompl-wt/FEATURE-031)
Weekly branch: week-03-method-v4
Status: closed
Research: local-only - every fact the plan needs is in this repository, the PRD's Amendment 3, `.project/method-v4-plan.md` (written from fresh research on 2026-12-22) and the git-ignored run data; no current external API, library, vendor or price can change the plan
Implementation plan: committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | `score` reports fair right, wrong and unsure next to the unchanged strict figures, a shape class for every run subject (match, clean child, declared merge, undeclared merge, fits-nothing extra, small, mixed), B-cubed F and the over-split and over-merge parts of variation of information; on the 12 rerun2 catalog copies, strict equals each run's existing score.json and fair equals the figures recorded in the plan's section 9. | smoke | passed | Builder run 02; figures in "Build Evidence (builder run 02)" below |
| AC-002 | The pass line is fair right >= 85%, fair wrong <= 10%, unsure <= 15% and half the fits-nothing saves caught; `unsure_2x` is no longer a pass rule; an answer key may state `granularity` (min_subject_saves, tolerated splits, declared merges) and `acceptable_extra_groups`, and a key without them still loads and scores as before. | smoke | passed | Builder run 02; figures in "Build Evidence (builder run 02)" below |
| AC-003 | A `stability` subcommand reads several score files and reports, per model and catalog, the subject-count spread, mean pairwise ARI, the medoid run, the pooled unsure lift (only with 20 or more doubt saves) and mean tokens and seconds. | smoke | passed | Builder run 02; figures in "Build Evidence (builder run 02)" below |
| AC-004 | `score` takes --started, --ended, --concurrency and --transcript and reports wall seconds, seconds per 100 saves, list-building, tagging and after-tagging seconds, concurrency, and tokens and cost from the transcript; harness/run-agent.sh gives each run its own working folder, home and catalog, sets the API keys empty, and with --dry-run does everything except start the agent. | smoke | passed | Builder run 02; figures in "Build Evidence (builder run 02)" below |

## Independent Review and Repair

Reviewer decision: pass with findings - week-03 close reviewer run 03 (.project/weeks/week-03/runs/03-reviewer/, git-ignored) (its result file has no `Decision:` line, LL-003; the content is complete); no required fix; week audit run 04 Ready with accepted risks
Feature close readiness: Ready by builder evidence; independent review at week close (D-011)
Review findings: (3) nit: list_building_s was negative on a --from replay - fixed by FEATURE-039 note 6; (5) validation concern accepted: 520 verification lines against a plan of 360 (launcher and stability parsing; used by 24 live runs without a fix)
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution: each focus item checked by reviewer run 03 (scorer read-only with sha256 before and after; run-agent.sh key and folder guards, both refusals run; unsure_2x gone; fair counting per save)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-031` prints these lines):
- .project/features/FEATURE-031/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-031/runs/02-builder/: ok; Build status: Complete

## Build Evidence (builder run 02, 2026-12-23)

Pre-feature checks (before any edit, HEAD 71606e5):
- v1 key hashes: dev `684b3bc4406afd13e3d0403e16beb04fe3932cb99f30ad013188fadb3f23e612`, nondev `60ff70840f7219774208f0b940ce9feaf90d35d2d5272beb0a3b63c345cbbc21` (as expected; copies in `test-fixtures/f016-scores/keys-v1/`).
- `score-base.json` vs `score-v1.json`: `DIFF tokens` only, all 12 (the allowed result; strict right 117, 122, 117, 128, 133, 124, 129, 129, 127, 110, 125, 126). No strict drift.
- `npm run typecheck`: exit 0.

v2 key hashes (git-ignored worktree copies, FU-049): dev `c8035eb29c45e47050511b38a5bddcd0e45983e3869de9eae32121a5d7936f73`, nondev `684250142031eea75b214a3a4fca323aaba68c524efaaba399b472d2c3c53a70`. Subjects, saves and notes unchanged from v1 (checked by field compare).

Per run, v2 keys, all flags (`score-v2.json`; strict compare vs `score-v1.json` is `same` in all 12, tokens included):

| Run | Fair right / wrong / unsure | Fair caught (strict) | Shape classes | B3F / over-split / over-merge | Pass line v2 | Wall / list / tagging / after (s) | Tokens, cost |
|---|---|---|---|---|---|---|---|
| dev-opus-2 | 135 / 4 / 11 | 15 (10) | match 10, clean_child 2, fn_extra 2 (Shopping and product reviews acceptable) | 91.5 / 0.453 / 0.000 | pass | 420 / 248 / 149 / 23 | 2,080,529, $2.62 |
| dev-opus-3 | 129 / 10 / 11 | 9 (9) | match 10, clean_child 1, fn_extra 3 | 93.6 / 0.413 / 0.073 | fail: fit_nothing_half | 447 (298 per 100) / 288 / 134 / 25 | 2,352,401, $2.74 |
| dev-opus-4 | 123 / 16 / 11 | 10 (10) | match 10, clean_child 1, fn_extra 3, small 2 | 90.8 / 0.596 / 0.166 | fail: fair_right_85, fair_wrong_10, fit_nothing_half | 400 / 241 / 137 / 22 | 2,110,180, $2.64 |
| dev-sonnet-2 | 140 / 0 / 10 | 19 (19) | match 7, declared_merge 2 | 92.0 / 0.080 / 0.279 | pass | 612 / 418 / 182 / 12 | 2,029,228, $1.98 |
| dev-sonnet-3 | 134 / 5 / 11 | 14 (14) | match 10, fn_extra 1, small 1 | 97.2 / 0.206 / 0.065 | pass | 531 / 324 / 193 / 14 | 2,298,300, $1.67 |
| dev-sonnet-4 | 134 / 6 / 10 | 14 (14) | match 8, declared_merge 1, fn_extra 3, small 1 | 93.8 / 0.196 / 0.198 | pass | 593 / 361 / 214 / 18 | 2,524,674, $1.77 |
| nondev-opus-2 | 129 / 10 / 11 | 13 (13) | match 10, fn_extra 2, small 1 | 95.8 / 0.294 / 0.048 | pass | 367 / 210 / 134 / 23 | 1,837,817, $2.41 |
| nondev-opus-3 | 129 / 11 / 10 | 10 (10) | match 10, fn_extra 2 | 94.9 / 0.310 / 0.149 | fail: fit_nothing_half | 468 / 326 / 122 / 21 | 1,982,723, $2.76 |
| nondev-opus-4 | 127 / 13 / 10 | 11 (11) | match 10, fn_extra 2, mixed 1 | 94.7 / 0.364 / 0.102 | fail: fair_right_85 | 444 / 294 / 127 / 22 | 2,143,360, $2.68 |
| nondev-sonnet-2 | 137 / 3 / 10 | 17 (17) | match 4, declared_merge 3 | 85.0 / 0.103 / 0.551 | pass | 459 / 275 / 177 / 6 | 1,395,558, $1.63 |
| nondev-sonnet-3 | 135 / 3 / 12 | 16 (16) | match 8, declared_merge 1 | 92.6 / 0.116 / 0.313 | pass | 540 / 343 / 185 / 12 | 2,293,386, $1.73 |
| nondev-sonnet-4 | 136 / 4 / 10 | 17 (17) | match 8, declared_merge 1 | 91.7 / 0.129 / 0.332 | pass | 493 / 303 / 178 / 12 | 2,267,478, $1.60 |

Every figure equals the plan's tables. Concurrency 6 in all 12; tokens `source: "transcript"`. No `undeclared_merge` with v2 keys; no `unsure_2x` in any output.

Other smoke results:
- v1 keys, no new flags (`score-077.json`): strict `DIFF tokens` only, fair = strict in all 12, `granularity` null.
- `load` of each v2 key into a new scratch catalog: 150 saves each, exit 0.
- v1 dev key on dev-opus-2: scores, fair 117 = strict 117, granularity null, time null.
- Bad v2 key (a planted save in the extra group, a declared merge naming an unknown subject): refused, exit 1, with `unknown_planted_subject` and `extra_save_not_fits_nothing`.
- Score flag refusals (exit 1): `bad_time` (started only; ended < started), `tokens_twice`, `bad_concurrency` (0), `no_result_event`, `outside_test_folder` (a transcript outside test-fixtures/).
- `stability` on the 12 `score-v2.json` (text and `--json`): dev-opus mean ARI 0.80, medoid dev-opus-3 (-3 0.83, -2 0.79, -4 0.77), subjects 14/14/16 spread 2, lift 0.83 (33 unsure), tokens 2,181,037, wall 422.3 s; dev-sonnet 0.84, medoid dev-sonnet-2 (-2 0.86, -4 0.85, -3 0.81), 9/12/13 spread 4, lift 0.40 (31), 2,284,067, 578.7 s; nondev-opus 0.93, medoid nondev-opus-2 (-2 0.94, -4 0.94, -3 0.91; unrounded pairs 2-3 0.9122, 2-4 0.9774, 3-4 0.9111, so -2 0.9448 > -4 0.9443), 13/12/13 spread 1, lift 0.40 (31), 1,987,967, 426.3 s; nondev-sonnet 0.90, medoid nondev-sonnet-4 (-4 0.92, -3 0.90, -2 0.89), 7/9/9 spread 2, lift 0.92 (32), 1,985,474, 497.3 s. On two `score-v1.json` files: refused with `no_answers`, exit 1.
- Env check: `YOUTUBE_API_KEY= node -e "process.loadEnvFile(...)"` printed `""`, so an empty variable is not overridden by `.env`.
- Launcher dry runs (`dry-dev-opus`, `dry-nondev-sonnet`, plus one `--from test-fixtures/v4-rescore/dev-opus-3`): each run folder holds `catalog.db` (150 instances), `home/`, `bin/pre-kompl`, `env.txt`, `concurrency.txt` (6), `command.txt`; each work folder `D:/pre-kompl-wt/pre-kompl-agent-runs/v4-dry/<label>/work/.claude/skills/pre-kompl-search/`. `env.txt`: PRE_KOMPL_DB and PRE_KOMPL_HOME in the run folder, the four API variables empty, `ANTHROPIC_API_KEY unset`, PATH first entry the run's `bin`. No start.txt, no transcript.jsonl, no claude started.
- Launcher refusals (exit 1, nothing created): no RUN_CONCURRENCY, out folder outside test-fixtures/, existing label, unknown model, and a work root inside the repository (the AGENTS.md parent guard).
- `npm run typecheck`: exit 0 after each Task and at the end.

Lines (vs 71606e5): harness/score.ts +240 -25, harness/known-answer.ts +122 -11, harness/test-catalog.ts +67 -1, harness/run-agent.sh +91 (new); harness/README.md +75 -12 (docs). Verification code is 520 added lines against the plan's about 320 (ceiling 360): over the ceiling, reviewer attention.

## Branch and Close Evidence

Feature commit: d050b7b (feature-FEATURE-031-fair-test tip: b90f2bc verified_pending_merge, then the weekly tip 35f3390 merged in, keeping this Feature's implementation plan)
Squash commit: d668d3e on week-03-method-v4 (post-commit note)
Squash content check: passed
Full suite (once, at close): `npm run typecheck` exit 0 on the feature branch after merging the weekly tip
Lines added (product / verification / tooling): 0 / 520 / 0 (harness/score.ts +240/-25, known-answer.ts +122/-11, test-catalog.ts +67/-1, run-agent.sh +91 new); docs harness/README.md +75/-12. Over the plan's ceiling of 360: for the week-close reviewer
Manual checks added (MT-...): none
Skipped checks and reasons: a real run-agent.sh run (paid, D-033; FEATURE-036's first wave proves it); Linux and macOS shells; reviewer and detect_changes at week close (D-011)
Weekly branch: week-03-method-v4
Push result: skipped - no configured upstream (no push without the owner's go, FU-001)
GitNexus diff impact: week level at the week-03 close: auditor run 04 detect_changes main..afaaca8 (519 symbols, 47 files, critical by reach; every affected process in the subject commands and the harness, none in ingest, search, openDb, rebuild-fts or the sources). Git-diff risk summary: harness/ only, no src/ change; the strict scoring path is unedited apart from an options type, and the 12 rerun2 strict figures are identical before and after
Roadmap/docs update: harness/README.md; roadmap not needed (M7 unchanged)
Answer keys: v2 keys installed in D:/pre-kompl/test-fixtures/f016-scores/catalog-{dev,nondev}/answer-key.json (sha256 dev c8035eb29c45..., nondev 684250142031...); v1 keys kept in test-fixtures/f016-scores/keys-v1/{dev,nondev}/ (dev 684b3bc4406a..., nondev 60ff70840f72...); all git-ignored (FU-049)
Continuity ledger pointers:
- Follow-ups (FU-...): FU-026 and FU-048 closed; FU-049 updated (keys still git-ignored; the owner decides); FU-047 open
- Lessons (LL-...): none
- PRD / architecture deviations (DEV-...): none (four recorded departures from the method plan's section 5.1 are engineering choices inside the AC)
- App / tool quirks (QUIRK-...): QUIRK-003 (the launcher's work folder sits outside the repository)
- Decisions (DEC-...): D-024, D-032, D-034 built; D-033 (no paid run here)
Closed at: 2026-12-23T00:27:00+03:00 (corrected at the FEATURE-034 close; the committed copy said 00:55)

## Checkpoint / Resume

Incomplete Tasks: none
Blockers: none
Known risks: the live launcher is unproven until FEATURE-036's first wave; consolidation re-tags will count inside tagging seconds until FEATURE-036 separates them
Safe resume command: N/A - closed
