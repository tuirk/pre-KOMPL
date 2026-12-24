# Feature Delivery Record: FEATURE-035

## Identity and Scope Snapshot

Epic: EPIC-008 Subject lists keep their shape
Feature: FEATURE-035 The list re-organises over time by the same rules
Type: Feature
Outcome: Upkeep retires subjects below the keep floor and opens split reviews by the same size rules, counts a run once per sync, the re-proposal flag follows the band and catalog growth instead of fixed quarters, and a full new proposal starts from a fresh build sample.
Traceability (prd_link): Amendment 3 Change 6; FR-29, FR-31 (amended); D-021, D-030; FU-042 item 4, FU-055
Week / queue position: week-03, C2 (lane C: 038 -> 035 -> 011; moved from lane A)
Feature branch: feature-FEATURE-035-reorganise (worktree D:/pre-kompl-wt/FEATURE-035)
Weekly branch: week-03-method-v4
Status: closed
Research: local-only - every fact the plan needs is in this repository, the PRD's Amendment 3, `.project/method-v4-plan.md` (written from fresh research on 2026-12-22) and the git-ignored run data; no current external API, library, vendor or price can change the plan
Implementation plan: committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | `subjects upkeep` retires a set subject below the keep floor at two runs in a row (kept rules unchanged) and opens a split review for a subject that passes 6 floors or 1.5 times its last reviewed size; two upkeep calls with no import between them count as one run. | smoke | passed | Builder run 02 S1, S2, S6; S1 re-run on the merged code at close (same-sync call refused, run 2 retires both small subjects, user undo restores one) |
| AC-002 | The re-proposal flag is set when the subject count is outside the band at two judged runs in a row, or when the catalog has at least doubled since the list was set; the quarter levels and the `--max-share` and `--max-near-empty` flags are gone. | smoke | passed | Builder run 02 S3 and the reorgSignals growth cases; removed flags exit 1 "unknown option" (re-checked on the merged code) |
| AC-003 | `subjects sample --redraw` is allowed while the re-proposal flag is set or a re-proposal is open, adding a new build sample and keeping the old one. | smoke | passed | Builder run 02 S4, S5 (refused with the flag clear; allowed with the flag set or a re-proposal open; old sample and summaries kept) |
| AC-004 | A new subject from a re-proposal or a split is offered for re-tagging, so upkeep does not retire it before its saves were tried. | smoke | passed | Builder run 02 S2 split half and S5 (re-tag offer names split and re-proposal subjects; `retag_pending` keeps the new subject); S5 end-state offer re-read on the merged code (11 saves) |
| AC-005 | The skill's upkeep section teaches the keep floor, the split review and the re-proposal triggers. | manual | manual_pending | MT-011 (the owner reads the skill's "After a sync: upkeep" section) |

## Builder run 02 evidence (2026-12-23, all three Tasks, uncommitted on the feature branch at ab192e8)

