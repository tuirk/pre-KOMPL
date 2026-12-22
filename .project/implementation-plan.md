# Feature Implementation Plan

## Target

Feature ID/title (tasks.yml holds its AC, Tasks, and done_when): FEATURE-013 Upkeep after each sync - wishes, re-tags, retries and retirement (EPIC-003). Nested Tasks in order: TASK-034 (wishes become new subjects, and the re-tag list), TASK-035 (retries and retirement, after TASK-034), TASK-036 (a new proposal on a set list, after TASK-034).
Weekly branch / feature branch: week-02-subjects-current (tip f9faaf2) / feature-FEATURE-013-upkeep (worktree D:/pre-kompl-wt/FEATURE-013, HEAD f9faaf2)

## Scope Control

North star: once the list is set, the agent's upkeep run keeps it current without the user. Every list or tag change goes through code checks, is logged, and can be undone. The one exception is the list replacement, which is trial history like the first `list_set`.

Scope in:
- TASK-034, wishes and re-tags:
  - `subjects wishes` gives the no-fit saves' wishes as JSON.
  - `subjects add-wished <file>` takes the agent's grouping by meaning. A group on at least `--min-saves` saves (default 3, D-004) becomes a set subject with origin `wish`, but only if the whole set list plus the new subjects pass FEATURE-005's list rules. It is logged as an `add` row and undone by `subjects undo`.
  - `subjects queue --retag` lists the re-tag offer: unsure saves; no-fit saves whose tag is older than a wish-born subject; and saves whose own text names a newer wish-born subject or one of its words.
  - `subjects tag --retag` stores re-tags. Each one replaces the save's live tag, and the old row is logged. This is FU-019's superseding rule.
  - `undoBatch` puts replaced rows back.
- TASK-035, retries and retirement:
  - An unsure save is offered for a retry while fewer than 2 live re-tag batches have replaced an unsure tag of it. After that it stays unsure and is not offered (`retry_limit`).
  - `subjects upkeep` opens an upkeep run and records it in `meta`. A set subject that was empty at the previous run and is empty at this one is retired through FEATURE-006's `retire` (asked_by `run`, logged, undone by `subjects undo`).
  - The command prints the run's checklist.
- TASK-036, a new proposal on a set list. When the re-proposal flag is set:
  - `subjects propose` on a set list stores one new proposal as a staged `reproposal` row. The set list stays in use, and the flag clears inside the same transaction (FU-030).
  - `subjects trial`, `trial-tags`, `single-run`, a re-proposal fix round through `subjects propose`, and `subjects set` run the same rules on the staged list.
  - When the list is set, kept identifiers keep their tags and their topic groups. Dropped subjects are retired and their live tags deleted, so those saves return to the tagging queue. A new `list_set` row moves FEATURE-010's review baseline (FU-038).
- Docs: README subject command section, AGENTS.md (subcommands and code layout for the two new modules), and `docs/decisions/subject-design.md` (a FEATURE-013 section with the rule ids).

Scope out:
- The skill text. Teaching is FU-041, for FEATURE-011, with FU-020, FU-033 and FU-037.
- Scheduling or triggering upkeep from `ingest`. The agent runs `subjects upkeep`.
- Re-tag offers for subjects created by a re-proposal, a split or a correction (FU-042).
- A command to abandon an open re-proposal (FU-042).
- FU-040 near-duplicate checks.
- Any schema step, `FTS_SCHEMA_VERSION` change, new table or new dependency.
- Any network, LLM or API key.
- Any change to `src/parsers/twitter-parser.ts`.

Operating constraints:
- TypeScript strict and ESM, with `.js` imports.
- `better-sqlite3`, synchronous, one transaction per write.
- Every writer of `subjects`, `topic_groups`, `topic_group_variants` or `subject_tags` calls `syncSubjectFts(db)` inside its transaction (FU-032).
- One live batch tag per save, always (FU-019).
- Newest-first exact undo (FEATURE-006): a reversal checks the rows still look as the change left them, else `state_changed`.
- A non-user change never alters a fact a live user change set (`protected_user_change`).
- Comments explain why. No test runner, linter or new dependency.
- Smoke runs never read or load `.env`. The worktree has none, checked at planning: re-check with `test -e .env && echo STOP || echo ok`.
- Every CLI call runs with GITHUB_TOKEN, YOUTUBE_API_KEY and FIRECRAWL_API_KEY unset. No model or paid service is called. Every agent answer is hand-written JSON.

Measurable Feature done definition:
- S1 to S3 below pass, as recorded in `.project/features/FEATURE-013.md`. Specifically:
  - one wish group of 4 saves becomes a subject, is logged and is undone; a 2-save group is not added;
  - the re-tag offer holds the no-fit saves, the unsure saves and a save whose title names the new subject;
  - a re-tag batch replaces tags and its undo restores them exactly;
  - an unsure save is offered after 0 and 1 retries, not after 2, and a third retry is refused `retry_limit`;
  - a subject empty at two upkeep runs is retired and undo brings it back; a wish subject created after run 1 is not retired at run 2;
  - a flagged re-proposal goes through the list rules, a two-run trial and one fix round. After `set`, the kept ids' live tags equal the snapshot taken before the proposal, and the dropped subject's tagged saves are in `subjects queue`.
- S4 regression passes and `npm run typecheck` exits 0.

## Baseline and Regression

Known-good state: f9faaf2 (FEATURE-010 squash on week-02-subjects-current). `npm run typecheck` passed at FEATURE-010 close (2026-12-22 21:55). The worktree is clean except for project memory, which is expected.

Protected flows:
- Never-drop. This Feature writes no Instance or Item.
- The owner's real catalog `D:\notes\pre-kompl-catalog\catalog.db` is only copied, never opened.
- No upgrade step is added, so the backup-first upgrade is untouched.
- No network in `search` and `rebuild-fts`. No LLM or key in pre-KOMPL (NFR-1).
- The first-time subject chain (sample, summaries, propose, trial, trial-tags, single-run, set) behaves as before when no re-proposal is open.
- FEATURE-008's plain `subjects tag` refusals (`already_tagged`, `covered_by_topic`) without `--retag`.
- FEATURE-006 undo semantics (`cannot_undo` for trial history, `state_changed`, `protected_user_change`).
- FEATURE-010's `tags_follow` and import step.
- FEATURE-009's index kept in line with the subject tables.
- FEATURE-012's counts, flag and digest.

