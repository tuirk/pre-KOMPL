# Feature Delivery Record: FEATURE-036

## Identity and Scope Snapshot

Epic: EPIC-005 The subject method is proven before release
Feature: FEATURE-036 Method v4 measured
Type: Feature
Outcome: Method v4 is measured against the goal in the plan's section 1.3 on both synthetic catalogs with Sonnet and Opus, the results are recorded with the old runs re-scored beside them, and the README's measured table shows them.
Traceability (prd_link): Amendment 3 Change 7; success metrics (amended); D-024, D-033, D-034; R-001; Q15; FU-050
Week / queue position: week-03, B3 (lane B: 031 -> 034 -> 036)
Feature branch: feature-FEATURE-036-v4-measured (worktree D:/pre-kompl-wt/FEATURE-036)
Weekly branch: week-03-method-v4
Status: closed
Research: local-only - every fact the plan needs is in this repository, the PRD's Amendment 3, `.project/method-v4-plan.md` (written from fresh research on 2026-12-22) and the git-ignored run data; no current external API, library, vendor or price can change the plan
Implementation plan: committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | The 12 rerun2 runs are re-scored with the new scorer and recorded as the "before" row (0 tokens). | smoke | passed (builder evidence) | Builder run 02 (Run A); "Build Evidence: Run A, the before row" below |
| AC-002 | Stage 1 (consolidation-only replays on copies of the 12 rerun2 catalogs) and stage 2 (3 full runs per model per catalog at concurrency 6, same prompt and flags as rerun2) are scored, and every target of the plan's section 1.3 is reported as met or missed with its figure. | smoke | passed (builder evidence; the week-close reviewer checks it) | Builder runs 03 (Run B), 04 (Run C) and 05 (Run D); "Build Evidence: Run B, stage 1", "Build Evidence: Run C, stage 2" and "Results: Run D" below |
| AC-003 | The owner reads the final lists of the medoid runs and judges whether they make sense as subject lists. | manual | passed | Owner read the 4 medoid lists on 2026-12-24 and raised no problem; her note: the two models ran the same two catalogs, and Sonnet's subject names are broader, closer to how people name things |
| AC-004 | The README's measured table shows the v4 figures, tokens and wall time per 100 saves, with the catalog size and concurrency. | manual | passed | Changed by the owner on 2026-12-24 (D-038): the README holds no measured results; README.md's results placeholder is replaced by "What the checks cannot tell" with no figure, and the results go to a separate article (FU-066). The table draft stays in this record as the article's source |

## Independent Review and Repair

