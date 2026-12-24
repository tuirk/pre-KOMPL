# Feature Delivery Record: FEATURE-011

## Identity and Scope Snapshot

Epic: EPIC-004 Any agent can use it, for free
Feature: FEATURE-011 The skill and README teach method v4 and every subject command
Type: Feature
Outcome: The skill teaches any agent method v4 and every subject command that exists (corrections, subject search, imports and new words, upkeep, consolidation and the split review), and the README is rewritten from the reviewed draft for the built product, with no one user's words.
Traceability (prd_link): PRD FR-17 (amended by Amendments 2 and 3), NFR-4; Amendment 3 Change 8; D-028, D-029, D-035; FU-020, FU-021, FU-023, FU-033, FU-037, FU-041
Week / queue position: week-03, A3 (lane A: 032 -> 033 -> 011; moved from lane C3)
Feature branch: feature-FEATURE-011-skill-readme (worktree D:/pre-kompl-wt/FEATURE-011)
Weekly branch: week-03-method-v4
Status: closed
Research: local-only - every fact the plan needs is in this repository, the PRD's Amendment 3, `.project/method-v4-plan.md` (written from fresh research on 2026-12-22) and the git-ignored run data; no current external API, library, vendor or price can change the plan
Implementation plan: committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | Every command example in the skill (SKILL.md and subject-run.md) runs as written on a harness-loaded catalog copy and returns what the skill says it returns. | smoke | passed | Builder run 02 S1 (S1a, S1a-trial, S1b, S1c, S1d): every command form in SKILL.md and subject-run.md run on harness-loaded copies; all 67 rule ids in src/ named in the skill |
| AC-002 | The skill states, with numbers and an example on each side: off-topic saves stay "no subject fits"; never create or widen a subject to hold leftovers; no catch-all names; sizes come from `subjects counts`; consolidate after the first tagging and answer a split review; a refused quote is resent once from the save's own words; the trial is optional. | manual | manual_pending | MT-012 (the owner reads "Rules with numbers" (a) to (g), with MT-011) |
| AC-003 | The skill and the README contain none of one user's own folder names or topics. | smoke | passed | Builder runs 02 and 03 S2: the owner's 518 folder, topic, creator and subject words matched whole-word against SKILL.md, subject-run.md, README.md and docs/subjects.md; every hit a generic word used generically; the old README's named people and projects gone |
| AC-004 | The README is the reviewed draft (D:/pre-kompl-wt/readme-draft/) with review edits E1 to E19 and the 7 kept items, corrected for FEATURE-013 (upkeep is built) and method v4, every README command runs on a catalog copy or is marked as example output, and AGENTS.md's command list and code layout match the code. | manual | manual_pending | Builder run 03 S3 (every README and docs/subjects.md command run on a scratch catalog or marked not run with a reason; AGENTS.md matches `--help` and src/); MT-013 (the owner reads the README, docs/subjects.md and AGENTS.md) |

## Independent Review and Repair