Pre-feature checks (S0 step 1, before any edit):
1. `npm run typecheck` exits 0.
2. `test -e .env && echo STOP || echo ok` prints ok.
3. `git status --short` shows only `.project/` changes.
4. Copy the owner's catalog (all three files, per quality-policy.md) into `test-fixtures/f013/owner-a/` and record `status` with the unchanged code (S4's baseline).

Post-feature regression expectations:
- The first-time chain in S0, run with the new code, completes as it did for FEATURE-010/012: it stores and sets the list, and its JSON keys are unchanged.
- `subjects tag` without `--retag` still refuses an already tagged save with `already_tagged`.
- During an open re-proposal, `subjects queue`, `tag`, `counts`, `digest --write`, `search --subject` and `subjects change` keep working on the old list. `tagGate` passes whenever a set subject exists.
- `subjects log` still names the next undo truthfully.
- On a fresh copy of the owner's catalog, `status` gives the same counts as on the copy recorded with the unchanged code (pre-feature check 4).

## Delegated Research Evidence

Planning intensity: local-only.
Research packet(s): none launched. Rationale from the packet: wishes, grouping, re-tag lists, retries, retirement and the re-proposal run are local code over the catalog through the existing better-sqlite3 driver, the list rules and the trial. No outside API is involved, so no current external fact could change the plan.
Source date/version scope: N/A.
Decision implications: none.
Uncertainty/conflicts: none external. Re-research trigger: none expected; only if the builder had to call an outside service, which is out of scope.

## GitNexus / Repository Evidence

Index or fallback status:
- The GitNexus index for pre-KOMPL is at 5d63770, 3 commits behind f9faaf2 (FEATURE-030, FEATURE-009, FEATURE-010).
- It was not rebuilt (QUIRK-001, and the packet says not to rebuild from this run).
- Graph impact was used for symbols whose call shape predates those commits.
- FEATURE-009 and FEATURE-010 code was read directly: `syncSubjectFts`/`subjectLinksSql` in `src/db.ts`; `followTags`, `reverseFollow`, `undoLast`, `undoTarget`, `listProblems` and `userFacts` in `src/subject-corrections.ts`; `afterImport`, `reviewList` and `listSetAt` in `src/subject-import.ts`.

Relevant flows (impact, upstream):
- `trialState`: CRITICAL by reach. 6 direct callers: `cmdSubjectsPropose`, `tagGate`, `loadTrial`, `cmdSubjectsTrialTags`, `cmdSubjectsSingleRun` and `cmdSubjectsSet`, reaching queue, tag, counts and digest through `tagGate`. This plan changes only how it decides `list_set` (TASK-036).
- `tagGate`: CRITICAL by reach. 5 direct callers: `cmdSubjectsQueue`, `cmdSubjectsTag`, `judgeReproposal`, `cmdSubjectsCounts` and `cmdSubjectsDigest`. The only change is an early pass when a set subject exists. That is the result every caller already gets after a list is set.
- `findTrialSample`: 7 direct callers. Unchanged; it still returns the newest trial.
- `coveredByTopicMapping`: CRITICAL by reach (`saveSubjectStates`, `trialCandidates`, the harness `scoreRun`). Unchanged by design: a staged re-proposal writes no topic-group rows, so proposed subjects cover nothing while the old list is in use.
- `storeProposal`: LOW, only `cmdSubjectsPropose`. Unchanged; the set-list proposal has its own store.
- `undoBatch`: LOW in the graph (`cmdSubjectsUndoBatch`, and the `tag_batch` reversal inside `undoLast`). It gains the restore of replaced rows.
- `applyChanges`: LOW, only `cmdSubjectsChange`. Reused unchanged by upkeep retirement with asked_by `run`.
- `saveSubjectStates`: CRITICAL by reach. Not changed, only called.

Affected areas:
- New `src/subject-upkeep.ts`: `wishes`, `add-wished`, `upkeep`.
- New `src/subject-reproposal.ts`: the open re-proposal, the staged list, the set-list proposal, its fix round and the replacement.
- `src/subject-tagging.ts`: the re-tag offer, `--retag` on `queue` and `tag`, the `undoBatch` restore and the `tagGate` early pass.
- `src/subject-corrections.ts`: the `add` action and its reversal; `describe` for `add` and `reproposal`; `reproposal` added to the trial-history set; `readLog` abbreviates a re-tag batch's `old`; `userFacts`/`factLabel` exported.
- `src/subject-trial.ts`: `trialState`, the re-proposal branches in `cmdSubjectsTrial`, `loadTrial`, `cmdSubjectsTrialTags`, `setList` and `cmdSubjectsSet`.
- `src/subject-list.ts`: the `cmdSubjectsPropose` set-list gates.
- `src/subject-digest.ts`: `judgeReproposal` does not judge while a re-proposal is open.
- `src/cli.ts`, README.md, AGENTS.md, `docs/decisions/subject-design.md`.

Impact/re-check triggers for builder and reviewer:
- If the builder needs to edit `saveSubjectStates`, `coveredByTopicMapping`, `subjectLinksSql`, `topicSubjects`, `checkTag` or `checkListRules`, stop and re-run impact. Those readers must stay alike, and the design avoids touching them.
- Touching `SCHEMA_STEPS` or `FTS_SCHEMA_VERSION` is out of scope.
- If the first-time chain in S0 changes any output or refusal, stop and diff `trialState`/`tagGate`.
- At week close, run `detect_changes` over the week's diff after `npx gitnexus analyze --index-only` from the main checkout (QUIRK-001, D-011).

## Surface Map