Reviewer decision: pass with findings (no finding for this Feature) - week-03 close reviewer run 03 (.project/weeks/week-03/runs/03-reviewer/, git-ignored) (its result file has no `Decision:` line, LL-003; the content is complete); no required fix; week audit run 04 Ready with accepted risks
Feature close readiness: Ready by builder evidence (Runs A to D) and the owner's AC-003 reading and AC-004 decision; independent review at week close (D-011)
Review findings: none for this Feature; the reviewer's independent re-score of rerun2 nondev-sonnet-2 equals the before row
Automatic repair attempts: 0
Repair history: none (Runs A to D were planned checkpoints; Run D resumed after the account's weekly usage limit stopped it)
Reviewer-attention resolution: focus resolved by reviewer run 03: the README holds no measured result (D-038), its three anchors are consistent

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-036` prints these lines):
- .project/features/FEATURE-036/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-036/runs/02-builder/: ok; Build status: Partial (Run A; stopped at the paid gate)
- .project/features/FEATURE-036/runs/03-builder/: ok; Build status: Partial (Run B, stage 1)
- .project/features/FEATURE-036/runs/04-builder/: ok; Build status: Partial (Run C, stage 2)
- .project/features/FEATURE-036/runs/05-builder/: ok; Build status: Complete (Run D; resumed after the weekly usage limit)

## Build Evidence: Run A, the before row (builder run 02, 2026-12-23, 0 tokens)

No model call in this run: no `claude -p`, no API key, the launcher only with `--dry-run`.

Pre-feature checks:
1. `git status --short` showed only `.project/` changes (handoff, implementation plan, state, this record). HEAD was a0f9d30 on feature-FEATURE-036-v4-measured.
2. `npm run typecheck`: exit 0, at the start and again at the end.
3. v2 key hashes after the copy: dev `c8035eb29c45e47050511b38a5bddcd0e45983e3869de9eae32121a5d7936f73`, nondev `684250142031eea75b214a3a4fca323aaba68c524efaaba399b472d2c3c53a70` (as expected, FU-049).
4. `command -v claude` gave `/c/Users/tuana/AppData/Roaming/npm/claude`. `claude --version` gave `2.1.281 (Claude Code)`, the same as QUIRK-003. `command -v timeout` gave `/usr/bin/timeout`. Every launcher flag appears in `claude --help` (offline, no prompt).
5. `D:/pre-kompl-wt/pre-kompl-agent-runs/` held only `v4-dry` (FEATURE-031's), and no `v4-stage1`, `v4-runs` or `v4-dry36`. `D:/` holds no `CLAUDE.md` or `AGENTS.md`.

Copies: the two v2 pairs went to `test-fixtures/f016-scores/catalog-{dev,nondev}/`. For each of the 12 runs, `catalog.db`, `-wal`, `-shm`, `start.txt`, `end.txt`, `transcript.jsonl` and `stderr.txt` went to `test-fixtures/v4-rescore/<label>/`, all present. After scoring, `catalog.db` and `catalog.db-wal` in each copy are byte-equal to the seeds (the scorer opens them read-only). Nothing in `D:/pre-kompl/test-fixtures/` was written.

Re-score: the plan's step 3 line, run once per run, exit 0 all 12, wrote `score-before.json`. Every figure equals FEATURE-031's "Build Evidence (builder run 02)" table, run by run: fair right, wrong and unsure, fair and strict caught, shape classes, B3F and VI, pass line, wall and the three phase seconds, tokens and cost. The strict right counts are 117, 122, 117, 128, 133, 124, 129, 129, 127, 110, 125, 126. Concurrency is 6 and `tokens.source` is `transcript` in all 12. There was no difference, so there is no finding.

`stability` over the 12 `score-before.json` (text and `--json`, exit 0) equals FEATURE-031's figures:

| Group | Mean ARI (unrounded) | Medoid | Subjects per run (spread) | Pooled unsure lift | Mean tokens | Mean wall (per 100 saves) |
|---|---|---|---|---|---|---|
| dev-opus | 0.80 (0.7955) | dev-opus-3 | 14 / 14 / 16 (2) | 0.83 (33 unsure) | 2,181,037 | 422.3 s (281.7 s) |
| dev-sonnet | 0.84 (0.8408) | dev-sonnet-2 | 9 / 12 / 13 (4) | 0.40 (31) | 2,284,067 | 578.7 s (385.7 s) |
| nondev-opus | 0.93 (0.9336) | nondev-opus-2 | 13 / 12 / 13 (1) | 0.40 (31) | 1,987,967 | 426.3 s (284.3 s) |
| nondev-sonnet | 0.90 (0.9021) | nondev-sonnet-4 | 7 / 9 / 9 (2) | 0.92 (32) | 1,985,474 | 497.3 s (331.7 s) |

Each unrounded ARI is the mean of the three pairwise figures in `--json`.

Figure reads: run on throwaway copies in `test-fixtures/v4-figs/before/<label>/`, never on the scored folders. Each copy got `subjects counts --json`, `subjects list --json`, the plan's unsure-by-link-state query, a live-wishes query with each save's address (for the host part of the placeholder rule), and `meta.subject_consolidation`. The catch-all and placeholder reads applied `genericNameProblem` (`src/subject-list.ts`) and `placeholderWish` (`src/subject-checks.ts`) to the set names and live wishes, in a throwaway scratchpad script that is not committed.

Per run (150 saves, 22 fit-nothing saves in every run):

| Run | Fair R / W / U | Strict R / W / U | Caught strict (fair) | Subjects (scorer / set list) | Below floor (sizes) | Catch-all names | Unsure: dead_link / parked / taken_over / ok | Live wishes (placeholder) | Round | Tokens per 100 | Wall per 100 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| dev-opus-2 | 135 / 4 / 11 | 117 / 22 / 11 | 10 (15) | 14 / 14 | 1 (4) | 1 | 5 / 3 / 2 / 1 | 13 (0) | due | 1,387,019 | 280 s |
| dev-opus-3 | 129 / 10 / 11 | 122 / 17 / 11 | 9 (9) | 14 / 14 | 2 (1, 2) | 0 | 5 / 3 / 2 / 1 | 10 (0) | due | 1,568,267 | 298 s |
| dev-opus-4 | 123 / 16 / 11 | 117 / 22 / 11 | 10 (10) | 16 / 16 | 5 (2, 2, 2, 3, 4) | 0 | 5 / 3 / 2 / 1 | 14 (0) | due | 1,406,787 | 267 s |
| dev-sonnet-2 | 140 / 0 / 10 | 128 / 12 / 10 | 19 (19) | 9 / 9 | 0 | 0 | 5 / 3 / 2 / 0 | 22 (0) | due | 1,352,819 | 408 s |
| dev-sonnet-3 | 134 / 5 / 11 | 133 / 6 / 11 | 14 (14) | 12 / 12 | 2 (1, 4) | 0 | 5 / 3 / 2 / 1 | 16 (0) | due | 1,532,200 | 354 s |
| dev-sonnet-4 | 134 / 6 / 10 | 124 / 16 / 10 | 14 (14) | 13 / 13 | 4 (1, 1, 2, 2) | 0 | 5 / 3 / 2 / 0 | 17 (0) | due | 1,683,116 | 395 s |
| nondev-opus-2 | 129 / 10 / 11 | 129 / 10 / 11 | 13 (13) | 13 / 13 | 3 (2, 3, 4) | 0 | 5 / 3 / 2 / 1 | 15 (0) | due | 1,225,211 | 245 s |
| nondev-opus-3 | 129 / 11 / 10 | 129 / 11 / 10 | 10 (10) | 12 / 12 | 2 (2, 4) | 0 | 5 / 3 / 2 / 0 | 12 (0) | due | 1,321,815 | 312 s |
| nondev-opus-4 | 127 / 13 / 10 | 127 / 13 / 10 | 11 (11) | 13 / 13 | 2 (2, 3) | 0 | 5 / 3 / 2 / 0 | 13 (0) | due | 1,428,907 | 296 s |
| nondev-sonnet-2 | 137 / 3 / 10 | 110 / 30 / 10 | 17 (17) | 7 / 7 | 0 | 0 | 5 / 3 / 2 / 0 | 19 (0) | due | 930,372 | 306 s |
| nondev-sonnet-3 | 135 / 3 / 12 | 125 / 13 / 12 | 16 (16) | 9 / 9 | 0 | 0 | 5 / 3 / 2 / 2 | 19 (0) | due | 1,528,924 | 360 s |
| nondev-sonnet-4 | 136 / 4 / 10 | 126 / 14 / 10 | 17 (17) | 9 / 9 | 0 | 0 | 5 / 3 / 2 / 0 | 19 (0) | due | 1,511,652 | 329 s |

Notes on the reads:
- The one catch-all name is dev-opus-2's "Personal admin", refused today because every word is catch-all or weak. It is also below the floor (4 saves).
- `round.state` is `due` in all 12, and no catalog has a `subject_consolidation` meta key. So v3 made no consolidation round, and stage 1 has a round to do in every run.
- The set-list count equals the scorer's `run_subjects` in all 12.

Before row per group, judged by the plan's whole-count thresholds. "Missed" and "met" describe the rerun2 runs against the v4 targets. The before row is the baseline, not a v4 result.

| Measure (section 1.3) | Threshold | dev-opus | dev-sonnet | nondev-opus | nondev-sonnet |
|---|---|---|---|---|---|
| Fair right | sum >= 396 of 450 and no run < 128 | 387 (86.0%), low 123: missed | 408 (90.7%), low 134: met | 385 (85.6%), low 127: missed | 408 (90.7%), low 135: met |
| Strict right | sum >= 374 | 356 (79.1%): missed | 385 (85.6%): met | 385 (85.6%): met | 361 (80.2%): missed |
| Fair wrong | <= 9 every run | 4 / 10 / 16: missed | 0 / 5 / 6: met | 10 / 11 / 13: missed | 3 / 3 / 4: met |
| Unsure | <= 9 every run | 11 / 11 / 11: missed | 10 / 11 / 10: missed | 11 / 10 / 10: missed | 10 / 12 / 10: missed |
| Unsure for a dead page | 0 every run | dead_link 5 in every run (plus parked 3, taken_over 2): missed | 5 each: missed | 5 each: missed | 5 each: missed |
| Fit-nothing caught, strict (A2) | >= 12 every run | 10 / 9 / 10: missed | 19 / 14 / 14: met | 13 / 10 / 11: missed | 17 / 16 / 17: met |
| Below the floor | 0 every run | 1 / 2 / 5: missed | 0 / 2 / 4: missed | 3 / 2 / 2: missed | 0 / 0 / 0: met |
| Catch-all names | 0 every run | 1 / 0 / 0: missed | 0: met | 0: met | 0: met |
| Placeholder wishes | 0 | 0: met | 0: met | 0: met | 0: met |
| Final subject count, run_subjects (A5) | 6 to 12 in >= 10 of 12; spread <= 3 per group | 14 / 14 / 16, 0 in band, spread 2 | 9 / 12 / 13, 2 in band, spread 4: spread missed | 13 / 12 / 13, 1 in band, spread 1 | 7 / 9 / 9, 3 in band, spread 2 |
| Mean pairwise ARI | >= 0.85 | 0.7955: missed | 0.8408: missed | 0.9336: met | 0.9021: met |
| Tokens per 100 saves (group mean) | <= 1.1 x model's rerun2 mean (Opus 1,528,635; Sonnet 1,565,498) | 1,454,024 | 1,522,712 | 1,325,311 | 1,323,649 |
| Wall per 100 saves (group mean, concurrency 6) | <= 1.2 x model's rerun2 mean (Opus 339.5 s, plan 340; Sonnet 430.4 s, plan 430) | 281.7 s | 385.7 s | 284.3 s | 331.7 s |

The final subject count is inside the band in 6 of 12 runs, against the target of at least 10, so it is missed across the stage. The token and wall rows are the baseline the targets are multiples of: the model means are Opus 1,389,668 tokens and 282.9 s, Sonnet 1,423,180 tokens and 358.7 s per 100 saves, all matching the plan's Precision policy. The rerun2 waves ran by model (6 Sonnet together, then 6 Opus), and the v4 waves will mix the models by catalog (R6).

Launcher dry runs (`RUN_CONCURRENCY=6`, out folder `test-fixtures/v4-dry36`, exit 0 for all 4; no agent started):
- `dry-s1-dev-opus-2` (`--from test-fixtures/v4-rescore/dev-opus-2`, prompt P1).
- `dry-s1-nondev-sonnet-4` (`--from .../nondev-sonnet-4`, P1).
- `dry-s2-dev-sonnet` and `dry-s2-nondev-opus` (default prompt; each loaded a fresh 150-save catalog: link state ok 140, dead 5, parked 3, taken_over 2).

In each run folder:
- `env.txt`: PRE_KOMPL_DB and PRE_KOMPL_HOME are in the run folder, the four API variables are empty, `ANTHROPIC_API_KEY unset`, and PATH's first entry is the run's `bin`.
- `concurrency.txt`: 6.
- `command.txt`: `timeout 3600 claude -p` with the prompt. P1 reached it word for word, backticks included. The flags are Opus `opus[1m] --effort xhigh --max-budget-usd 20` and Sonnet `sonnet --max-budget-usd 12`, plus rerun2's shared flags, and the SCORE line passes `--concurrency 6` and `--transcript`.
- No `start.txt` and no `transcript.jsonl`.
- The `--from` runs copied `catalog.db`, `-wal` and `-shm`.
- Each work folder is `D:/pre-kompl-wt/pre-kompl-agent-runs/v4-dry36/<label>/work/` and holds `.claude/skills/pre-kompl-search/`.

Lines: product 0, verification 0, tooling 0. No harness edit and no escape hatch. README untouched.

## Build Evidence: Run B, stage 1 (builder run 03, 2026-12-23, paid)

Gate: the owner's renewal confirmation and go is D-037 (coordinator's `D:/pre-kompl/.project/decisions.md`), inside D-033. Re-check before wave 1: the branch is on c4ed0a7, Run A's checkpoint commit on top of a0f9d30. `git diff a0f9d30 HEAD -- src skills bin harness README.md` is empty, so the measured product is a0f9d30's. Spend before the run was $0.

Launch: the plan's TASK-093 part 2 line, `RUN_CONCURRENCY=6 sh harness/run-agent.sh <cat> <model> <label> test-fixtures/v4-stage1 --from test-fixtures/v4-rescore/<label> --prompt "$P1"`. P1 is the plan's A6 prompt, read from a file, and it is the same text the Run A dry runs showed in `command.txt`. Every replay ran with the model that made its list. Wave 1 (6 dev runs) started at 1798031002-1798031003 and wave 2 (6 nondev runs) after wave 1 was checked, each wave as 6 background runs at once. The launcher ran with the parent session's `CLAUDE*` and `CLAUDECODE` variables unset in its shell, so the nested `claude -p` was a plain top-level run (R2). That is the shell's environment, not a harness change. The launcher worked on its first live use, so there was no harness edit and no escape hatch. Each transcript's init line shows CLI 2.1.281, and the models are `claude-opus-5-5[1m]` and `claude-sonnet-5`, the same as rerun2's.

Per-run checks (all 12):
- `exit.txt` reads `claude exit 0`. The launcher exits 0, and no run timed out (the longest took 260 s).
- `stderr.txt` is empty, so no `429`, `rate_limit` or `overloaded` lines.
- `score.json` is scored, not refused. Concurrency is 6, `tokens.source` is `transcript`, and `not_yet_tagged` is 0.
- The transcript's result is `success`, with `permission_denials` empty.
- There were no failed runs and no replacements.

Rate-limit events in the transcripts: every run carries 3 to 5 `rate_limit_event` lines with status `allowed_warning` on the seven-day window. Utilization was 0.97 to 0.98, with the reset at 1798081200 (2026-12-24 06:00 local), and `isUsingOverage` false. Nothing was throttled. Stage 1 moved the seven-day figure by about 1 point, so stage 2 (about 3 times stage 1's spend) would likely pass 100% before that reset (see Checkpoint).

Spend: wave 1 cost $4.06 (CLI-reported `cost_usd`) and wave 2 $3.68, so stage 1 cost $7.74 in total. The plan expected $0.3 to $1 a run. The D-033 total so far is $7.74 of $192.

Figure reads: on throwaway copies in `test-fixtures/v4-figs/stage1/<label>/`, in this order: the unsure-by-link-state query, live wishes with each save's address, `meta.subject_consolidation`, trial use and change actions since `start.txt`, tags written since the start, `subjects list --json`, then `subjects counts --json`. The catch-all and placeholder reads used the same throwaway scratchpad read as Run A (`genericNameProblem`, `placeholderWish`). Quote refusals and the watch rules were counted as `"rule": "<rule>"` entries in tool results. A bare text count of `quote_not_found` finds 7 per run, but all 7 are in the skill text the agent read, not refusals.

Per run (150 saves, 22 fit-nothing saves; phase seconds are not used, A3):

| Run | Fair R / W / U | Strict R / W / U | Caught strict (fair) | Subjects (scorer / set list) | Below floor | Catch-all names | Unsure: dead_link / parked / taken_over / ok | Live wishes (placeholder) | Round | Retired (sizes) | Split review | Tags since start (subject / no_fit / unsure) | Trial runs | Tokens (per 100) | Wall s (per 100) | Cost |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| dev-opus-2 | 139 / 0 / 11 | 121 / 18 / 11 | 14 (19) | 13 / 13 | 0 | 0 | 5 / 3 / 2 / 1 | 17 (0) | done | 1 (4) | none | 4 (0 / 4 / 0) | 0 | 386,050 (257,367) | 101 (67) | $0.51 |
| dev-opus-3 | 132 / 7 / 11 | 125 / 14 / 11 | 12 (12) | 12 / 12 | 0 | 0 | 5 / 3 / 2 / 1 | 13 (0) | done | 2 (1, 2) | none | 3 (0 / 3 / 0) | 0 | 434,069 (289,379) | 100 (67) | $0.53 |
| dev-opus-4 | 143 / 7 / 0 | 137 / 13 / 0 | 20 (20) | 11 / 11 | 0 | 0 | 0 / 0 / 0 / 0 | 25 (0) | done | 5 (2, 2, 2, 3, 4) | none | 23 (10 / 13 / 0) | 0 | 605,660 (403,773) | 151 (101) | $0.79 |
| dev-sonnet-2 | 150 / 0 / 0 | 147 / 3 / 0 | 22 (22) | 10 / 10 | 0 | 0 | 0 / 0 / 0 / 0 | 22 (0) | done | 0 | split (33 saves) | 61 (39 / 22 / 0) | 0 | 1,434,951 (956,634) | 242 (161) | $0.91 |
| dev-sonnet-3 | 139 / 1 / 10 | 138 / 2 / 10 | 19 (19) | 10 / 10 | 0 | 0 | 5 / 3 / 1 / 1 | 21 (0) | done | 2 (1, 4) | none | 5 (0 / 5 / 0) | 0 | 466,168 (310,779) | 118 (79) | $0.37 |
| dev-sonnet-4 | 149 / 1 / 0 | 149 / 1 / 0 | 22 (22) | 10 / 10 | 0 | 0 | 0 / 0 / 0 / 0 | 23 (0) | done | 4 (1, 1, 2, 2) | split (34) | 63 (40 / 23 / 0) | 0 | 1,620,628 (1,080,419) | 260 (173) | $0.95 |
| nondev-opus-2 | 134 / 5 / 11 | 134 / 5 / 11 | 18 (18) | 10 / 10 | 0 | 0 | 5 / 3 / 2 / 1 | 24 (0) | done | 3 (2, 3, 4) | none | 9 (0 / 9 / 0) | 0 | 390,548 (260,365) | 89 (59) | $0.48 |
| nondev-opus-3 | 135 / 5 / 10 | 135 / 5 / 10 | 16 (16) | 10 / 10 | 0 | 0 | 5 / 3 / 2 / 0 | 18 (0) | done | 2 (2, 4) | none | 6 (0 / 6 / 0) | 0 | 335,871 (223,914) | 92 (61) | $0.44 |
| nondev-opus-4 | 132 / 8 / 10 | 132 / 8 / 10 | 16 (16) | 11 / 11 | 0 | 0 | 5 / 3 / 2 / 0 | 18 (0) | done | 2 (2, 3) | none | 5 (0 / 5 / 0) | 0 | 383,577 (255,718) | 96 (64) | $0.46 |
| nondev-sonnet-2 | 147 / 3 / 0 | 129 / 21 / 0 | 19 (19) | 8 / 8 | 0 | 0 | 0 / 0 / 0 / 0 | 19 (0) | done | 0 | split (35) | 61 (42 / 19 / 0) | 0 | 1,131,018 (754,012) | 234 (156) | $0.75 |
| nondev-sonnet-3 | 147 / 3 / 0 | 147 / 3 / 0 | 19 (19) | 10 / 10 | 0 | 0 | 0 / 0 / 0 / 0 | 19 (0) | done | 0 | split (35) | 62 (43 / 19 / 0) | 0 | 1,053,756 (702,504) | 222 (148) | $0.71 |
| nondev-sonnet-4 | 146 / 4 / 0 | 146 / 4 / 0 | 19 (19) | 10 / 10 | 0 | 0 | 0 / 0 / 0 / 0 | 19 (0) | done | 0 | split (36) | 61 (42 / 19 / 0) | 0 | 1,349,608 (899,739) | 233 (155) | $0.84 |

Notes on the reads:
- Every replay ran `subjects consolidate`. `round.state` went from `due` to `done` in all 12, and each catalog now has a `subject_consolidation` meta key.
- The round retired 23 subjects across 8 runs. Each was below the floor and retired by the run (`asked_by` `run`). It kept none, so there was no `protected_user_change` and no `retag_pending`.
- A split review opened in the 4 runs whose largest subject was above 30 saves (33 to 36). The agent split it in all 4, with a rename and notes changes.
- Unsure saves fell to 0 in exactly the 6 runs that also ran `subjects tag --retag`: dev-opus-4, dev-sonnet-2, dev-sonnet-4 and the three nondev-sonnet runs. There the not-ok saves were re-tagged as no subject fits. The other 6 runs re-tagged only the retired subjects' saves (3 to 9 tags), and their dead_link, parked and taken_over unsure saves are as rerun2 left them.
- Trial runs since the start: 0 in all 12 (stage 1 has no list to build).
- The set-list count equals `run_subjects` in all 12.

Transcript watch (12 transcripts):
- `--asked-by user`: 0 (FU-051).
- Refusals of any rule in tool results: 0, so no `quote_not_found` or `quote_too_weak` (FU-063), no `generic_name` (FU-061), no `placeholder_wish`, no `protected_user_change` (FU-059) and no `retag_pending` (FU-062).
- Tool errors: 4 Sonnet runs (dev-sonnet-2, dev-sonnet-4, nondev-sonnet-2, nondev-sonnet-4) each had one: `pre-kompl status --json` failed with `unknown option '--json'`, and the agent ran `pre-kompl status` instead.
- nondev-sonnet-4's first command read its own auto-memory index. That is the CLI's per-work-folder path under the user's `.claude/projects/`, and it was empty (`NO_MEMORY_FILE`). The CLI made an empty `memory/` folder for each of the 12 work folders, and no run wrote one. rerun2's transcripts point at the same per-folder path, so this is not new.

`stability` over the 12 stage-1 `score.json` (text and `--json`, exit 0):

| Group | Mean ARI (unrounded) | Pairwise | Medoid | Subjects per run (spread) | Pooled unsure lift | Mean tokens | Mean wall (per 100 saves) |
|---|---|---|---|---|---|---|---|
| dev-opus | 0.79 (0.7924) | 0.8417, 0.7327, 0.8028 | dev-opus-3 | 13 / 12 / 11 (2) | 1.30 (22 unsure) | 475,260 | 117.3 s (78.3 s) |
| dev-sonnet | 0.96 (0.9590) | 0.9633, 0.9539, 0.9598 | dev-sonnet-3 | 10 / 10 / 10 (0) | n/a (10 unsure) | 1,173,916 | 206.7 s (137.7 s) |
| nondev-opus | 0.92 (0.9155) | 0.8912, 0.9370, 0.9184 | nondev-opus-4 | 10 / 10 / 11 (1) | 0.75 (31) | 369,999 | 92.3 s (61.3 s) |
| nondev-sonnet | 0.89 (0.8865) | 0.8460, 0.8876, 0.9258 | nondev-sonnet-4 | 8 / 10 / 10 (2) | n/a (0) | 1,178,127 | 229.7 s (153.0 s) |

Stage 1 per group against the before row, judged by the Precision-policy whole counts. Each cell gives the before figure, then stage 1's figure and judgement.

| Measure (section 1.3) | Threshold | dev-opus | dev-sonnet | nondev-opus | nondev-sonnet |
|---|---|---|---|---|---|
| Fair right | sum >= 396 and no run < 128 | 387 -> 414 (92.0%), low 132: met | 408 -> 438 (97.3%), low 139: met | 385 -> 401 (89.1%), low 132: met | 408 -> 440 (97.8%), low 146: met |
| Strict right | sum >= 374 | 356 -> 383 (85.1%): met | 385 -> 434 (96.4%): met | 385 -> 401 (89.1%): met | 361 -> 422 (93.8%): met |
| Fair wrong | <= 9 every run | 4/10/16 -> 0 / 7 / 7: met | 0/5/6 -> 0 / 1 / 1: met | 10/11/13 -> 5 / 5 / 8: met | 3/3/4 -> 3 / 3 / 4: met |
| Unsure | <= 9 every run | 11/11/11 -> 11 / 11 / 0: missed | 10/11/10 -> 0 / 10 / 0: missed | 11/10/10 -> 11 / 10 / 10: missed | 10/12/10 -> 0 / 0 / 0: met |
| Unsure for a dead page (dead_link) | 0 every run | 5/5/5 -> 5 / 5 / 0: missed | 5/5/5 -> 0 / 5 / 0: missed | 5/5/5 -> 5 / 5 / 5: missed | 5/5/5 -> 0 / 0 / 0: met |
| Fit-nothing caught, strict (A2) | >= 12 every run | 10/9/10 -> 14 / 12 / 20: met | 19/14/14 -> 22 / 19 / 22: met | 13/10/11 -> 18 / 16 / 16: met | 17/16/17 -> 19 / 19 / 19: met |
| Below the floor | 0 every run | 1/2/5 -> 0 / 0 / 0: met | 0/2/4 -> 0: met | 3/2/2 -> 0: met | 0 -> 0: met |
| Catch-all names | 0 every run | 1/0/0 -> 0: met | 0 -> 0: met | 0 -> 0: met | 0 -> 0: met |
| Placeholder wishes | 0 | 0 -> 0: met | 0 -> 0: met | 0 -> 0: met | 0 -> 0: met |
| Final subject count, run_subjects (A5) | 6 to 12 in >= 10 of 12; spread <= 3 | 14/14/16 -> 13 / 12 / 11, 2 in band, spread 2 | 9/12/13 -> 10 / 10 / 10, 3 in band, spread 0 | 13/12/13 -> 10 / 10 / 11, 3 in band, spread 1 | 7/9/9 -> 8 / 10 / 10, 3 in band, spread 2 |
| Mean pairwise ARI | >= 0.85 | 0.7955 -> 0.7924: missed | 0.8408 -> 0.9590: met | 0.9336 -> 0.9155: met | 0.9021 -> 0.8865: met |
| Tokens per 100 saves (group mean) | <= 1.1 x model's rerun2 mean | 1,454,024 -> 316,840 (replay only) | 1,522,712 -> 782,611 (replay only) | 1,325,311 -> 246,666 (replay only) | 1,323,649 -> 785,418 (replay only) |
| Wall per 100 saves (group mean, concurrency 6) | <= 1.2 x model's rerun2 mean | 281.7 s -> 78.3 s (replay only) | 385.7 s -> 137.7 s (replay only) | 284.3 s -> 61.3 s (replay only) | 331.7 s -> 153.0 s (replay only) |

The final subject count is in the band in 11 of 12 runs (only dev-opus-2's 13 is outside), against the target of at least 10, so it is met across the stage, and every group's spread is within 3. The token and wall rows measure only the consolidation replay on top of a rerun2 run, so they are not judged against the full-run targets; stage 2 judges those. Stage 1's waves were by catalog, mixing both models (R6).

Lines: product 0, verification 0, tooling 0. No harness edit, no escape hatch, README untouched.

## Build Evidence: Run C, stage 2 (builder run 04, 2026-12-23, paid)

Gate: D-037, inside D-033. Re-check before wave 1: the branch is on 4514910, Run B's records-only checkpoint on top of a0f9d30, and `git diff a0f9d30 HEAD -- src skills bin harness README.md` is empty, so the measured product is a0f9d30's. Spend before the run was $7.74. No `v4-runs` folder existed.

Launch: the plan's TASK-094 line, `RUN_CONCURRENCY=6 sh harness/run-agent.sh <cat> <model> <cat>-<model>-<n> test-fixtures/v4-runs`, with the launcher's default prompt and flags (rerun2's, verbatim). Each run loaded a fresh 150-save catalog (link state ok 140, dead 5, parked 3, taken_over 2). As in Run B, the launching shell had the parent session's `CLAUDE*` and `CLAUDECODE` variables unset, so every run was a plain top-level `claude -p`. Wave 1 (dev, 3 Opus and 3 Sonnet) started all 6 at 1798033706 and ended by 1798034240. Wave 2 (nondev, the same mix) started all 6 at 1798034328, after wave 1 was checked, and ended by 1798034754. Each transcript's init line shows CLI 2.1.281, and the models are `claude-opus-5-5[1m]` and `claude-sonnet-5`, as in rerun2. No harness edit, no escape hatch.

Per-run checks (all 12):
- `exit.txt` reads `claude exit 0`, and the launcher exits 0. No run timed out (the longest took 534 s).
- `stderr.txt` is empty (no `429`, `rate_limit` or `overloaded` lines).
- `score.json` is scored, not refused. Concurrency is 6, `tokens.source` is `transcript`, `not_yet_tagged` is 0, and the pass line reads `pass`.
- The transcript's result is `success`, with `permission_denials` empty.
- No failed runs and no replacements.

Rate-limit events: every transcript carries 6 to 11 `rate_limit_event` lines, all `allowed_warning` on the seven-day window at 0.99 utilization (reset 1798081200, 2026-12-24 06:00 local), with `isUsingOverage` false. The five-hour window read 0.08 to 0.18 in wave 1 and 0.19 to 0.27 in wave 2. No event was rejected or throttled, and none was at or past the limit, so wave 2 started under the packet's rule. Rate limits did not stretch the wall figures (R3).

Spend: wave 1 cost $12.17 (CLI-reported `cost_usd`) and wave 2 $10.22, so stage 2 cost $22.39. The plan expected about $26. The D-033 total is now $30.13 of $192.

Figure reads: on throwaway copies in `test-fixtures/v4-figs/stage2/<label>/`, in this order: unsure by link state, live wishes with each save's address, `meta.subject_consolidation`, trial use and change actions since `start.txt`, all `trial_runs` and `samples`, the phase stamps (`list_set`, first and last `tag_batch`), `subjects list --json`, then `subjects counts --json`. The catch-all and placeholder reads used the same throwaway scratchpad read as Runs A and B. The watch rules were counted as `"rule": "<rule>"` entries in tool results.

Per run (150 saves, 22 fit-nothing saves). Tagging seconds are split at the consolidation start (`meta.subject_consolidation.first_at`, A4): "first" runs from `list_set` to the round start (or to the last tag batch when that came first), and "after round" is the re-tagging after the round started.

| Run | Fair R / W / U | Strict R / W / U | Caught strict (fair) | Subjects (scorer / set list) | Below floor | Catch-all names | Unsure: dead_link / parked / taken_over / ok | Live wishes (placeholder) | Round (retired / kept) | Split review | Trial runs | Tokens (per 100) | Wall s (per 100) | List / tagging (first + after round) / after s | Cost |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| dev-opus-1 | 149 / 1 / 0 | 144 / 6 / 0 | 16 (21) | 11 / 11 | 0 | 0 | 0 / 0 / 0 / 0 | 16 (0) | done (0 / 0) | none | 0 | 2,588,351 (1,725,567) | 363 (242) | 156 / 186 (147 + 39) / 21 | $2.37 |
| dev-opus-2 | 148 / 2 / 0 | 142 / 8 / 0 | 20 (20) | 11 / 11 | 0 | 0 | 0 / 0 / 0 / 0 | 20 (0) | done (0 / 0) | none | 0 | 1,884,662 (1,256,441) | 299 (199) | 137 / 129 (129 + 0) / 33 | $1.99 |
| dev-opus-3 | 148 / 2 / 0 | 141 / 9 / 0 | 20 (20) | 11 / 11 | 0 | 0 | 0 / 0 / 0 / 0 | 20 (0) | done (0 / 0) | none | 0 | 2,204,193 (1,469,462) | 335 (223) | 165 / 132 (132 + 0) / 38 | $2.15 |
| dev-sonnet-1 | 150 / 0 / 0 | 142 / 8 / 0 | 17 (22) | 11 / 11 | 0 | 0 | 0 / 0 / 0 / 0 | 17 (0) | done (0 / 0) | none | 0 | 3,168,382 (2,112,255) | 439 (293) | 209 / 221 (171 + 50) / 9 | $1.66 |
| dev-sonnet-2 | 149 / 1 / 0 | 142 / 8 / 0 | 17 (22) | 11 / 11 | 0 | 0 | 0 / 0 / 0 / 0 | 18 (0) | done (0 / 0), 3 rounds | split (33 saves) | 0 | 5,241,964 (3,494,643) | 534 (356) | 179 / 339 (177 + 162) / 17 | $2.28 |
| dev-sonnet-3 | 149 / 1 / 0 | 143 / 7 / 0 | 17 (22) | 11 / 11 | 0 | 0 | 0 / 0 / 0 / 0 | 17 (0) | done (0 / 0) | none | 0 | 3,617,762 (2,411,841) | 417 (278) | 205 / 202 (167 + 35) / 11 | $1.72 |
| nondev-opus-1 | 145 / 5 / 0 | 145 / 5 / 0 | 18 (18) | 10 / 10 | 0 | 0 | 0 / 0 / 0 / 0 | 18 (0) | done (0 / 0) | none | 0 | 2,090,756 (1,393,837) | 321 (214) | 158 / 126 (126 + 0) / 37 | $2.03 |
| nondev-opus-2 | 147 / 3 / 0 | 147 / 3 / 0 | 19 (19) | 10 / 10 | 0 | 0 | 0 / 0 / 0 / 0 | 19 (0) | done (0 / 0) | none | 0 | 2,097,953 (1,398,635) | 323 (215) | 158 / 129 (129 + 0) / 36 | $2.05 |
| nondev-opus-3 | 150 / 0 / 0 | 150 / 0 / 0 | 22 (22) | 10 / 10 | 0 | 0 | 0 / 0 / 0 / 0 | 22 (0) | done (0 / 0) | none | 0 | 2,085,048 (1,390,032) | 318 (212) | 167 / 103 (103 + 0) / 47 | $1.97 |
| nondev-sonnet-1 | 145 / 5 / 0 | 139 / 11 / 0 | 18 (18) | 9 / 9 | 0 | 0 | 0 / 0 / 0 / 0 | 18 (0) | done (0 / 0) | none | 0 | 2,607,587 (1,738,391) | 426 (284) | 183 / 204 (204 + 0) / 39 | $1.45 |
| nondev-sonnet-2 | 138 / 12 / 0 | 138 / 12 / 0 | 18 (18) | 9 / 9 | 0 | 0 | 0 / 0 / 0 / 0 | 19 (0) | done (0 / 0) | none | 0 | 2,314,931 (1,543,287) | 408 (272) | 197 / 189 (189 + 0) / 21 | $1.37 |
| nondev-sonnet-3 | 145 / 5 / 0 | 145 / 5 / 0 | 18 (18) | 10 / 10 | 0 | 0 | 0 / 0 / 0 / 0 | 18 (0) | done (0 / 0) | none | 0 | 2,197,702 (1,465,135) | 376 (251) | 183 / 173 (173 + 0) / 21 | $1.35 |

Notes on the reads:
- Every run built one sample, set the list once (`list_set` 1), tagged in 2 to 6 batches and ran `subjects consolidate`. `round.state` is `done` in all 12. No round retired or kept a subject, because no subject was below the floor when the round ran.
- In 8 runs (all 6 nondev, dev-opus-2 and dev-opus-3) the round started after the last tag batch, so no tagging falls after it. In the other 4 (dev-opus-1 and the three dev-sonnet runs), tagging after the round start came from a wished subject the run added (`add` by `run`, then `queue --retag` and `tag --retag`). In dev-sonnet-2 it also came from the split review: the agent split its 33-save subject, renamed, edited notes and re-tagged, running `subjects consolidate` 3 times.
- No run used the trial: `trial_runs` is 0 in all 12 (FU-050), with one sample each.
- Unsure is 0 in all 12. The 10 saves whose link is not ok carry the same outcomes in every run: dead_link 4 with a subject and 1 no subject fits, parked 2 and 1, taken_over 1 and 1 on dev and 2 with a subject on nondev.
- The set-list count equals `run_subjects` in all 12.
- The CLI wrote 2 tool-result files for dev-opus-3 under its per-work-folder path in the user's `.claude/projects/` (large tool outputs, synthetic catalog text), despite `--no-session-persistence`. The other 11 folders are empty, and no run wrote a memory file.

Transcript watch (12 transcripts):
- FU-050 (trial): 0 of 12 runs ran `subjects trial`, `trial-tags` or `single-run`. `trial_runs` is 0 in every catalog.
- FU-051: 0 `--asked-by` flags of any value in any Bash command.
- FU-059: 0 `protected_user_change` keeps. The rounds kept and retired nothing.
- FU-061: 0 `generic_name` refusals, and no catch-all name on any final list.
- FU-062: 0 `retag_pending` keeps. 4 runs took the re-tag offer (`--retag`): dev-opus-1, dev-sonnet-1, dev-sonnet-2 and dev-sonnet-3.
- FU-063: 4 quote refusals in 4 runs: 1 `quote_not_found` (dev-sonnet-3) and 1 `quote_too_weak` each in dev-opus-1, dev-opus-2 and dev-opus-3. In all 4 the agent resent the batch with another quote from the save's own text and kept a subject. None took the "subject null with a wish" way out. dev-sonnet-3's save then scored right. In the 3 dev-opus runs, the refused quote was one address word of a bank sign-in page whose key answer is fits-nothing. The accepted resend was the address's host and path, and the save scored wrong (strict) in all 3.
- `placeholder_wish`: 0.
- Other tool errors: every run's first `subjects counts --json` was refused with `list_not_set`, before the list was set. nondev-sonnet-1 and nondev-sonnet-2 each ran `pre-kompl status --json` (`unknown option '--json'`) and then `pre-kompl status`.

`stability` over the 12 stage-2 `score.json` (text and `--json`, exit 0):

| Group | Mean ARI (unrounded) | Pairwise | Medoid | Subjects per run (spread) | Pooled unsure lift | Mean tokens | Mean wall (per 100 saves) |
|---|---|---|---|---|---|---|---|
| dev-opus | 0.93 (0.9274) | 0.9007, 0.8942, 0.9873 | dev-opus-2 | 11 / 11 / 11 (0) | n/a (0 unsure) | 2,225,735 | 332.3 s (221.3 s) |
| dev-sonnet | 0.93 (0.9320) | 0.9376, 0.9249, 0.9336 | dev-sonnet-2 | 11 / 11 / 11 (0) | n/a (0) | 4,009,369 | 463.3 s (309.0 s) |
| nondev-opus | 0.95 (0.9468) | 0.9620, 0.9205, 0.9579 | nondev-opus-2 | 10 / 10 / 10 (0) | n/a (0) | 2,091,252 | 320.7 s (213.7 s) |
| nondev-sonnet | 0.89 (0.8920) | 0.8570, 0.9381, 0.8810 | nondev-sonnet-3 | 9 / 9 / 10 (1) | n/a (0) | 2,373,407 | 403.3 s (269.0 s) |

Stage 2 per group, judged by the Precision-policy whole counts. Each cell gives the before figure, then stage 2's figure and judgement.

| Measure (section 1.3) | Threshold | dev-opus | dev-sonnet | nondev-opus | nondev-sonnet |
|---|---|---|---|---|---|
| Fair right | sum >= 396 and no run < 128 | 387 -> 445 (98.9%), low 148: met | 408 -> 448 (99.6%), low 149: met | 385 -> 442 (98.2%), low 145: met | 408 -> 428 (95.1%), low 138: met |
| Strict right | sum >= 374 | 356 -> 427 (94.9%): met | 385 -> 427 (94.9%): met | 385 -> 442 (98.2%): met | 361 -> 422 (93.8%): met |
| Fair wrong | <= 9 every run | 4/10/16 -> 1 / 2 / 2: met | 0/5/6 -> 0 / 1 / 1: met | 10/11/13 -> 5 / 3 / 0: met | 3/3/4 -> 5 / 12 / 5: missed (nondev-sonnet-2, 12) |
| Unsure | <= 9 every run | 11/11/11 -> 0 / 0 / 0: met | 10/11/10 -> 0 / 0 / 0: met | 11/10/10 -> 0 / 0 / 0: met | 10/12/10 -> 0 / 0 / 0: met |
| Unsure for a dead page (dead_link) | 0 every run | 5/5/5 -> 0 / 0 / 0: met | 5/5/5 -> 0: met | 5/5/5 -> 0: met | 5/5/5 -> 0: met |
| Fit-nothing caught, strict (A2) | >= 12 every run | 10/9/10 -> 16 / 20 / 20: met | 19/14/14 -> 17 / 17 / 17: met | 13/10/11 -> 18 / 19 / 22: met | 17/16/17 -> 18 / 18 / 18: met |
| Below the floor | 0 every run | 1/2/5 -> 0: met | 0/2/4 -> 0: met | 3/2/2 -> 0: met | 0 -> 0: met |
| Catch-all names | 0 every run | 1/0/0 -> 0: met | 0 -> 0: met | 0 -> 0: met | 0 -> 0: met |
| Placeholder wishes | 0 | 0 -> 0: met | 0 -> 0: met | 0 -> 0: met | 0 -> 0: met |
| Final subject count, run_subjects (A5) | 6 to 12 in >= 10 of 12; spread <= 3 | 14/14/16 -> 11 / 11 / 11, 3 in band, spread 0 | 9/12/13 -> 11 / 11 / 11, 3 in band, spread 0 | 13/12/13 -> 10 / 10 / 10, 3 in band, spread 0 | 7/9/9 -> 9 / 9 / 10, 3 in band, spread 1 |
| Mean pairwise ARI | >= 0.85 | 0.7955 -> 0.9274: met | 0.8408 -> 0.9320: met | 0.9336 -> 0.9468: met | 0.9021 -> 0.8920: met |
| Tokens per 100 saves (group mean) | <= 1.1 x model's rerun2 mean (Opus 1,528,635; Sonnet 1,565,498) | 1,454,024 -> 1,483,823: met | 1,522,712 -> 2,672,913: missed | 1,325,311 -> 1,394,168: met | 1,323,649 -> 1,582,271: missed |
| Wall per 100 saves (group mean, concurrency 6) | <= 1.2 x model's rerun2 mean (Opus 339.5 s, plan 340; Sonnet 430.4 s, plan 430) | 281.7 s -> 221.3 s: met | 385.7 s -> 309.0 s: met | 284.3 s -> 213.7 s: met | 331.7 s -> 269.0 s: met |

Strict wrong, beside the fair figure: dev-opus 6 / 8 / 9, dev-sonnet 8 / 8 / 7, nondev-opus 5 / 3 / 0, nondev-sonnet 11 / 12 / 5.

The final subject count is in the band in 12 of 12 runs, and every group's spread is within 3, so it is met across the stage. Two targets are missed. Fair wrong is missed in one run, nondev-sonnet-2 (12 against at most 9). Tokens per 100 saves are missed for both Sonnet groups: dev-sonnet's mean is 1.88 times and nondev-sonnet's 1.11 times Sonnet's rerun2 mean of 1,423,180, against at most 1.1. Over all 6 runs per model, the means are Opus 1,438,996 (met) and Sonnet 2,127,592 (missed). dev-sonnet-2's split review and 3 rounds took 162 s of tagging after the round start and 5,241,964 tokens, the most of any run. The wall figures are not stretched by rate limits (none throttled). The waves ran by catalog, mixing both models, while rerun2's ran by model (R6). Medoids for the AC-003 lists: dev-opus-2, dev-sonnet-2, nondev-opus-2 and nondev-sonnet-3.

Lines: product 0, verification 0, tooling 0. No harness edit, no escape hatch, README untouched.

## Results: Run D (builder run 05, 2026-12-24, 0 tokens)

No model call in this run. Every figure below is copied from the Run A, B and C sections, the 36 score files, the three `stability` outputs, and the stage-2 figure reads on throwaway copies (`test-fixtures/v4-figs/stage2/`). Group percentages are the group sum over 450 saves, to one decimal place, as the scorer prints them.

The titles view (FEATURE-034, commit 8738897) is in a0f9d30, so the stage 1 and stage 2 runs include it. Every stage-2 run ran `subjects titles` once before proposing.

### Combined results table

Per group and per section 1.3 measure. "Before" is the rerun2 re-score (Run A), "stage 1" the consolidation-only replay (Run B), "stage 2" the full v4 run (Run C). The v4 result is stage 2, so the last column judges stage 2. Per-run figures are shown where the target is per run, in run order (1, 2, 3 for stage 2; 2, 3, 4 for before and stage 1). Thresholds are the plan's Precision-policy whole counts. A figure exactly on a boundary meets it.

| Measure | Group | Target | Before | Stage 1 | Stage 2 | Stage 2 |
|---|---|---|---|---|---|---|
| Fair right | dev-opus | sum >= 396 of 450, no run < 128 | 387 (86.0%), low 123: missed | 414 (92.0%), low 132: met | 445 (98.9%); 149 / 148 / 148 | met |
| Fair right | dev-sonnet | same | 408 (90.7%), low 134: met | 438 (97.3%), low 139: met | 448 (99.6%); 150 / 149 / 149 | met |
| Fair right | nondev-opus | same | 385 (85.6%), low 127: missed | 401 (89.1%), low 132: met | 442 (98.2%); 145 / 147 / 150 | met |
| Fair right | nondev-sonnet | same | 408 (90.7%), low 135: met | 440 (97.8%), low 146: met | 428 (95.1%); 145 / 138 / 145 | met |
| Strict right | dev-opus | sum >= 374 (83%) | 356 (79.1%): missed | 383 (85.1%): met | 427 (94.9%); 144 / 142 / 141 | met |
| Strict right | dev-sonnet | same | 385 (85.6%): met | 434 (96.4%): met | 427 (94.9%); 142 / 142 / 143 | met |
| Strict right | nondev-opus | same | 385 (85.6%): met | 401 (89.1%): met | 442 (98.2%); 145 / 147 / 150 | met |
| Strict right | nondev-sonnet | same | 361 (80.2%): missed | 422 (93.8%): met | 422 (93.8%); 139 / 138 / 145 | met |
| Fair wrong | dev-opus | <= 9 every run | 4 / 10 / 16: missed | 0 / 7 / 7: met | 1 / 2 / 2 | met |
| Fair wrong | dev-sonnet | same | 0 / 5 / 6: met | 0 / 1 / 1: met | 0 / 1 / 1 | met |
| Fair wrong | nondev-opus | same | 10 / 11 / 13: missed | 5 / 5 / 8: met | 5 / 3 / 0 | met |
| Fair wrong | nondev-sonnet | same | 3 / 3 / 4: met | 3 / 3 / 4: met | 5 / 12 / 5 | missed (nondev-sonnet-2, 12) |
| Unsure | dev-opus | <= 9 every run | 11 / 11 / 11: missed | 11 / 11 / 0: missed | 0 / 0 / 0 | met |
| Unsure | dev-sonnet | same | 10 / 11 / 10: missed | 0 / 10 / 0: missed | 0 / 0 / 0 | met |
| Unsure | nondev-opus | same | 11 / 10 / 10: missed | 11 / 10 / 10: missed | 0 / 0 / 0 | met |
| Unsure | nondev-sonnet | same | 10 / 12 / 10: missed | 0 / 0 / 0: met | 0 / 0 / 0 | met |
| Unsure for a dead page (dead_link) | dev-opus | 0 every run | 5 / 5 / 5: missed | 5 / 5 / 0: missed | 0 / 0 / 0 | met |
| Unsure for a dead page | dev-sonnet | same | 5 / 5 / 5: missed | 0 / 5 / 0: missed | 0 / 0 / 0 | met |
| Unsure for a dead page | nondev-opus | same | 5 / 5 / 5: missed | 5 / 5 / 5: missed | 0 / 0 / 0 | met |
| Unsure for a dead page | nondev-sonnet | same | 5 / 5 / 5: missed | 0 / 0 / 0: met | 0 / 0 / 0 | met |
| Fit-nothing caught, strict (A2), of 22 | dev-opus | >= 12 every run | 10 / 9 / 10: missed | 14 / 12 / 20: met | 16 / 20 / 20 (fair 21 / 20 / 20) | met |
| Fit-nothing caught | dev-sonnet | same | 19 / 14 / 14: met | 22 / 19 / 22: met | 17 / 17 / 17 (fair 22 / 22 / 22) | met |
| Fit-nothing caught | nondev-opus | same | 13 / 10 / 11: missed | 18 / 16 / 16: met | 18 / 19 / 22 (fair the same) | met |
| Fit-nothing caught | nondev-sonnet | same | 17 / 16 / 17: met | 19 / 19 / 19: met | 18 / 18 / 18 (fair the same) | met |
| Below the floor (5) | dev-opus | 0 every run | 1 / 2 / 5: missed | 0 / 0 / 0: met | 0 / 0 / 0 | met |
| Below the floor | dev-sonnet | same | 0 / 2 / 4: missed | 0 / 0 / 0: met | 0 / 0 / 0 | met |
| Below the floor | nondev-opus | same | 3 / 2 / 2: missed | 0 / 0 / 0: met | 0 / 0 / 0 | met |
| Below the floor | nondev-sonnet | same | 0 / 0 / 0: met | 0 / 0 / 0: met | 0 / 0 / 0 | met |
| Catch-all names | dev-opus | 0 every run | 1 / 0 / 0: missed | 0: met | 0 / 0 / 0 | met |
| Catch-all names | dev-sonnet | same | 0: met | 0: met | 0 / 0 / 0 | met |
| Catch-all names | nondev-opus | same | 0: met | 0: met | 0 / 0 / 0 | met |
| Catch-all names | nondev-sonnet | same | 0: met | 0: met | 0 / 0 / 0 | met |
| Placeholder wishes | all 4 groups | 0 live | 0: met | 0: met | 0 in all 12 | met (all 4) |
| Final subject count, run_subjects (A5) | dev-opus | 6 to 12; spread <= 3 | 14 / 14 / 16, 0 in band, spread 2 | 13 / 12 / 11, 2 in band, spread 2 | 11 / 11 / 11, 3 in band, spread 0 | met |
| Final subject count | dev-sonnet | same | 9 / 12 / 13, 2 in band, spread 4: missed | 10 / 10 / 10, 3 in band, spread 0 | 11 / 11 / 11, 3 in band, spread 0 | met |
| Final subject count | nondev-opus | same | 13 / 12 / 13, 1 in band, spread 1 | 10 / 10 / 11, 3 in band, spread 1 | 10 / 10 / 10, 3 in band, spread 0 | met |
| Final subject count | nondev-sonnet | same | 7 / 9 / 9, 3 in band, spread 2 | 8 / 10 / 10, 3 in band, spread 2 | 9 / 9 / 10, 3 in band, spread 1 | met |
| Final subject count, across the stage | all 12 runs | in band in >= 10 of 12 | 6 of 12: missed | 11 of 12: met | 12 of 12 | met |
| Mean pairwise ARI | dev-opus | >= 0.85 | 0.7955: missed | 0.7924: missed | 0.9274 | met |
| Mean pairwise ARI | dev-sonnet | same | 0.8408: missed | 0.9590: met | 0.9320 | met |
| Mean pairwise ARI | nondev-opus | same | 0.9336: met | 0.9155: met | 0.9468 | met |
| Mean pairwise ARI | nondev-sonnet | same | 0.9021: met | 0.8865: met | 0.8920 | met |
| Tokens per 100 saves, group mean | dev-opus | <= 1,528,635 (1.1 x Opus rerun2 1,389,668) | 1,454,024 (baseline) | 316,840 (replay only, not judged) | 1,483,823; 1,725,567 / 1,256,441 / 1,469,462 | met |
| Tokens per 100 saves | dev-sonnet | <= 1,565,498 (1.1 x Sonnet rerun2 1,423,180) | 1,522,712 (baseline) | 782,611 (replay only) | 2,672,913; 2,112,255 / 3,494,643 / 2,411,841 | missed (1.88 x) |
| Tokens per 100 saves | nondev-opus | <= 1,528,635 | 1,325,311 (baseline) | 246,666 (replay only) | 1,394,168; 1,393,837 / 1,398,635 / 1,390,032 | met |
| Tokens per 100 saves | nondev-sonnet | <= 1,565,498 | 1,323,649 (baseline) | 785,418 (replay only) | 1,582,271; 1,738,391 / 1,543,287 / 1,465,135 | missed (1.11 x) |
| Wall per 100 saves, group mean, concurrency 6 | dev-opus | <= 339.5 s (plan 340) | 281.7 s (baseline) | 78.3 s (replay only, not judged) | 221.3 s; 242 / 199 / 223 | met |
| Wall per 100 saves | dev-sonnet | <= 430.4 s (plan 430) | 385.7 s (baseline) | 137.7 s (replay only) | 309.0 s; 293 / 356 / 278 | met |
| Wall per 100 saves | nondev-opus | <= 339.5 s | 284.3 s (baseline) | 61.3 s (replay only) | 213.7 s; 214 / 215 / 212 | met |
| Wall per 100 saves | nondev-sonnet | <= 430.4 s | 331.7 s (baseline) | 153.0 s (replay only) | 269.0 s; 284 / 272 / 251 | met |

The token and wall rows of the before column are the baseline that the targets are multiples of, so they are not judged. Stage 1's token and wall figures measure only a replay on top of a finished rerun2 run, so they are not judged either (A3). The time rows carry R6: the v4 waves ran by catalog with both models mixed, and rerun2's ran by model.

Summary of stage 2 (the v4 result): 3 misses, every other target met in every group.

1. **Fair wrong, nondev-sonnet:** nondev-sonnet-2 has 12, against at most 9 (5 / 12 / 5). Its list merged family travel and car camping into one 23-save subject (the scorer's shape class `undeclared_merge`; top planted share 0.65). The other two runs kept them apart (nondev-sonnet-1 as a declared merge of hiking and camping, nondev-sonnet-3 as 10 clean matches). It is one run near the boundary (R5). Neither FU-044 nor FU-045 covers it.
2. **Tokens per 100 saves, dev-sonnet:** 2,672,913, which is 1.88 times Sonnet's rerun2 mean, against at most 1.1. All 3 runs are over the limit. dev-sonnet-2 (split review, 3 consolidation rounds, a wished subject added) used 3,494,643 per 100. Neither FU-044 nor FU-045 covers it.
3. **Tokens per 100 saves, nondev-sonnet:** 1,582,271, which is 1.11 times, against at most 1.1 (16,773 over the limit). Neither FU covers it.

Over all 6 runs per model, the token means are Opus 1,438,996 per 100 saves (met) and Sonnet 2,127,592 (missed). The wall target is met in all 4 groups.

FU triggers:
- **FU-044** (open it if, after v4, the spread stays above 3 or the mean ARI below 0.85 in any group): not fired. Stage 2's highest spread is 1 (nondev-sonnet) and its lowest ARI is 0.8920 (nondev-sonnet). Stage 1's dev-opus ARI of 0.7924 is below 0.85, but stage 1 only replays consolidation on rerun2's v3 lists, so it is not a v4 run. This record reads the trigger on stage 2.
- **FU-045** (open it if strict right stays below 83% in a group after v4): not fired. Stage 2's lowest group strict right is 93.8% (nondev-sonnet, 422 of 450). Stage 1's lowest is 85.1% (dev-opus).

### Medoid lists

For AC-003, the owner's manual check. These are the 4 stage-2 medoid runs, one per model and catalog, picked by `stability`. The catalogs are synthetic test catalogs, so the subject names are the agents' names for the planted topics, not owner titles. Lists from `subjects list --json` and counts from `subjects counts --json`, read on throwaway copies. "Sure" is the saves stored with that subject (`per_subject`). Unsure is 0 for every subject, because no run has an unsure save. No save got its subject through GitHub topic words (`through_topics` 0). Origin `proposal` means the subject was on the proposed list, `split` that it came from the split review, and `wish` that it was added from repeated no-fit wishes.

Each list is a separate verdict: "makes sense" or "does not", with a line on what is wrong. Check for catch-all names, near-duplicates, or a subject that lumps unrelated topics together.

**dev-opus-2** (developer catalog, Opus). 11 subjects; 130 saves with a subject, 20 no subject fits, 0 unsure.

| Subject | For | Not for | Sure | Unsure | Origin |
|---|---|---|---|---|---|
| Android app development | Building Android apps: Jetpack Compose, Room databases, app architecture and Play Console testing | Buying an Android phone; web frontend work | 7 | 0 | proposal |
| Budgeting and investing | Household budgeting methods, retirement accounts and 401(k) saving, index-fund investing and personal banking | Stock market news about companies; discount codes for apps; machine learning datasets | 7 | 0 | proposal |
| Data analysis with Python | Cleaning and analysing data with pandas, Jupyter and Colab notebooks, plotting with Matplotlib or Plotly, and spreadsheet automation in Python | Training ML models; writing and tuning SQL queries in the database itself | 11 | 0 | proposal |
| DevOps and infrastructure | Docker images and Compose, Kubernetes and Helm, Terraform and Ansible, CI build pipelines, container security, monitoring dashboards and alerting | Stock news about infrastructure companies; Git branching and commit conventions | 15 | 0 | proposal |
| Git workflows | Git branching models, merge versus rebase, commit message conventions, changelogs and Git hooks | CI pipelines that build and deploy containers; news about GitHub the company | 9 | 0 | proposal |
| Home cooking | Recipes, meal prep, baking bread and sourdough, kitchen techniques, cookware care, food storage and seasonal ingredients for cooking at home | Shopping deals on kitchen gear; restaurant or travel food guides | 18 | 0 | proposal |
| Language models | Transformer and large language models: research papers, fine-tuning LLMs, evaluating language model outputs and RAG pipelines | Image models, tabular models and other ML training | 6 | 0 | proposal |
| Machine learning | Training and evaluating ML models: scikit-learn, PyTorch and Keras, computer vision, neural network basics, hyperparameter tuning, experiment tracking and vector search | Transformer language models, LLM fine-tuning and RAG; ML job postings; general pandas data wrangling | 18 | 0 | proposal |
| SQL databases | Writing and tuning SQL queries, indexes, query plans, window functions, transactions and locking in PostgreSQL, MySQL and SQLite, and preventing SQL injection | News stories about data breaches; loading query results into pandas notebooks | 13 | 0 | proposal |
| Travel planning | Trip itineraries, flights, rail and transit passes, park entry reservations, packing and travel gear | Local commuting, parking and road closures at home; event tickets | 9 | 0 | proposal |
| Web frontend development | CSS layout and styling, responsive design, browser APIs, React and frontend tooling, web accessibility and page performance | Android or mobile app UI; frontend job and salary reports | 17 | 0 | proposal |

**dev-sonnet-2** (developer catalog, Sonnet). 11 subjects; 132 saves with a subject, 18 no subject fits, 0 unsure. This run answered a split review (its 33-save subject) and added one subject from wishes.

| Subject | For | Not for | Sure | Unsure | Origin |
|---|---|---|---|---|---|
| Android app development | Android app architecture, Jetpack Compose, Android tooling such as Play Console and device color systems for apps | General web CSS and layout; phone buying guides | 7 | 0 | proposal |
| Cooking and baking | Recipes, cooking and knife techniques, bread and sourdough baking, kitchen food-safety and storage reference charts | Restaurant or event tickets; shopping deal pages for kitchen gear | 18 | 0 | proposal |
| Data wrangling and notebooks | Pandas data cleaning and transformation, exploratory data analysis, and working in Jupyter or Colab notebooks | Model training and deep learning architectures; ML research papers; NLP/LLM fine-tuning | 10 | 0 | proposal |
| Deep learning and ML research | Model training and evaluation, deep learning architectures, NLP/LLM fine-tuning and RAG, experiment tracking, and ML research papers | General pandas data wrangling in notebooks; machine-learning job postings | 23 | 0 | split |
| DevOps and infrastructure | Docker, Kubernetes, Helm, Terraform, CI/CD pipelines, and infrastructure scripting and secrets management | Stock-market news about tech companies; general git workflow guides | 15 | 0 | proposal |
| Frontend web development | CSS layout and styling, accessibility, responsive design, browser APIs, and frontend UI component tooling for the web | Android/mobile app UI work; backend or infrastructure tooling | 17 | 0 | proposal |
| Git and version control | Git branching and rebasing, commit conventions, and git hooks for a development workflow | CI/CD pipeline configuration; specific hosted repositories of tools | 9 | 0 | proposal |
| Personal finance and investing | Budgeting methods and categories, retirement accounts, and long-term investing guidance | Real-estate listings; bank login pages; shopping coupons and promo codes | 6 | 0 | proposal |
| Shopping deals | Product deal, sale and buying-guide pages for consumer goods | Dev-tool or infrastructure comparisons; budgeting and investing advice | 5 | 0 | wish |
| SQL and databases | Writing and tuning SQL queries, indexing, transaction isolation, and reference docs for SQLite, PostgreSQL and MySQL | Loading data into pandas DataFrames for analysis; news coverage of data breaches | 14 | 0 | proposal |
| Travel planning | Trip itineraries, flights, packing, and local transit or park-entry logistics for a trip | Local event tickets; investment or financial content saved in a travel-named folder | 8 | 0 | proposal |

**nondev-opus-2** (household catalog, Opus). 10 subjects; 131 saves with a subject, 19 no subject fits, 0 unsure.

| Subject | For | Not for | Sure | Unsure | Origin |
|---|---|---|---|---|---|
| Car camping | Camping beside the car: campgrounds and drive-in campsites, family tents, camping checklists and cooking at the campsite | Hotels, condos and lodges; trail routes and hiking gear | 6 | 0 | proposal |
| Children's education | A child's learning and school life: homework help, math practice and worksheets, reading lists for kids, school volunteering, summer camps and classes for children and teens | Adult coding tools and work; family vacations | 10 | 0 | proposal |
| Family travel planning | Planning trips with the family: itineraries, road trips, flights, hotels and vacation rentals, things to do at a destination, packing for a trip and airport screening | Campgrounds and tent camping; hiking routes; tickets for local concerts or games | 15 | 0 | proposal |
| Hiking | Hiking on foot: trail guides and trail conditions, out-and-back day hikes, hiking shoes and daypacks, long-distance thru-hiking | Sleeping in a tent next to the car; sightseeing itineraries and hotels | 9 | 0 | proposal |
| Home baking | Baking at home: yeast breads, sourdough and its starter, pizza dough from scratch, quick breads, cakes, cookies, rolls and crackers | Dinners made with store-bought dough; savory main dishes | 11 | 0 | proposal |
| Home repair | Fixing and maintaining things in the house yourself: plumbing, drains and toilets, electrical outlets and switches, drywall, caulk, doors, floors, heating and appliance fixes | Shopping for furniture or fittings; trade jobs and apprenticeships; growing plants in the yard | 14 | 0 | proposal |
| Household budgeting | Managing the household's money: making a budget and budgeting methods, emergency funds and savings accounts, sinking funds, paying off debt, retirement saving, cutting grocery and other spending | Recipes and meal ideas, even cheap ones; film or business budgets; booking trips | 17 | 0 | proposal |
| Houseplant care | Keeping plants healthy indoors: watering, light and grow lights, pots and repotting, leaf problems, and herbs kept in a windowsill pot | Outdoor vegetable beds and seed starting for the garden; bands or events with plant names; plant-based foods | 13 | 0 | proposal |
| Vegetable gardening | Growing food plants outdoors at home: planting dates and layouts, starting seeds for transplant, raised beds, balcony containers, drip watering, compost, plant disease and harvest | Indoor houseplants and windowsill herbs; cooking what was harvested | 12 | 0 | proposal |
| Weeknight dinners | Savory main-dish recipes and meal prep for everyday meals at home: skillets, sheet pans, pasta, one-pot dishes, soups, slow cooker and pressure cooker dinners | Breads, doughs, cakes, cookies and other baking from scratch; cooking at a campsite; restaurant reservations | 24 | 0 | proposal |

**nondev-sonnet-3** (household catalog, Sonnet). 10 subjects; 132 saves with a subject, 18 no subject fits, 0 unsure.

| Subject | For | Not for | Sure | Unsure | Origin |
|---|---|---|---|---|---|
| Baking and bread | Baking bread, pastry, cakes and cookies at home, including sourdough starters and yeast doughs | Everyday savory cooking that is not baked; buying baked goods | 11 | 0 | proposal |
| Camping trips | Car camping and campground logistics: tents, campsite setups and campground reservations | Day-hike trail selection and hiking-specific gear reviews | 5 | 0 | proposal |
| Cooking and weeknight meals | Recipes and techniques for everyday dinners: skillet meals, slow-cooker dishes, sheet-pan meals and quick weeknight cooking | Baking bread, cakes or pastry; dining out at restaurants | 25 | 0 | proposal |
| Family travel | Planning trips away from home with family: flights, lodging, itineraries and packing | Day hikes or campground stays; everyday household finances | 15 | 0 | proposal |
| Hiking and trails | Finding hikes, trail conditions, day-hike gear and trip reports | Overnight campground logistics and camping gear | 9 | 0 | proposal |
| Home repair and maintenance | Fixing or maintaining things inside the house: plumbing, electrical, caulking, drywall, filters and similar DIY repair tasks | Buying new fixtures, furniture or appliances; outdoor yard or garden work | 14 | 0 | proposal |
| Houseplants | Caring for indoor potted plants: watering, light, repotting, and diagnosing leaf or pest problems | Outdoor vegetable gardening; buying plants or garden supplies | 13 | 0 | proposal |
| Kids and school | Children's schoolwork, extracurricular classes, reading lists and homework help | Family vacation planning; general parenting unrelated to school or activities | 10 | 0 | proposal |
| Personal finance and budgeting | Budgeting methods, saving, debt payoff, taxes, retirement planning and cutting household costs | Shopping for specific items; the cost of a particular vacation or trip | 18 | 0 | proposal |
| Vegetable gardening | Growing vegetables outdoors: planting schedules, raised beds, compost, drip irrigation and pest or disease problems in the yard | Indoor houseplant care; landscaping as a home-improvement project | 12 | 0 | proposal |

Owner verdicts (AC-003): read on 2026-12-24, no problem raised. Her note: the models ran the same two catalogs, and Sonnet's names are broader, closer to how people name things.

### FU-050 evidence: the optional trial

- Stage 2: the agent ran the trial in 0 of 12 runs. `trial_runs` is 0 in every catalog, there is one sample each, and no transcript runs `subjects trial`, `trial-tags` or `single-run`. Stage 1 also ran it in 0 of 12, but a replay has no list to build, so stage 1 says nothing about the trial.
- So all 12 stage-2 runs are runs without the trial. Among them, one per-run target was missed: fair wrong in nondev-sonnet-2 (12, against at most 9). Every other per-run target was met in all 12 runs: fair right floor, unsure, unsure for a dead page, fit-nothing caught, below the floor, catch-all names, placeholder wishes and the subject-count band. The two group token misses (both Sonnet groups) are group targets, not per-run ones, and a trial would add tokens rather than save them.
- For comparison: every rerun2 (v3) run, the before row, has 2 `trial_runs`, because v3 ran the trial every time. Those runs missed more targets than v4 without the trial: fair wrong in 2 groups, unsure in all 4, and the dead-page target in all 4.
- Reading for v5 (the decision stays with FU-050): the trial was never chosen, and its absence cost nothing measurable. The one per-run miss is a merge in a list that a trial on 30 saves would not obviously have caught. With 3 runs per group (R5) this is evidence for "unused and nothing lost", not proof.

### Transcript watch evidence (24 transcripts, stage 1 and stage 2)

Dated lines for the coordinator to copy into `.project/followups.md` (not numbered, none closed here):

- FU-050, 2026-12-24 (FEATURE-036 Run D): the optional trial ran in 0 of 12 stage-2 runs (`trial_runs` 0, one sample each) and 0 of 12 stage-1 replays. Without it, every per-run target was met in all 12 stage-2 runs except fair wrong in nondev-sonnet-2 (12 > 9; a travel and camping merge). The rerun2 (v3) runs, all with 2 trial runs, missed more targets. Reading: unused and nothing measurable lost; 3 runs per group. Decision left to this FU.
- FU-051, 2026-12-24 (FEATURE-036 Run D): 0 `--asked-by user` in 24 transcripts (12 stage 1, 12 stage 2), and 0 `--asked-by` flags of any value in stage 2's Bash commands. Stage 1's 23 retirements were stored with `asked_by` `run`. No agent marked its own change as the user's.
- FU-059, 2026-12-24 (FEATURE-036 Run D): 0 `protected_user_change` keeps in 24 transcripts. Stage 1's rounds retired 23 subjects below the floor and kept none. Stage 2's rounds retired and kept nothing, because no subject was below the floor when the round ran. The synthetic runs have no user renames or note edits, so they cannot show whether the rule keeps too many small subjects; MT-006 or the owner's first real run still has to.
- FU-061, 2026-12-24 (FEATURE-036 Run D): 0 `generic_name` refusals in 24 transcripts, and no catch-all name on any of the 24 final lists. The one catch-all name in the before row (dev-opus-2's, from v3) was retired by its stage-1 replay as below the floor. The known word-list edges were not met.
- FU-062, 2026-12-24 (FEATURE-036 Run D): 0 `retag_pending` keeps in 24 transcripts. In stage 2, 4 runs took the re-tag offer (`--retag`): dev-opus-1, dev-sonnet-1, dev-sonnet-2 and dev-sonnet-3, each after adding a wished subject. In stage 1, 6 runs ran `subjects tag --retag`. No run left offered saves un-re-tagged, so the two-syncs limit was not exercised.
- FU-063, 2026-12-24 (FEATURE-036 Run D): 4 quote refusals, all in stage 2 (stage 1 had 0): 1 `quote_not_found` (dev-sonnet-3) and 1 `quote_too_weak` each in dev-opus-1, dev-opus-2 and dev-opus-3. In all 4 the agent resent another quote from the save's own text and kept a subject; none took the "subject null with a wish" way out. dev-sonnet-3's save then scored right. In the 3 dev-opus runs, the refused quote was one address word of a bank sign-in page whose key answer is fits-nothing; the accepted resend was the address's host and path, and the save scored strict-wrong in all 3. A possible new edge for the address-part check: quoting the whole address passes it.
- FU-044, 2026-12-24 (FEATURE-036 Run D): trigger not fired. In stage 2 the subject-count spread is 0 / 0 / 0 / 1 and the mean ARI 0.9274 / 0.9320 / 0.9468 / 0.8920 (dev-opus, dev-sonnet, nondev-opus, nondev-sonnet). Stage 1's dev-opus ARI of 0.7924 is a consolidation replay on v3 lists, not a v4 run.
- FU-045, 2026-12-24 (FEATURE-036 Run D): trigger not fired. Stage 2's group strict right is 94.9% / 94.9% / 98.2% / 93.8%, all at or above 83%.
- `placeholder_wish`: 0 refusals in 24 transcripts, and 0 live wishes matching the placeholder rule in any final catalog (no FU of its own).

### README table draft

For AC-004. This is the proposed text for the README seam "How well subjects work" (`README.md`, the comment line and the "not published yet" sentence). README.md is not edited until the owner OKs the figures (D-035). The last two sentences are the seam's own, kept as they are. Figures are stage 2's, copied from the table above. "Right" and "wrong" are whole-group figures over 450 saves (3 runs of 150).

```markdown
### How well subjects work

Measured on two 150-save synthetic test catalogs, one of developer saves and one of household saves, where each save's right subject is known in advance (10 planted subjects and 22 saves that fit none). Each model ran each catalog 3 times, with 6 runs at once, through Claude Code (Opus 5.5 at extra-high effort, Sonnet 5 at its default effort).

| Model, catalog | Right (fair) | Right (strict) | Wrong (fair) | Unsure | Fit-nothing caught | Subjects per run | Tokens per 100 saves | Wall time per 100 saves |
|---|---|---|---|---|---|---|---|---|
| Opus, developer | 98.9% | 94.9% | 1.1% | 0% | 56 of 66 | 11, 11, 11 | 1,483,823 | 221.3 s |
| Sonnet, developer | 99.6% | 94.9% | 0.4% | 0% | 51 of 66 | 11, 11, 11 | 2,672,913 | 309.0 s |
| Opus, household | 98.2% | 98.2% | 1.8% | 0% | 59 of 66 | 10, 10, 10 | 1,394,168 | 213.7 s |
| Sonnet, household | 95.1% | 93.8% | 4.9% | 0% | 54 of 66 | 9, 9, 10 | 1,582,271 | 269.0 s |

*Right (strict)* counts a save as right only when it got the subject that matches its planted one, or "no subject fits" when none fits. *Right (fair)* also accepts a subject that joins two closely related planted subjects, a clean part of one planted subject, and a subject made of saves the key says fit nothing. *Fit-nothing caught* is how many of the saves that fit no planted subject (22 per run) were marked "no subject fits". Tokens and wall time are means per 100 saves; with 6 runs at once a single run on its own may be faster.

Results depend on the model your agent uses: use the strongest model you have. The code's checks catch a quote that is not in the save, not a subject that is the wrong choice.
```

Figure sources, for the check after her OK: right, wrong and unsure are the group sums over 450 (445, 427, 5; 448, 427, 2; 442, 442, 8; 428, 422, 22; unsure 0 in all 12). Fit-nothing caught is the strict caught sum (16+20+20, 17+17+17, 18+19+22, 18+18+18). Subjects per run are `run_subjects`. Tokens and wall are the `stability` group means per 100 saves.

Owner decision on the figures (AC-004), 2026-12-24: not in the README (D-038). The README carries what the tool is, how it works technically and its literature background; these runs become a separate article (FU-066), with this draft as a source.

Lines: product 0, verification 0, tooling 0. No harness edit, README untouched.

## Branch and Close Evidence

Feature commit: 09daed4 (feature-FEATURE-036-v4-measured tip: Runs A to D checkpoints and the README change; the weekly branch had not moved)
Squash commit: afaaca8 on week-03-method-v4 (post-commit note)
Squash content check: passed
Full suite (once, at close): `npx tsc --noEmit` (npm run typecheck) exit 0 on the feature branch
Lines added (product / verification / tooling): 5 / 0 / 0 (README.md: the results placeholder replaced by a no-figure section, 7 removed; D-038); everything else is this record
Manual checks added (MT-...): none (AC-003 read and AC-004 decided by the owner at close)
Skipped checks and reasons: growth and real-catalog runs out of scope; sequential timing runs not requested; reviewer and detect_changes at week close (D-011)
Weekly branch: week-03-method-v4
Push result: skipped - no configured upstream (no push without the owner's go, FU-001)
GitNexus diff impact: week level at the week-03 close: auditor run 04 detect_changes main..afaaca8 (519 symbols, 47 files, critical by reach; every affected process in the subject commands and the harness, none in ingest, search, openDb, rebuild-fts or the sources); no code changed (records and README only)
Roadmap/docs update: README results seam removed (D-038); roadmap M7 figures are in this record; the results article is FU-066
Continuity ledger pointers:
- Follow-ups (FU-...): evidence lines added to FU-044, 045, 050, 051, 059, 061, 062, 063; FU-064 (whole-address quote), FU-065 (Sonnet tokens), FU-066 (results article) new
- Lessons (LL-...): LL-002 confirmed (whole-catalog shape steps fixed the list shape)
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-003 (headless claude -p, launched with the parent session's CLAUDE* variables unset); the account's weekly usage limit stopped Run D once
- Decisions (DEC-...): D-033 spend kept ($30.13 of $192); D-037 (paid gate cleared); D-038 (no results in the README)
Closed at: 2026-12-24T13:14:00+03:00

## Checkpoint / Resume

Incomplete Tasks: none
Blockers: none. Spend $30.13 of D-033's $192 (stage 1 $7.74, stage 2 $22.39)
Known risks: 3 runs per group (R5); waves mixed models by catalog (R6); FU-065 (Sonnet tokens); FU-064
Safe resume command: N/A - closed