Reviewer decision: pass with findings - week-03 close reviewer run 03 (.project/weeks/week-03/runs/03-reviewer/, git-ignored) (its result file has no `Decision:` line, LL-003; the content is complete); no required fix; week audit run 04 Ready with accepted risks
Feature close readiness: Ready by builder evidence (runs 02 and 03); AC-002 and AC-004 wait for the owner's reading (MT-012, MT-013); independent review at week close (D-011)
Review findings: (1) should-fix: the skill said to follow upkeep's printed steps with --json, which prints none, and "re-tag before anything else" disagreed with the code - fixed at the week-03 close and in FEATURE-039 (the six steps listed, "before the digest"); (2) nit: "394 saves" (the owner's catalog size) in a size example - changed to 400; (4) nit: subject-run.md left out the refused kept reason - added
Automatic repair attempts: 0
Repair history: none (run 02 Partial by time budget, run 03 finished TASK-028)
Reviewer-attention resolution: each focus item checked by reviewer run 03 (every flag the skill, README and docs name matches --help for all 24 subjects subcommands; spot runs; the size numbers; the owner-words scan; no result figure in the README, D-038)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-011` prints these lines):
- .project/features/FEATURE-011/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-011/runs/02-builder/: ok; Build status: Partial
- .project/features/FEATURE-011/runs/03-builder/: ok; Build status: Complete

## Branch and Close Evidence

Feature commit: 960a0fa (feature-FEATURE-011-skill-readme tip: runs 02 and 03; the weekly branch had not moved, no merge needed)
Squash commit: a0f9d30 on week-03-method-v4 (post-commit note)
Squash content check: passed
Full suite (once, at close): `npx tsc --noEmit` (npm run typecheck) exit 0 on the feature branch; `git diff -- src bin harness/*.ts package.json skills/.claude-plugin` empty
Lines added (product / verification / tooling): 609 / 0 / 0 (documents only): README.md 273, docs/subjects.md 109 (new), subject-run.md 153, SKILL.md 65, AGENTS.md 7, kind-rule-order.md 1, harness/README.md 1
Manual checks added (MT-...): MT-012 (skill rules), MT-013 (README, docs/subjects.md, AGENTS.md)
Skipped checks and reasons: install steps that change the global setup (git clone, npm install/link/-g, claude --plugin-dir, pi install) checked against package.json, not run; `claude plugin validate` not needed (frontmatter unchanged); `retry_limit` not triggered (needs two answered retries; the constant and `not_offered.retry_limit` seen); reviewer and detect_changes at week close (D-011)
Weekly branch: week-03-method-v4
Push result: skipped - no configured upstream (no push without the owner's go, FU-001)
GitNexus diff impact: week level at the week-03 close: auditor run 04 detect_changes main..afaaca8 (519 symbols, 47 files, critical by reach; every affected process in the subject commands and the harness, none in ingest, search, openDb, rebuild-fts or the sources); documents only, no symbol changed (installSkill copies the skill folder whole)
Roadmap/docs update: README rewritten; docs/subjects.md new; skill rewritten for v4; AGENTS.md command list and layout complete; roadmap not needed
Continuity ledger pointers:
- Follow-ups (FU-...): FU-020, FU-023, FU-033, FU-037, FU-041, FU-060 closed; FU-021 updated (skill fixed; the model re-check waits for FEATURE-036); FU-063 new (the quote_not_found text offers no-fit as a way past); FU-051 stays open
- Lessons (LL-...): LL-001 honoured (frontmatter untouched)
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): none
- Decisions (DEC-...): D-006, D-035 honoured (no public figure without the owner)
Closed at: 2026-12-23T12:14:00+03:00

## Build Evidence (builder run 02, TASK-027 plus part of TASK-028)

Smoke environment: `node bin/pre-kompl.js` from the worktree, keys empty, `PRE_KOMPL_DB` / `PRE_KOMPL_HOME` in git-ignored `test-fixtures/f011/<copy>/`. Copies: `s1a` (fresh dev harness load, 150 saves), `s1a-t` and `s1a-t2` (copies of `s1a` right after propose), `s1b` and `s1b2` (`rerun2/dev-opus-4`), `s1c`, `s1c2`, `s1c3` (`rerun2/nondev-sonnet-2`), `readme` (the draft's scratch exports, offline ingest). Seeds were copied, never edited.

S4 before: `npm run typecheck` exit 0 at 6c578fc before the first edit. After: exit 0. `git diff -- src bin harness/*.ts package.json skills/.claude-plugin` empty.

S1 (AC-001):
- Step 0: `grep -c "pre-kompl "` gives 44 lines in SKILL.md and 32 in subject-run.md; 26 distinct command forms (every `subjects` subcommand, `search`, `sql`, `status`, `ingest`, `kinds`, `partials`), each run below. Rule-id cross-check: every backticked snake_case id in the two files occurs in `src/`; every rule id in `src/` (`rule:`, `refusal(`, `add(` forms, 67 ids) is named in the skill.
- S1a (`s1a`): `status` heading `no list yet`; `counts --json` refused `list_not_set` with `size` {saves 150, floor 5, keep_floor 3, band 6-12, split_above 30}; `gather` (0 topic words), `titles --limit 20 --json` (`saves, shown, limit, left_out{saves, by_folder}, lines[{id,title,site,folder,topics}]`); `sample` (50 of 150); `summaries` in two parts, a bad id refused `not_in_sample` (`"stored": 0`), `missing` empty after part 2; `propose` with "Misc" and "Household stuff" refused `generic_name` twice, nothing stored; a 10-subject list stored with the band line ("10 subjects; for 150 saves the method aims at 6 to 12 subjects (each subject at least 5 saves)"), JSON `warnings` empty inside the band and `size` present; `list --json`; `list --out` written, then `file_exists` (`"written": false`); `set` without a trial (`"trial": null`), then `list_is_set` (`"stored": false`); `queue --limit 5`; a 5-tag batch refused with `quote_not_found`, `quote_too_weak` ("github com", address only) and `placeholder_wish` ("Unknown"), each with `fields` and `longest_match`; resend with one save's quote fixed from its title and the bad quote and placeholder resent: stored, the weak quote as unsure `quote_failed` under the named subject, the placeholder as no-fit with `dropped_wish`; `search "" --subject "Machine learning" --json`: `count` 0, the save in `unsure_items`, `unsure_count` 1, `subject` {id, name}; `subjects[]` entries `{id, name, origin, unsure}`; `review`, `review --batch`, `review --subject`; `undo-batch` (logged asked_by user), again `batch_already_undone`; `undo --asked-by user` on a tag batch: undone; `undo` with no asker `missing_asked_by`; with only `list_set` left, `cannot_undo`; `consolidate` `tagging_not_done`; `digest --write` `consolidation_due`.
- S1a-trial (`s1a-t`): `trial --run 1` (30 saves, `waiting_for_runs`); run 1 with one not-found quote: stored as `no_fit`, check `quote_not_found`, wish = the subject named (not refused); run 2 without `fresh_context` refused `not_fresh`; run 2 with it: `state` `list_set`, agreement 29/30, `crossed` empty; `set` after that `list_is_set`. `s1a-t2`: `single-run` recorded before run 1 (state still waiting), run 1 then completed the trial (`single_run` true, agreement null). `trial --json` with no proposed list: plain message, exit 1.
- S1b (`s1b`): `counts --json` keys incl. `size`, `below_floor` (5 subjects, `{id,name,saves,unsure,size}`), `round.state` "due", `signals` [], `reproposal.not_judged`; `consolidate --json` retired 5 (`{id,name,size,change_id}`), `not_yet_tagged` 13; `consolidate` again before re-tagging `tagging_not_done`; `queue` 13, tagged (4 subject, 9 no-fit); `consolidate` "Retired: none"; `change` asked_by user (rename + notes) stored; agent rename of the same subject `protected_user_change`; agent merge into a set subject stored with `tags_follow` (6 tags moved); merge into a retired subject `unknown_subject`; `log` with `next_undo`; `undo` no asker `missing_asked_by`; `undo --asked-by user` reversed the merge (`tags_restored` 6); `wishes --json` (`saves, wishes, used`); `add-wished` with a 5-save group (added) and a 2-save group (`below_threshold`), `retag_offer` 31; `queue --retag --json` (`offer` "retag", `reasons` retry 10 / no_fit_after_new_subject 21, `current`, `new_subjects`, `not_offered.retry_limit` 0); `tag --retag` with an unoffered save `not_offered`, then 3 offered saves stored (`retag`, `replaced` 3); `digest --write` (text lines incl. the size line and retirements), `digest`, `digest --tokens` without `--write` `bad_shape`; ingest of a one-line notes file with a new YouTube URL: `Subjects (list set)` block (0 joined, 0 waiting for review, 1 to tag); `new-words --json` (`list_set_at, min_saves, words, groups`); `upkeep --json` (run 1, `same_sync` false, `small`, `checklist`), again `same_sync` true with the "retirement is judged once per sync" line and the steps list; `sample --redraw` with the flag clear refused with a plain message.
- S1c (`s1c`): `consolidate` opened the split review on "Home cooking" (35); `digest --write` `split_review_open`; `--keep "too short"` `reason_too_short`; `--keep` with a 50-character reason closed it (`split_review_kept`); digest then written with the kept reason; `--keep` again `no_split_review`. `s1c2`: agent `split` with no `variants`: stored, 35 saves returned; `queue` 35; `queue --retag` 26; `counts` `round.split_review.state` "split". `s1c3`: the subject-run.md `change` example's five actions in one asked_by-user file (rename, notes, merge, split, retire): all stored; `undo` reverses one change (the retire), newest first.
- S1d (`s1b`, `readme`): `search "machine learning" --json` envelope (`relaxed_mode`, `hidden_partial_count`, `facets.subject`, `subject` null, `unsure_count` 0); `search "shopping deals"` finds the subject's tagged saves through subject names; `--subject` with `count` and `subject`; `--partial dead_link --status all --limit 100` (5); the recent-saves and folder-tree `sql` examples; `sql --json --limit`; `kinds --json` (`kinds`, `old_names`); `partials`; `subjects tag --help` (flags `--min-own-text`, `--retag`, `--json`); `--kind github-repo` 20 hits while `sql ... kind='github-repo'` 0 (only `--kind` expands old names). On `readme`: `search "glaze" --creator potter --json` 1 hit, `search "" --creator potter` 1, the creator `sql` join 1 row; `search "" --topic ornithology --source github` 0 hits (no catalog here has GitHub topics: the key-less scratch has none, the harness catalogs have none); `search "bird migration" --folder "Hobbies"` 0 (the scratch folder is "Birds"; the example is invented and runs).
- Substitutions: the skill's invented save ids and subject names were sent in the same shape with each copy's own (for example the `change` example on `s1c3` used Houseplants and gardening / Home repair and maintenance / Home cooking / Travel planning; the add-wished example used a 5-save shopping group on `s1b`). `--creator riverside` became `--creator potter` and `Karpathy` became `potter` (an invented creator present in the README scratch).
- Not run: `retry_limit` itself (needs two answered retries of one save; the limit 2 is `RETRY_LIMIT` in `src/subject-tagging.ts`, and `not_offered.retry_limit` was seen as 0); the re-proposal path under a set flag (FEATURE-035 S4 and S5, same code).

S2 on the skill only (pre-emptive part of AC-003): a fresh copy of the owner's catalog read through `sql` only (read-only; no `subjects` table on it); folder segments, GitHub topics and creator names give 518 words, kept only in `test-fixtures/f011/owner/words.json`. Whole-word, case-insensitive hits: SKILL.md 15 words, subject-run.md 3, all generic words used generically: bookmarks, cli, skill, agent, bm25, claude (the Claude Code plugin), reasoning, db, sqlite, api, html, md (file extension), windows, twitter. The README and docs/subjects.md are not checked yet (TASK-028).

Code against the plan (the code wins, no defect found):
- `set` refuses with `"stored": false`, not `"set": false`; `upkeep` refuses with `"run": false`; `new-words` and `wishes` with `"shown": false`.
- The gates before tagging, counts, consolidate and the digest are `list_not_set` and `trial_not_complete`; `no_trial` is only a `trial-tags` / `single-run` refusal now.
- `undo-batch` logs `asked_by` user itself.
- `titles` records that it was read (any call), and the digest says whether the titles were read.
- A trial's not-found quote is not refused, unlike batches (as the design record says).

TASK-028 done so far: AGENTS.md (`# Subcommands` adds `titles`, `consolidate`, `install-skill`; 24 `subjects` subcommands match `subjects --help`; layout adds `kinds.ts`, `kind-rules.ts`, `skill-install.ts`, `subject-size.ts`, `subject-shape.ts` and `titles` on `subject-sample.ts`; every file under `src/` is now listed), the `harness/README.md` sentence (D-025) and the `kind-rule-order.md` Forem line. Not done: the README rewrite, `docs/subjects.md`, S2 on those two, S3.

## Build Evidence (builder run 03, TASK-028)

Smoke environment as in run 02. S3 ran on a fresh copy `readme-s3` (the draft's scratch exports and inputs copied from `readme/`, ingested from empty so the first-import output is real), with side copies `readme-s3m` (merge and undo) and `readme-skip` (skipped files). Outputs kept in git-ignored `test-fixtures/f011/readme-s3/out/`.

S4: `npm run typecheck` exit 0 before the first README edit and exit 0 after the last. `git diff -- src bin harness/*.ts package.json skills/.claude-plugin` empty. The skill files were not changed in this run (the SKILL.md "README, Install" pointer still matches the README's `## Install`).

README.md (340 lines, from the draft's 442; the old README was 212) and docs/subjects.md (109 lines, new). E-edits and kept items, with the v4 / FEATURE-013 adaptations:

| Edit | Applied as |
| --- | --- |
| E1 | Pitch replaced with the review's text (kept item 1, the "why"). |
| E2 | Subject bullet: quote in title, description, address or video tags; logged and undoable; "catches invented evidence, not a wrong judgement". The resend-once and second-failure-unsure wording (D-025, D-026) is in "What code checks on every tag". |
| E3 | Added after Quick start; "use a strong model" in words, no numbers. |
| E4 | "Use it with your agent" moved right after Install: four bullets (kept item 2), `install-skill`, plugin and pi with "use one, not both" (kept item 3), SKILL.md plus subject-run.md for other agents. |
| E5 | "Get your export files" list at the top of "Import your saves" (owner confirms the menu paths, AC-004 manual check). |
| E6 | Ingest block marked "(trimmed)", regenerated with the `Upgraded the catalog structure to v1` line, plus the sentence after it. |
| E7 | "every GitHub save and every YouTube video and playlist is partial". |
| E8 | Adapted for v4: "Ask in plain words for a rename, merge, split, retire or undo; the skill teaches the agent the commands. A change you asked for is never reversed by the agent" (D-036). |
| E9 | Rewritten: the 15-character count includes the address, so very few saves are thin; dead pages are answered like any save (D-025); paywalled pages tagged from address words; a quote that fails twice is unsure; unsure = "code had a reason to doubt". The review's owner-catalog count ("on the owner's catalog, 2") and its test-result sentence were left out: one is about one user's catalog (NFR-4), the other is a measured result (exception gate). |
| E10 | "How well subjects work" with no figure: not published yet, depends on the model, use the strongest model; the HTML comment `<!-- Measured table: filled after the v4 measurement; the owner confirms the numbers before release. -->` is the FEATURE-036 seam. |
| E11 | Status and `--subject` examples regenerated at the default rules: the unsure save is a `quote_failed` one (a paywalled save whose quote missed twice). |
| E12 | "rename the subject Birdwatching to Birding" restored in Things to ask; the "skill is behind" limit deleted. |
| E13 | Merge example in docs/subjects.md targets a set subject (`Shorebirds` into `Birding`, run on `readme-s3m`), plus "`into` must be a subject on the set list". The draft's "Ceramics" merge was re-run: refused `unknown_subject` (review N7 confirmed). |
| E14 | "Design notes for librarians" section with the library table (the old creator example replaced by "display name and handle") and the corrected subject paragraph: drafted from every title and a closer sample, scope notes, sizes scaled to the collection (literary warrant), the two-run consistency test only when the user asks, flat. |
| E15 | "There is no telemetry" (kept item 4); the agent's model receives every save's title, site and folder once (the `titles` view, v4) and then the saves in batches of up to 50. |
| E16 | KOMPL "cheap first step" sentence (kept item 6). |
| E17 | Subject manual moved to docs/subjects.md (v4 steps table, size rules, digest example, `change` example and actions, log and undo, after a new import, upkeep, the optional trial); Kinds and Filters in `<details>`. README is 340 lines, not 300: the 21-row kinds table and the two key tables stay. |
| E18 | "Results depend on the model" limit added. |
| E19 | "Developed and tested on Windows; macOS and Linux are not tested yet" in the status line (owner confirms). |
| Kept item 5 | = E14. Kept item 7: the prebuilt `better-sqlite3` line, marked "checked on Windows only". |

v4 and FEATURE-013 corrections against the draft (the code wins):
- Removed: "about 20 to 60 subjects", the quarter levels and the near-empty share (replaced by the size rules, shown with the 150 and 394 figures and the 10-save scratch's 1 to 1 band), "upkeep not built", "Unsure tags are not retried", the folder-search crash (re-run: `search glaze --folder Pottery --status all` gives 2 hits, no error), dead pages as unsure, `--max-share` and `--max-near-empty`, the trial as a required step.
- Added: the v4 steps (counts, titles, sample, summaries, propose in the band, set, tag with the resend, consolidate, re-tag, split review, wishes, digest; trial optional), upkeep after each sync (keep floor at two syncs, split review at 6 floors or 1.5 times growth, new list when the count is outside the band at two judged syncs or the catalog doubled, offered saves re-tagged first, retries at most 2), all 24 `subjects` commands in "All commands", and "the size rules have no setting".

S2 (AC-003) over README.md and docs/subjects.md, the same 518-word list (`test-fixtures/f011/owner/words.json`, never copied out), whole word, case-insensitive: README.md 30 words, docs/subjects.md 4, every one a generic word used generically: bookmarks, ai, cli (`npm run cli`), markdown, skill, skills, agent, agents, typescript, bm25, privacy, tutorials (kind note), claude (Claude Code), retrieval (a paper title), db, local, sqlite, nodejs (nodejs.org), podcast (kind note), api, macos, linux, windows, research (paper kind), prompts, html, md, offline, twitter, git. The old README's named people, projects and topics (pre-emptive list) have 0 hits in all four files. A topic-word example that could be one of hers was replaced before the check (`field-guides` / `field-guide`).

S3 (AC-004), each README and docs/subjects.md command, on `readme-s3` unless noted:
- Ran: `--version` (0.1.0), `--help`, `subjects --help` (24 commands, matching AGENTS.md's `# Subcommands`), `npx tsx --no-warnings src/cli.ts --version` and `npm run cli -- --version` (0.1.0), `ingest exports` (first import, block pasted), `status`, `errors`, `partials`, `search glaze` (block pasted), `search glaze --status all` (4), `search glaze --folder Pottery --status all` (2, no crash), `search "" --kind social-post` (2), `search "" --partial dead_link --status all --limit 100` (runs, 0 here), `search ""` (refused), `search "" --kind github-repo --status all` (2, old name), `sql` kind count, `sql "DELETE ..."` (refused), `kinds` and `kinds --json` (21), `reclassify` (0 updated), `rebuild-fts` (10 rows), `subjects counts` (refused `list_not_set` with the size line; after tagging, the counts), `titles`, `gather`, `sample`, `summaries`, `propose` (stored with the band warning "1 to 1"), `list`, `set` ("without a trial"), `queue --limit 3`, `tag` (refused `quote_not_found`, then the resend stored the save unsure `quote_failed`), `search "" --subject "birdwatching" --status all` (4 plus 1 unsure, pasted), `search "birdwatching" --status all` (4), `digest --write` before consolidate (`consolidation_due`), `consolidate` (Retired: none) twice, `digest --write` (pasted in docs), `digest`, `wishes`, `change` rename + notes (pasted), `log`, `undo` with no asker (refused), `undo --asked-by user` (one change), `review`, `undo-batch` (10 tags removed), re-`ingest exports` (notes items repeated: 6 for 3 links; errors listed twice: the Limits bullet holds), `ingest` of a new one-link notes file (the `Subjects (list set)` block, pasted), `new-words`, `upkeep` twice (second: "judged once per sync"), `list --out` twice (`file_exists`), `subjects tag --help`, `install-skill` with `HOME` and `USERPROFILE` on `readme-s3/fakehome` (both folders written, SKILL.md and subject-run.md). `readme-s3m`: `change` split, merge into "Ceramics" (`unknown_subject`), merge `Shorebirds` into `Birding` (stored), `undo` of the merge. `readme-skip`: empty, binary and link-less files shown with ✗; hidden folder and `node_modules` passed over.
- Covered by run 02's S1 on the same code, not re-run here: `consolidate --keep` and the split review (S1c), `add-wished`, `queue --retag` and `tag --retag` (S1b), `trial`, `trial-tags`, `single-run` (S1a-trial).
- Not run (install steps that change the global setup, or tools not installed here): `git clone`, `npm install`, `npm link`, `npm install -g .`, `claude --plugin-dir`, `pi install`. Checked against `package.json` (`bin`, `scripts.cli`, `files`) and FEATURE-030's evidence.
- Example placeholders: `~/my-exports` (run as `exports`), `<file>`, `<batch-id>`, `<reason>`.
- AGENTS.md: `# Subcommands` matches `pre-kompl --help` and `subjects --help`; every file in `src/`, `src/parsers/` and `src/sources/` is named in the layout.

Findings (no product defect): none new. The `quote_not_found` message still offers "or answer subject null with a wish" (run 02's note, for FEATURE-036 transcripts).

## Checkpoint / Resume

Incomplete Tasks: none
Blockers: none
Known risks: the README and skill wording are the owner's call (MT-012, MT-013); FU-063
Safe resume command: N/A - closed