CLI contract (additive; existing commands keep their behaviour when no new flag is given and no re-proposal is open):
- `pre-kompl subjects wishes [--json]`: reads only, behind the `tagGate` gate.
  - Lists live no-fit tags (`batch_id` not null, outcome `no_fit`, wish not null), leaving out those whose tag id a live `add` row already used.
  - JSON: `{ saves: [{ save, title, wish, tag, batch }], wishes: [{ wish, saves }], used: <n> }`. `wishes` is a tally by `norm`; grouping by meaning is the agent's job.
- `pre-kompl subjects add-wished <file|-> [--min-saves <n>] [--json]`.
  - Input: `{ "subjects": [ { "name", "for", "not_for", "variants"?: [..], "saves": [save ids] } ] }`.
  - Rule ids:
    - gates `no_trial`, `trial_not_complete` and `list_not_set` (from `tagGate`), plus `reproposal_open`;
    - input checks `bad_shape`, `not_a_wish` (not a live no-fit tag with a wish), `wish_already_used` and `save_in_two_groups`;
    - every list-rule id, from the whole set list plus the new subjects.
  - Groups under the threshold are not added and are returned in `below_threshold`; that alone is not a refusal.
  - Output JSON: `{ changed, batch, added: [{ id, name, change_id, saves }], below_threshold: [{ name, saves }], retag_offer: <n> }`.
- `pre-kompl subjects queue --retag [--limit <n>] [--json]`: the re-tag offer, in instance-id order. Each save has the queue's evidence fields plus:
  - `current { outcome, subject_id, subject_name, wish, unsure_reason, batch }`;
  - `reasons[]`, each one of `retry`, `no_fit_after_new_subject` or `names_new_subject`;
  - `new_subjects[]` and `retries`.
  - Top level adds `offer: "retag"` and `not_offered: { retry_limit: <n> }`.
- `pre-kompl subjects tag <file|-> --retag [--min-own-text <n>] [--json]`. New refusals:
  - `not_offered`: the save is not on the offer. If it is not yet tagged, the message says to send it in a plain batch;
  - `retry_limit`: an unsure save already retried twice.
  - A plain batch's `already_tagged` message gains a hint about `queue --retag`.
- `pre-kompl subjects undo-batch <id>`: for a re-tag batch it also prints how many earlier tags were restored or left out.
- `pre-kompl subjects upkeep [--json]`: opens an upkeep run, behind the same gates.
  - JSON: `{ run, at, retired: [{ id, name, change_id }], kept: [{ id, name, rule }], empty: [ids], retire_skipped: <reason|null>, checklist: { not_yet_tagged, wishes, retag_offer, retry_limit, review_words, reproposal_flag } }`.
  - The plain text ends with the run's steps in order: tag the queue; group wishes with `add-wished`; re-tag with `queue --retag` and `tag --retag`; when the flag is set, one new proposal with `subjects propose` (inputs: `subjects new-words --json`, `subjects wishes --json`, `subjects counts --json`), then trial, fix round and set; end with `subjects digest --write`.
- `pre-kompl subjects propose` on a set list:
  - with the flag set and no open re-proposal, it stores the re-proposal. The JSON is the existing StoreResult plus `reproposal: true`, with `dropped` meaning set subjects to be dropped at set;
  - without the flag it refuses `list_is_set`, as before, with a pointer to `subjects counts`;
  - with an open re-proposal it refuses `reproposal_waiting` (no trial drawn yet), `trial_in_progress` or `fix_round_used`, or takes the re-proposal's one fix round;
  - a proposal that would drop, rename or re-note a subject, or move a topic group, whose fact a live user change set is refused `protected_user_change`.
- `subjects trial`, `trial-tags`, `single-run` and `set` work on an open re-proposal's staged list with the same shapes. `subjects set` adds the refusal `no_trial` when the re-proposal's trial is not drawn yet.

Change log (`subject_changes`, additive actions):
- `add`: asked_by `run`, `chg_` batch, subject_id the new id, old_json NULL. new_json `{ name, for, not_for, groups: [group ids], words, from_wishes: [{ save, tag, wish }], min_saves }`. Undoable.
- `tag_batch` for a re-tag: `old_json { replaced: [full subject_tags rows] }`, and new_json gains `retag: true` and per tag `replaced { tag, outcome, subject_id }` and `offer: reasons`.
  - `tag_batch_undo` gains `restored` and `not_restored`.
  - `readLog` shows `old` of a re-tag batch as `{ replaced: <n> }`.
- `retire` rows from upkeep: the existing FEATURE-006 shape, asked_by `run`.
- `reproposal`: asked_by `agent`. old_json is the set list snapshot `[{ id, name, for, not_for, topic_groups: labels }]`. new_json is `{ subjects: [{ id, name, for, not_for, groups: [keys], kept }], kept, new, dropped: [ids] }`. It is trial history (`cannot_undo`).
- `fix_round` during a re-proposal: new_json `{ trial, reproposal: true, subjects: <staged list as above>, kept, new, retired_ids }`.
- `list_set` after a re-proposal: the existing record plus `reproposal: true` and `replaced { kept, new, dropped, old: <set list snapshot>, tags_returned: [full rows], groups: { kept, moved, deleted, inserted }, kept_user_changes: [fact keys] }`.

Data/state:
- New `meta` key `subject_upkeep_runs`: `{ runs: [{ run, at, empty: [ids], retired: [ids], kept: [{ id, rule }] }] }`, last 20 kept. It lives in `meta` for FEATURE-012's reason: it is not an undoable change.
- New subject origin `wish`.
- No new table, column or schema step.

Agent behaviour: new upkeep commands. Teaching is deferred (FU-041).

Docs: README, AGENTS.md and `docs/decisions/subject-design.md`, as in Scope in.

## Test Plan

Smoke runs (one real run per AC; the builder writes down what it saw in the Feature record).

Shared environment for every product call (Git Bash, from `D:/pre-kompl-wt/FEATURE-013`):