Smoke runs by hand in git-ignored `test-fixtures/f035/` (copies of `D:/pre-kompl/test-fixtures/f016-scores/rerun2/dev-opus-4`; `GITHUB_TOKEN`, `YOUTUBE_API_KEY`, `FIRECRAWL_API_KEY` empty; `PRE_KOMPL_DB` / `PRE_KOMPL_HOME` per copy). The consolidated base: `consolidate` retired the five small subjects (#5 to #13), the 13 returned saves were tagged no-fit with a wish (12 no-fit, 1 unsure parked), a second `consolidate` retired none, `digest --write` exit 0; 150 saves, 11 subjects. Each import is `ingest test-fixtures/f035/impN` (a one-line notes file with a new YouTube URL): "Items created: 1", "partial: 1", `partials` shows `[missing_api_key]`. The seed held no `subject_upkeep_runs` record, so no old-shape run record was read; the fallback (`small ?? empty ?? []`, missing `import_at` = a new run) was read in code only. `npm run typecheck` exit 0 before the first edit and after each Task.

- **S1 (`s1`):** `undo-batch bat_69e003cc-371` (44 tags) leaves Personal finance (1) and SQL performance and indexing (1) below the keep floor 3. `upkeep --json`: run 1, `same_sync` false, `small` both, nothing retired. A second `upkeep` with no import: "Upkeep run 1 again: no import since 2026-12-22T21:57:56.194Z, so retirement is judged once per sync."; `meta subject_upkeep_runs` holds one record (`import_at` 1797963698495). After an import, run 2 retires both: "Retired "Personal finance" ... below the keep floor at this run and the one before; change #17" and SQL performance #19, each logged `by run` with its `tags_follow` row (#18, #20). `undo --asked-by user` restores SQL performance ("1 tag back"; state `set`).
- **S6 (`s1`, continued):** `undo-batch bat_9b42e1c8-f23`, import, run 3 records five small subjects and keeps SQL performance `kept_after_undo`. A user rename "Git and version control" -> "Git and source control" (#23), import, run 4: retires Cooking and baking (#24), SQL querying and database features (#26) and Travel (#28) by `run`, keeps SQL performance (`kept_after_undo`) and Git and source control (`protected_user_change`).
- **S2 (`s2`, `s2b`):** a user merge of Data analysis with Python into Machine learning (11 tags moved; `counts` 33 saves). `upkeep` prints "Split review open: "Machine learning" (35 saves)" (33 sure + 2 unsure) and step "5. Answer the split review: split it by meaning with `pre-kompl subjects change <file>`, or keep it with `pre-kompl subjects consolidate --keep "<reason>"`." then "6. End the run ...". `digest --write` exit 1 `split_review_open`. On `s2b`, `consolidate --keep "Machine learning and data work are one interest here"` closes it; after an import `upkeep` gives run 2 with `split_review` null, and again "Split review: none". On `s2`, two agent splits with no variants (Model training #18, Data wrangling #20; 35 saves returned); `upkeep` shows "Split review: none". AC-004 half: `queue --retag --json` offers 33 saves, 24 no-fit saves tagged before the split with `no_fit_after_new_subject` naming both split subjects.
- **S3 (`s3`, `s3x`):** user retirements of 7 subjects leave 4; the 74 returned saves tagged no-fit; `counts` "Not yet tagged: 0", "Band: 4 subjects, outside the band of 6 to 12 at this sync; no judged sync before it under this list.", "Signals: none", flag not requested. `digest --write` twice with no import: flag clear both times, `subject_reorg_history` holds one entry. Import, tag the new save: `counts` shows "Band: ... outside at the judged sync before (4 subjects for 150 saves)." / "Signals: 4 subjects, outside 6 to 12 for 151 saves" and sets the flag (read from the history, no entry added); `digest --write` prints "At the next sync the agent will propose a new list, because of the counts on 2026-12-22 22:04 UTC: 4 subjects, outside 6 to 12 for 151 saves." and the history holds two entries. On `s3x` the same steps without `counts`: digest flags clear, clear, then set by the third `digest --write` after the import. Flag record `{"signals":["count_outside_band"], ...}`, no `levels`. `counts --max-share 20` and `digest --write --max-near-empty 10` exit 1 with "error: unknown option"; `counts --help` and `upkeep --help` show only `--json`; `counts --json` keys end `signals, reproposal, size, below_floor, round` (no `levels`, `crossed`).
- **Growth (`reorgSignals` called with `npx tsx -e`):** `{8,300}`, null, 150 gives `catalog_doubled` "the catalog grew from 150 to 300 saves since the list was set"; 299 gives []; `{4,150}` with `{4,150}` gives `count_outside_band`; `{4,150}` with `{8,150}` gives []. DB-input read on `s3` before the new set: the `list_set` row #1 has no `saves`, and the round record is under list setting 1 with `saves` 150, so growth is judged against 150. Real growth through ingest: skipped (offline impossible; does not block close).
- **S4 (`s2b`, `s3`):** flag clear (`s2b`): `sample --redraw` exit 1 "A subject list exists (16 subjects) and no new list is requested, so the build sample can't be redrawn; a redraw starts the new list the re-proposal flag asks for."; samples unchanged. Flag set (`s3`): `sample --redraw --json` prints sample smp_2ad1b869-64f (50 saves, 0 summaries) and the note "Drew build sample ... the earlier sample smp_9b0e0c07-ef6 and its 50 summaries are kept ..."; `samples` holds both build rows and the old one still has 50 summaries. `propose` refuses `summaries_missing` (50 of 50) until the new summaries are stored.
- **S5 (`s3`, `s5b`):** after storing the 50 summaries, `propose` with the 4 kept subjects plus "Web front-end work" stores a re-proposal ("4 kept ..., 1 new") and clears the flag. On the copy `s5b`, `sample --redraw` is allowed again (open re-proposal; 3 build samples). On `s3`, `set --json` sets 5 subjects; log #33 "list_set: 5 subjects set without a trial, replacing the list (4 kept, 1 new, 0 dropped ...)"; the row's `saves` is 151 and `replaced.new` names the new id. `queue --retag --json` offers 110 saves, 99 naming "Web front-end work" (`no_fit_after_new_subject`). `upkeep` run 1, import, run 2: "Kept "Web front-end work" (sub_cbf2c3d3-df7): retag_pending". After `tag --retag` of the 99 (stored as a re-tag batch replacing 99 tags), the offer is 11 saves, all `retry`, none naming the new subject.
- **S7:** `npm run typecheck` exit 0 after the last edit.
- **Weekly branch moved:** week-03-method-v4 is now at 394c753 (FEATURE-034 8738897 and FEATURE-033 394c753 merged after this branch was cut). This run's src/docs/skills diff applies cleanly to that tip (`git apply --cached --check` on a temporary index); neither merge touches `subject-upkeep.ts`, `retagOffer`'s `fresh` query, `judgeReproposal` or `cmdSubjectsSample`, and neither adds a caller of `retagOffer` or `judgeReproposal`. The merged type-check and a re-run of S1 and S5 belong to feature-close's merge (plan R1).

## Independent Review and Repair

Reviewer decision: pass with findings - week-03 close reviewer run 01 (.project/weeks/week-03/runs/01-reviewer/, git-ignored); no required fix; week audit run 04 Ready with accepted risks
Feature close readiness: Ready by builder evidence (run 02) and the close re-check on the merged code; independent review at week close (D-011)
Review findings: (3) nit: after repeated `sample --redraw` the trial left out only the newest build sample; fixed by FEATURE-039 (note 2, every build sample left out)
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution: each focus item checked by reviewer run 01 (keep floor, once per sync, split review in upkeep, reorg signals, retag_pending, redraw)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-035` prints these lines):
- .project/features/FEATURE-035/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-035/runs/02-builder/: ok; Build status: Complete

## Branch and Close Evidence

Feature commit: d6a84f6 (feature-FEATURE-035-reorganise tip: run 02 checkpoint 61215b1, then the weekly tip 394c753 merged in keeping this Feature's plan; type-check and S1 re-run on the merged code)
Squash commit: 6c578fc on week-03-method-v4 (post-commit note)
Squash content check: passed
Full suite (once, at close): `npx tsc --noEmit` (npm run typecheck) exit 0 on the feature branch after the weekly merge
Lines added (product / verification / tooling): 298 / 0 / 0 (removed 163): subject-digest 133, subject-upkeep 91, subject-tagging 33, subject-sample 24, cli 7, subject-import 7, subject-trial 3; docs 15 (skill upkeep section, decisions doc). Over the plan's 180 to 240: for the week-close reviewer
Manual checks added (MT-...): MT-011 (the skill's upkeep section)
Skipped checks and reasons: growth through a real ingest (doubling offline needs fetches; the pure rule and the DB read were run); old-shape meta records read in code only (the seeds hold none); reviewer and detect_changes at week close (D-011)
Weekly branch: week-03-method-v4
Push result: skipped - no configured upstream (no push without the owner's go, FU-001)
GitNexus diff impact: week level at the week-03 close: auditor run 04 detect_changes main..afaaca8 (519 symbols, 47 files, critical by reach; every affected process in the subject commands and the harness, none in ingest, search, openDb, rebuild-fts or the sources). Git-diff risk summary: retagOffer (CRITICAL reach) changes only which subjects count as new; judgeReproposal and writeDigest (HIGH) take signals instead of levels; counts and digest lose --max-share and --max-near-empty (D-030); counts JSON drops `levels` and `crossed` and gains `signals`; upkeep JSON `empty` becomes `small` and gains `same_sync` and `checklist.split_review`; no schema step
Roadmap/docs update: roadmap not needed (M7 unchanged); skill upkeep section and docs/decisions/subject-design.md updated; the rest of the skill and README in FEATURE-011
Continuity ledger pointers:
- Follow-ups (FU-...): FU-055 narrowed (once per sync and the re-tag offer done; the list_set undo item stays); FU-042 item 2 done (items 1, 3, 4 stay open); FU-062 new (retag_pending limit); FU-058, FU-059 stay open
- Lessons (LL-...): LL-002 applied (shape judged on whole-catalog sizes at each sync)
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-001 (index stale after the lane merges; reading and grep used)
- Decisions (DEC-...): D-019, D-030, D-032 built (re-organisation ladder); D-036 honoured by upkeep
Closed at: 2026-12-23T11:22:00+03:00

## Checkpoint / Resume

Incomplete Tasks: none
Blockers: none
Known risks: FU-062; the band rule's two judged syncs may misfire (changing it needs the owner); growth not shown through a real ingest
Safe resume command: N/A - closed