```bash
F=test-fixtures/f013
K="env -u GITHUB_TOKEN -u YOUTUBE_API_KEY -u FIRECRAWL_API_KEY PRE_KOMPL_DB=D:/pre-kompl-wt/FEATURE-013/$F/s/catalog.db PRE_KOMPL_HOME=D:/pre-kompl-wt/FEATURE-013/$F/s"
$K npx tsx --no-warnings src/cli.ts <subcommand>
```

The input shapes for propose, summaries, trial runs, batches and changes are in `D:/pre-kompl-wt/FEATURE-010/test-fixtures/f010/` (`propose.json`, `summaries.json`, `run1.json`, `batch1.json`, `c_*.json`).

- S0, setup on an offline synthetic catalog. It is made up, so it holds no personal data, and it runs fast.
  1. Run the pre-feature checks.
  2. Write `$F/catalog.json` and `$F/answer-key.json` in the harness format (`harness/README.md`), about 32 made-up `https://example.org/...` saves:
     - G1 to G6 gardening; G6's title contains the word "beekeeping" (for example "Planting a pollinator garden for beekeeping");
     - B1 to B5 bread baking;
     - C1 to C5 cycling;
     - H1 to H4 about bees, with no "beekeeping" word in their titles;
     - O1 to O3 about paper folding;
     - D1 and D2 with `link_state` `dead`;
     - X1 and X2 fitting nothing.
  3. Load it: `npx tsx --no-warnings harness/known-answer.ts load $F/catalog.json $F/answer-key.json --db $F/s/catalog.db`.
  4. Run the first-time chain with the NEW code: `subjects sample --size 10`, `summaries`, then `propose` with 4 subjects: Gardening, Bread baking, Cycling, and Chess openings, which no save fits. Then `trial --size 6`, `trial-tags` run 1, `single-run`, and `set` if a threshold was crossed.
  5. Tag every save through `queue --json` and `tag`:
     - G1 to G6 with Gardening (G6 quoting "pollinator garden");
     - B with Bread baking, and C with Cycling;
     - H1 to H4 no-fit, with wishes "Beekeeping", "Beekeeping", "Bees and honey" and "Keeping bees";
     - O1 to O3 no-fit, with wishes "Origami", "Paper folding" and "Origami";
     - D1 and D2 with Gardening and a quote: unsure, `dead_page`;
     - X1 and X2 no-fit with wishes.
  6. Snapshot the live tags: `sql "SELECT id, instance_id, subject_id, outcome, batch_id, created_at FROM subject_tags WHERE batch_id IS NOT NULL ORDER BY id" --json`. Also take `subjects counts --json`.
- S1, AC-001 and AC-002 (TASK-034):
  1. `subjects wishes --json` lists H1 to H4, O1 to O3, X1 and X2, with the tally.
  2. `add-wished` with groups "Beekeeping" [H1 to H4] and "Origami" [O1, O2]:
     - Beekeeping is added (state set, origin `wish`), with an `add` row asked_by `run` in `subjects log`;
     - Origami is in `below_threshold` and not added.
  3. Refusals, each writing nothing; the save checks run on every group before the threshold split and the list rules:
     - a group named "Gardening" on X1, X2 and O3 gives `duplicate_name`;
     - a group holding B1 gives `not_a_wish`;
     - Beekeeping's saves sent again give problems that include `wish_already_used`.
  4. `subjects undo --asked-by agent`: Beekeeping is gone from `subjects list`, the log has an `undo` row, and `wishes` lists H1 to H4 again. Then re-add Beekeeping.
  5. `subjects queue --retag --json` holds:
     - H1 to H4, X1, X2, O1 to O3 (`no_fit_after_new_subject`);
     - D1 and D2 (`retry`, retries 0);
     - G6 (`names_new_subject`, current outcome subject Gardening).
     It holds no B or C save and no other G save.
  6. `tag retag1.json --retag --json`:
     - H1 to H4 go to Beekeeping with quotes from their titles, and G6 to Beekeeping quoting "beekeeping". The batch is stored with 5 replaced rows;
     - `review --subject Beekeeping` shows the 5, and `review --subject Gardening` no longer has G6;
     - `search "" --subject Beekeeping --json` lists the 5 (the index is in step);
     - `queue --retag` no longer lists them.
  7. `undo-batch <that batch>` reports 5 restored. The live-tag snapshot again equals the one taken just before step 6 (row ids included). Send `retag1.json --retag` again.
  8. `tag` (no `--retag`) on H1 is refused `already_tagged` with the new hint. `tag --retag` on B1 is refused `not_offered`.
- S2, AC-003 and AC-004 (TASK-035):
  1. Retries, one D1 batch at a time:
     - `tag --retag` D1 → stored, still unsure `dead_page`; `queue --retag --json` shows D1 retries 1;
     - again → D1 is no longer listed, and `not_offered.retry_limit` counts it;
     - a third `tag --retag` D1 is refused `retry_limit`.
  2. `subjects upkeep --json`: run 1, empty [Chess openings], nothing retired.
  3. `add-wished` "Origami" [O1, O2, O3] is added after run 1. Leave the O saves un-re-tagged.
  4. `subjects upkeep --json`: run 2 retires Chess openings (a `retire` row by `run` in the log). Origami is empty but stays set; it was not in run 1's list.
  5. `subjects undo --asked-by agent`: Chess openings is set again.
  6. `subjects upkeep --json`: run 3 keeps Chess (`kept` with rule `kept_after_undo`) and retires Origami (empty at runs 2 and 3).
- S3, AC-005 (TASK-036):
  1. Tag every save left in `subjects queue`, so that `not_yet_tagged` is 0.
  2. `subjects counts --max-share 10 --json` sets the flag.
  3. User mark: `subjects change` with `{ asked_by: "user", changes: [rename "Bread baking" -> "Breadmaking"] }`. A proposal naming "Bread baking" instead of "Breadmaking" is refused `protected_user_change`, and the flag stays set.
  4. Snapshot the live tags again. Then `subjects propose repro.json` keeps Gardening, Breadmaking, Beekeeping and Chess openings by name, drops Cycling and adds Woodworking. It is stored with `reproposal: true`, kept 4, new 1, dropped 1.
     - `counts --json` shows the flag clear with `cleared_at`, and "not judged: a new proposed list is already waiting".
     - A second `propose` is refused `reproposal_waiting`.
  5. The old list stays in use: `queue --json` passes its gate; `search "" --subject Cycling` still lists C1 to C5; `digest --write` writes.
  6. `subjects trial --size 6 --json` gives a new sample id. The runs' list orders hold the staged ids: Gardening's old id, and Woodworking's new id, which is `proposed` in `subjects list`. The notes come from the staged list.
  7. `trial-tags` run 1, then run 2 (`fresh_context: true`), with enough no-fit answers to cross 20%. The result says one fix round is allowed.
  8. The fix round: `subjects propose fix.json`, which renames Woodworking to "Woodwork and carpentry". There is a `fix_round` row, the old Woodworking row is retired, and the new name has a new id.
  9. `subjects set` replaces the list:
     - `subjects list --json`: the four kept ids are unchanged and set, Cycling is retired, and "Woodwork and carpentry" is set;
     - live tags on the kept ids equal the step 4 snapshot;
     - C1 to C5 are in `subjects queue --json`;
     - `subjects log` shows `reproposal`, `fix_round` and `list_set` with its `replaced` block;
     - `subjects undo --asked-by agent` is refused `cannot_undo`;
     - `subjects new-words --json` shows `list_set_at` as the new row's time;
     - `search "" --subject Cycling` errors with "no set subject";
     - `subjects digest --write` ends the run.
- S4, regression:
  1. Before the first edit (pre-feature check 4), copy the owner's catalog (all three files) into `$F/owner-a/` and run `status` on it. After the build, make a second fresh copy into `$F/owner-b/` and run `status` on it with the new code. The counts are equal.
  2. S0 step 4 completing is the first-time chain regression; note any output difference.
  3. `npm run typecheck` exits 0.

Tests to write, and only these: none. There is no test runner (AGENTS.md; one needs the owner's yes), and every AC is shown by the smoke runs above.

New harness, grader, fixture, smoke-script, or check-tool files, and only these:
- No script.
- The git-ignored scratch inputs in `test-fixtures/f013/`: `catalog.json` and `answer-key.json` (about 70 lines), plus about 15 small hand-written JSON input files.
- Why: the AC need saves whose titles and link states are chosen, a list with a subject no save fits, and a fully tagged catalog for the flag. The existing `harness/known-answer.ts load` builds exactly that offline, with no personal data and no network. A copy of the owner's 394-save catalog would need hundreds of hand-written tags before the flag can be judged.

Manual checks for the user: none. Every AC has smoke proof.

Not tested, and why:
- `names_new_subject` through a topic-word variant: harness catalogs store no GitHub topics, so wish subjects there hold no words. The name path runs, and the variant path is the same `checkQuote` loop over stored words. Reviewer attention item 3.
- A user change made while a re-proposal is open, which wins at set (`kept_user_changes`): an edge. Reviewer attention item 5.
- Large-catalog speed: the offer reads each tagged save's evidence once per call, about 400 saves at most today.

Budget:
- About 850 product lines:
  - `subject-upkeep.ts` about 260;
  - `subject-reproposal.ts` about 260;
  - `subject-tagging.ts` about 110;
  - `subject-corrections.ts` about 80;
  - `subject-trial.ts` about 60;
  - `subject-list.ts` about 25;
  - `cli.ts` about 45;
  - `subject-digest.ts` about 3.
- Plus about 45 doc lines.
- Verification: no code, about 250 lines of git-ignored JSON inputs. That is well under half.
- By Task: TASK-034 about 380, TASK-035 about 140, TASK-036 about 330.

Full suite: runs once, at feature-close. There is no suite. `npm run typecheck` is the one gate, and the reviewer, `detect_changes` and the close type-check run at week close (D-011).

Carry-forward rule:
- If one builder run can't finish, close after TASK-034 and TASK-035 (AC-001 to AC-004, S0 to S2 and S4), and carry TASK-036 (AC-005) forward. TASK-036 touches the most critical code (`trialState`, `tagGate`).
- Build in Task order and type-check after each Task, so a partial close is clean.
- Nothing in TASK-034 or TASK-035 depends on TASK-036, except one TASK-035 line: upkeep skips retirement while a re-proposal is open. That line reads `openReproposal`, and a stub returning null is fine until TASK-036 lands.

## Task-Ordered Implementation Steps

### TASK-034

Change:
1. `src/subject-corrections.ts`:
   - Export `userFacts` and `factLabel`, unchanged; TASK-036 uses them.
   - Add `export function addSubjects(db, entries: Array<{ name; for; not_for; variants: string[]; from_wishes: Array<{ save; tag; wish }>; min_saves }>, askedBy: AskedBy): { changed: true; batch; added: Array<{ id; name; change_id }> } | { changed: false; problems }`.
     - First, pure: build the set list as `listProblems` reads it, plus the new entries, and run `checkListRules`. Map "subject N" positions back to set ids, or to the new entry's name.
     - Then one transaction:
       - insert each subject (state `set`, origin `wish`);
       - insert topic groups for its group keys, with every word of the group as in `storeProposal`;
       - write `logRow(db, now, "add", id, null, { name, for, not_for, groups, words, from_wishes, min_saves }, askedBy, chg_batch)`;
       - run `listProblems` as a safety check, where a Refusal rolls back;
       - call `syncSubjectFts(db)`.
   - `REVERSALS.add`:
     - check: the subject exists, is `set` and has origin `wish`. No `subject_tags` row of any kind references it; otherwise "`<id>` has tags", and newest-first undo means newer batches go first. It holds exactly the logged group ids;
     - apply: delete its variants, groups and subject row, and return `{ deleted_subject }`.
   - `describe`: an `add` case, and a `reproposal` case (TASK-036).
   - `readLog`: abbreviate a `tag_batch` row's `old` to `{ replaced: n }`.
2. `src/subject-tagging.ts`:
   - `export function retagOffer(db, opts?): Map<string, { reasons; new_subjects; retries; current: TagRow }>`. It covers live batch tags only (state subject, unsure or no_fit). Wish-born subjects W are set subjects with origin `wish`, with their stored words and `created_at`.
     - unsure → `retry`;
     - no_fit, when any W has `created_at` > the tag's `created_at` → `no_fit_after_new_subject`;
     - any live tag whose save's own text names a newer W, by `checkQuote(name or word, evidence).found_in !== null` → `names_new_subject`.
   - `cmdSubjectsQueue` with `opts.retag`: the same evidence shape, plus `current`, `reasons`, `new_subjects`, `retries` and `offer: "retag"`.
   - `cmdSubjectsTag` with `opts.retag`:
     - every save must be on the offer: topic → `covered_by_topic`; else `not_offered`;
     - the same subject, quote and wish checks; `checkTag` only, with no `trial_disagreed` rule, because a re-tag is a fresh answer with the current list;
     - in one transaction: read each save's live row, delete it, insert the new row, log `tag_batch` with `old_json { replaced }` and new_json `retag: true` plus `replaced`/`offer` per tag, then `syncSubjectFts`.
     - Without `--retag`, behaviour is unchanged apart from the hint in the `already_tagged` message.
   - `undoBatch`: after deleting the batch's rows, read `old_json.replaced`. Re-insert each row with its own id, unless its batch was undone (a small local query, as in `batchUndone`) or the save has a live tag. Count `restored` and `not_restored` in the `tag_batch_undo` row and in the return value. Update the header comment: a re-tag batch replaced live tags. `cmdSubjectsUndoBatch` prints the restore counts.
3. New `src/subject-upkeep.ts`, with a header comment on what upkeep is and what it writes:
   - `cmdSubjectsWishes`.
   - `cmdSubjectsAddWished(file, opts)`:
     - parse the input;
     - gate with `tagGate`, then the `reproposal_open` stub (`openReproposal` from TASK-036, or a local `() => null` until then);
     - validate saves against the live no-fit wish tags, and against tag ids already used by live `add` rows (`from_wishes`);
     - split groups by `--min-saves` (default `DEFAULT_MIN_SAVES`);
     - call `addSubjects(db, entries, "run")` when any group passes;
     - print the result, with `retag_offer` from `retagOffer(db).size` and the `queue --retag` pointer.
4. `src/cli.ts`: `subjects wishes`, `subjects add-wished <file>` with `--min-saves`, and `--retag` on `queue` and `tag`.

Proof: S0 and S1.
Rollback/escape hatch: the Task is additive. Revert its files. Catalogs keep `add` rows, which an older build shows as the bare action name, and wish subjects stay as plain set subjects. Re-tag `tag_batch` rows with `old_json` are undone correctly only by this build, so undo them before any revert.
Precision policy:
- `names_new_subject` is a whole-word loose match, the quote check's rules, in the save's own text.
- Missed inflections ("bees" for "Beekeeping") are not fixes: those saves reach the agent as no-fit saves anyway.
- Over-matches (a short or common name) only cost the agent a look; they become a follow-up only if the owner reports token waste.

### TASK-035

Change:
1. `src/subject-tagging.ts`:
   - `retriesOf(db): Map<save, number>`: for each `tag_batch` row with `undone_at IS NULL` and `old_json.replaced`, count each replaced row whose outcome was `unsure`.
   - In `retagOffer`, an unsure save with retries ≥ 2 gets no offer for any reason, and is counted in `not_offered.retry_limit`.
   - `cmdSubjectsTag --retag` refuses such a save with `retry_limit`: "<save> stays unsure: it was retried twice with the list (FR-31)".
2. `src/subject-upkeep.ts`: `cmdSubjectsUpkeep(opts)`.
   - Gate with `tagGate`. Read `meta.subject_upkeep_runs`; the previous run is its last entry.
   - `empty` = set subjects with 0 in `catalogCounts(db).per_subject` and no live unsure tag.
   - When a re-proposal is open, `retire_skipped` is "a new list is being proposed".
   - Otherwise, for each id in empty ∩ previous.empty:
     - an undone `retire` row asked_by `run` for it → kept `kept_after_undo`;
     - it would leave no set subject → kept `last_subject`;
     - else `applyChanges(db, [{ action: "retire", subject: id }], "run")`. Changed → retired; refused → kept with the first problem's rule, for example `protected_user_change`.
   - Write the run record: run number, ISO time, `empty` as found at the start of this run (retired ones included, so a retirement undone later is still seen as empty at the next run and meets `kept_after_undo`), retired, kept; keep the last 20.
   - Build the checklist:
     - `subjectCounts(db).not_yet_tagged`;
     - the wishes count (the `wishes` logic);
     - `retagOffer` size and retry-limit count;
     - `reviewList(db, DEFAULT_MIN_SAVES).words`;
     - `reproposalFlag(db).set`.
   - Print the run, the retired and kept subjects, the checklist and the ordered steps.
   - Subjects added during a run are first judged at the next run. A new subject therefore has its own run and the next one to gather saves before it can be retired (the backlog's risk note).
3. `src/cli.ts`: `subjects upkeep`.

Proof: S2.
Rollback/escape hatch: revert. The `meta` key is ignored by older code. Upkeep retirements are ordinary `retire` rows that `subjects undo` reverses.
Precision policy:
- "No saves" counts sure tags, topic-word saves and unsure tags. A subject holding only unsure tags is not retired, because retiring would return them to the queue for a weak reason.
- A subject the user retired-and-restored, or whose upkeep retirement was undone, is never retired by upkeep again. As with FEATURE-010's undone joins, undoing counts as the review.

### TASK-036

Change:
1. New `src/subject-reproposal.ts`, with a header comment on why the list is staged (`topic_group_variants.variant` is a primary key, and the old list stays in use until the new one is set):
   - `openReproposal(db)`:
     - the newest `reproposal` row whose id is greater than the newest `list_set` row's id, or null;
     - its trial is the newest `purpose = 'trial'` sample with `created_at` ≥ the row's `changed_at`, or null;
     - its staged list is the `fix_round` row naming that trial (with `reproposal: true`) if there is one, else the row's `subjects`.
   - `guardUserFacts(db, staged, sinceChangeId?)`, using the exported `userFacts`/`factLabel`. These are refused:
     - dropping a set subject with any live user fact;
     - an exact name change or a note change on a kept subject whose name or note the user set;
     - a group key whose stored group has an `owner:` fact being given to another id.
   - `storeReproposal(db, checked, topics)`:
     - match names by `norm` against the set subjects (kept, same id);
     - insert new names as `proposed` rows (origin `proposal`), with no topic-group rows;
     - run the guard;
     - log `reproposal` (asked_by `agent`);
     - call `clearReproposalFlag(db, now)` and `syncSubjectFts(db)`;
     - all in one transaction.
   - `storeReproposalFixRound(db, rp, checked, topics)`:
     - match by `norm` against the staged list's ids;
     - new names become new `proposed` rows, and staged `proposed` rows left out are retired;
     - run the guard;
     - log `fix_round` with `{ trial, reproposal: true, subjects, kept, new, retired_ids }`;
     - call `clearReproposalFlag` and `syncSubjectFts`.
   - `replaceList(db, rp, now)`, called inside `setList`'s transaction:
     - Work out kept, new and dropped by id.
     - For facts newer than the `reproposal` row (`userFacts` with `change_id` > its id), the user's value wins: no overwrite, no drop, no group move. Record these in `kept_user_changes`.
     - Delete and record dropped subjects' live batch tags (`batch_id IS NOT NULL AND outcome IN ('subject','unsure')`), then retire them.
     - Update kept names and notes from the staged list, and set the new rows to `set`.
     - Diff topic groups by gather key (a stored group's key is `buildTopicIndex(db).byWord` of its first variant):
       - same holder → keep;
       - another staged holder → `UPDATE subject_id`;
       - no holder → delete the group and its variants;
       - a staged key with no stored row → insert, as `storeProposal` does.
     - Run `listProblems` as a safety check; any problem throws and rolls back.
     - Return the `replaced` block.
2. `src/subject-trial.ts`:
   - `trialState`: `list_set` when a `list_set` row names this sample (`json_extract(new_json,'$.trial') = ?`), or when a set subject exists and this sample is not the open re-proposal's trial. Otherwise the existing logic.
   - `cmdSubjectsTrial`: when a re-proposal is open with no trial, draw a new one: the same pool, `drawSample`, orders over the staged ids, and the same notes. `loadTrial` takes names and notes from the staged list for that sample.
   - `cmdSubjectsTrialTags`: subjects resolve from the staged list (ids and names) when the sample is the open re-proposal's.
   - `setList`: when the sample is the open re-proposal's, `subject_ids` is the staged ids, the record gains `reproposal: true` and `replaced` from `replaceList`, and the `list_set` row and `syncSubjectFts` stay as now.
   - `cmdSubjectsSet`: with an open re-proposal, it refuses `no_trial` or `trial_not_complete`, else calls `setList`.
3. `src/subject-list.ts` `cmdSubjectsPropose`, at the `setCount > 0` gate:
   - an open re-proposal → `reproposal_waiting`, `trial_in_progress`, the fix round, or `fix_round_used`;
   - else the flag set → `storeReproposal`;
   - else `list_is_set`, with the counts pointer.
   - The text output says the set list stays in use until the new list is set.
4. `src/subject-tagging.ts` `tagGate`: if any subject is `set`, return null first.
5. `src/subject-digest.ts` `judgeReproposal`: not judged while `openReproposal(db)` is non-null, as "a new proposed list is already waiting".
6. `src/subject-corrections.ts` `undoTarget`: `reproposal` joins `list_set` and `fix_round` as trial history.
7. `src/subject-upkeep.ts`: replace the stubs with `openReproposal`.
8. Docs, for all three Tasks:
   - README: the subject commands and the upkeep run;
   - AGENTS.md: the subcommand list (`subjects wishes`, `add-wished`, `upkeep`, `--retag`) and the code layout lines for `subject-upkeep.ts` and `subject-reproposal.ts`;
   - `docs/decisions/subject-design.md`: a FEATURE-013 section with the rules above and every new rule id: `reproposal_open`, `not_a_wish`, `wish_already_used`, `save_in_two_groups`, `not_offered`, `retry_limit`, `kept_after_undo`, `last_subject` and `reproposal_waiting`.

Proof: S3, and S0 step 4 for the unchanged first-time chain.
Rollback/escape hatch:
- Revert TASK-036's files. Catalogs with no `reproposal` row are untouched by it.
- A catalog with an open re-proposal keeps its old set list in use under older code. It would hold some unused `proposed` rows, which `judgeReproposal` already treats as "a proposal is waiting".
- A completed replacement is a normal set list.
Precision policy: N/A. The list rules and the trial are FEATURE-005/007's, unchanged.

## Verification Commands

Focused commands and expected results:
- `npm run typecheck` exits 0 after each Task.
- S0 to S4 run with the `$K` prefix above and give the results stated in the Test Plan. They are written into the Feature record's AC table with the counts and ids seen.
- No-secrets read before the commit (quality policy): `git diff --cached --name-only` shows no `.env`, `*.db` or `test-fixtures/` file.

Full-suite command (feature-close runs it once): `npm run typecheck`. There is no other suite. The reviewer, `detect_changes` and the close type-check run at week close (D-011).

## Risks and Reviewer Attention

Risk:
1. The `trialState` and `tagGate` edits reach every subject command (CRITICAL by reach).
2. The re-tag superseding rule and its undo could break FU-019's one-live-tag invariant or exact undo.
3. Upkeep retirement could retire a subject the user cares about.
4. The re-proposal replacement is the largest write in the subject code: it changes subjects, groups and tags in one transaction.
5. The scope is large for one builder run while the owner's Claude plan ends 2026-12-23.
6. Re-tag lists are long and cost tokens (RA-17).

Mitigation / hatch:
1. The edits only add an early pass or a named-trial check. S0 step 4 exercises the first-time chain on the new code, and S3 step 5 exercises the old list during a re-proposal.
2. Delete-then-insert inside one transaction, with full replaced rows logged. S1 step 7 compares row ids after undo.
3. Retirement needs two consecutive empty runs, through FEATURE-006's guarded `retire`, logged and undone by `subjects undo`. An undone upkeep retirement is never retired again by upkeep.
4. The list rules run before storing, and `listProblems` runs inside the replacement, where any throw rolls back. It is trial history, like the first `list_set`.
5. The Task order and carry-forward rule above: TASK-036 carries forward cleanly.
6. The same batches; `--limit` on `queue --retag`; the retry cap of two.

Reviewer attention:
1. `trialState`/`tagGate` truth table: first trial, set list, open re-proposal with and without a trial, and after the replacement.
2. `undoBatch` restore: the skip rules (replaced row's batch undone, save tagged again), and the `tag_batch` reversal path inside `undoLast`.
3. The variant half of `names_new_subject`, which is not smoked.
4. `replaceList`'s group diff by gather key, and its never-drop of rows: dropped tags are logged in full in `list_set.replaced`.
5. `kept_user_changes`: a user change made during an open re-proposal wins at set.
6. That no TASK-036 path writes `topic_groups` for `proposed` subjects. `coveredByTopicMapping` depends on it.
7. `syncSubjectFts` in every new writer: `addSubjects`, the add reversal (through `undoLast`), re-tag batches, `undoBatch`, upkeep retire (through `applyChanges`), `storeReproposal`, the re-proposal fix round, and `replaceList` (through `setList`).

Re-check triggers: any edit outside the Affected areas list; any change to `saveSubjectStates`, `coveredByTopicMapping`, `checkTag` or `checkListRules`; any schema step.

Completion evidence required:
- S0 to S4 results in the Feature record's AC table (AC-001 to AC-005), with the ids, counts and refusals seen.
- `npm run typecheck` exit 0.
- The record's Worker Runs line.
- If TASK-036 carries forward: AC-005 open, with the reason in the record's Checkpoint section and in handoff.

Continuity ledger updates: FU-041 and FU-042 written; FU-019, FU-030, FU-032 and FU-038 annotated with this plan's half (in `.project/followups.md`).

## Evidence Block

Files read:
- Packet; `.project/state.json`, `handoff.md`, `quality-policy.md`, `health.md`, `followups.md`, `decisions.md` and `week-plan.md`;
- the FEATURE-013 entry in `.project/tasks.yml`, and `.project/features/FEATURE-013.md`, `FEATURE-010.md` and `FEATURE-012.md` (smoke setup);
- the FEATURE-010 plan (the previous `.project/implementation-plan.md`);
- `.project/prd.md` Amendment 2 Change 1 steps 9 and 11 and FR-29/FR-31 only (traceability, no new scope);
- the M09 template and readiness rules;
- source: `src/subject-tagging.ts`, `subject-list.ts`, `subject-trial.ts`, `subject-corrections.ts`, `subject-digest.ts`, `subject-import.ts`, `subject-checks.ts`, `db.ts` (SCHEMA_STEPS, subject links, `syncSubjectFts`), `cli.ts` and `commands.ts` (`resolveSubject`);
- `docs/decisions/subject-design.md`, `harness/README.md`, and a grep of `harness/test-catalog.ts`;
- fixture listings in the FEATURE-010 and FEATURE-012 worktrees.

Delegated research: N/A, local-only. No outside API is involved, so no external fact could change the plan.

GitNexus evidence:
- The index is at 5d63770, 3 commits behind f9faaf2, and was not rebuilt (QUIRK-001 and the packet).
- impact upstream:
  - `trialState` CRITICAL (6 direct);
  - `findTrialSample` CRITICAL (7 direct, unchanged);
  - `tagGate` CRITICAL (5 direct);
  - `coveredByTopicMapping` CRITICAL (unchanged by design);
  - `storeProposal` LOW (unchanged);
  - `undoBatch` LOW (2 direct).
- FEATURE-009 and FEATURE-010 changes were read directly.

Assumptions:
1. "Offered at most twice" counts answered retries: live re-tag batches that replaced an unsure tag. Listing a save writes nothing.
2. The retry cap also applies to the AC-002 list. An unsure save at the cap is not offered after a new subject either ("no longer offered").
3. A re-tag ignores the `trial_disagreed` rule, so a retry can settle a save the trial runs disagreed on.
4. "After a new subject" means a set subject with origin `wish` that is newer than the save's live tag (FU-042 covers other new subjects).
5. Wish subjects and upkeep retirements are logged asked_by `run` (FEATURE-006 reserved it for upkeep); re-tag batches are asked_by `agent`, like every batch.
6. A subject's "no saves" counts unsure tags too.
7. Grouping by meaning is the agent's word; code checks only group size, wish ownership and the list rules.
8. The list replacement after a re-proposal is trial history and is not undoable, like the first `list_set`. Every other upkeep change is undoable.
9. A re-proposal's trial draws outside the set list's topic mappings and the build sample (FU-042).

Skipped checks:
- Unit and integration tests: none exist (AGENTS.md). Risk: low, covered by smoke. Owner: none. Blocks nothing.
- The reviewer, `detect_changes` and the close type-check: moved to week close (D-011). Owner: week-close. Blocks week close, not this Feature.
- The GitNexus rebuild: not done (QUIRK-001 and the packet). Risk: the graph is 3 commits stale, and the changed modules were read directly. Owner: week-close refresh. Blocks nothing.
- The topic-variant path of `names_new_subject`: not smoked. Owner: the reviewer. Blocks nothing.

Confidence/risk:
- High for TASK-034 and TASK-035: additive, on existing patterns.
- Medium for TASK-036: it touches the CRITICAL-reach trial state, and it is the carry-forward candidate if the run runs short.
- Overall risk medium.
