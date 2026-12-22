# Decision: a subject list per catalog, built by the user's agent from evidence gathered by code

**Status:** accepted (2026-12-22)  
**Supersedes:** [subject-authorities-deferred.md](./subject-authorities-deferred.md) (30 May 2026), which put subjects off until later

## What we decided

- **A subject list per catalog.** Each subject has a permanent identifier that is never changed or reused, a name that can change, a "for" note and a "not for" note, and a state: proposed, set or retired. Renaming a subject changes only its name, so its tags and search results stay the same.
- **Variants are GitHub topic words only.** A subject's variants are the topic words GitHub repositories carry. Folder words, video tags, title words, sites and channels are clues the agent reads. They are counted and shown, and they never become variants.
- **Topic groups by spelling rules only.** Topic words that differ only in case, a plural ending, hyphens and underscores, or spacing form one group (`LLM`, `llms`; `open-source`, `opensource`). A plural is joined only when its singular is itself one of the catalog's topic words, so a word like `kubernetes` stays whole. There is no acronym table, and no join by meaning: `ai` and `artificial-intelligence` stay apart. Merges by meaning are the agent's work, where they can be seen and undone.
- **A threshold of 3 saves, as a setting.** A topic group or a clue is offered when it appears on at least 3 saves. The user can change the number (`pre-kompl subjects gather --min-saves <n>`). Words below it are not grouped, stay exactly as they are and stay searchable, and the agent may still propose them.
- **The agent proposes; code checks.** The user's own agent builds the list from the gathered evidence and tags the saves. pre-KOMPL never calls a language model itself. Code checks the list's rules, checks that each tag's quote really appears in the save, and holds back tags whose evidence is too thin. Before the list is used on the whole catalog, it is tried twice on a separate sample, with at most one round of fixes, and with no step that waits for the user.
- **The user can always correct it.** The user can change any subject or tag at any time. Every change is logged and can be undone.
- **Tags are kept apart.** A save's subject tags live in their own table, apart from the topic-group mappings. Folders and GitHub topics are never rewritten.
- **The upgrade is backed up first.** An existing catalog gets the new structure the first time a command opens it for writing. The catalog file is copied next to itself first (`catalog.db.bak-before-upgrade-v1-<date>-<time>`). If the copy fails, nothing changes. If a step fails, it is undone, and the catalog keeps working as it was. Read-only opens, such as `pre-kompl sql`, never upgrade.

## Why

- **The old reason no longer holds.** The 30 May record put subjects off because few GitHub repositories had topics and building a subject list by hand did not pay for one person. Repositories with topics are now well past that record's own reopening trigger, and the agent now does the building work (research finding 1), so a subject list costs the user little.
- **No judgement inside pre-KOMPL** (decision review #12). Grouping by spelling is pure rules that anyone can predict. Judgement comes from the user's agent, outside the product, so pre-KOMPL keeps working without keys or a paid service.
- **No acronym table** (decision review #21). Research found no tool that ships one, and the standard for subject lists leaves such merges to the list's editor. Here the editor is the agent.
- **Folder words are clues, not variants** (D-003). Folders mix topics with purposes, projects, formats and statuses, so a folder word is not reliably a subject.
- **3 saves** (D-004). No standard gives a number; practice runs from 2 to 5. A word left out only waits for the next review.
- **The agent builds and checks the list without the user** (D-010, the approved subject method). The two-run trial, the single fix round, the checked quotes and the thin-evidence rule replace a manual approval step, while logging and undo keep the user in control.

## What we did not do

- No acronym table, and no grouping by meaning inside pre-KOMPL.
- No subjects in the `authorities` table. Subjects need two notes, a state, an origin and topic groups, which a creator record does not have, so they get their own tables. The old `subject_authority_ids_json` column on saves stays unused.
- No folder words, video tags, title words, sites or channels as variants.
- No samples in the gather. The build sample and the trial sample come with the Features that use them.
- No change to search or the search index: GitHub topics stay searchable exactly as before.

## Where it lives

- `SCHEMA_STEPS` in `src/db.ts`: step 1, "subject structure", adds the tables for subjects, topic groups and their variants, samples, trial runs, subject tags and the change log. A step that has shipped is never edited; a later change is a new step.
- `src/subject-gather.ts`: `pre-kompl subjects gather [--min-saves <n>] [--json]` prints the evidence (topic groups with their variants and coverage, ungrouped topic words, and clue counts) as plain text or JSON. It only reads.
- `src/subject-sample.ts` and `src/subject-list.ts` (FEATURE-005): the build sample and the proposed list.
  - The build sample: 50 saves without GitHub topics (`--size`, D-005), drawn by source and top folder in proportion to their share, stored so every later step reads the same saves. A second request prints the stored sample; `--redraw` replaces it only before any subject exists.
  - Summaries before any proposal: `subjects propose` is refused (`summaries_missing`) until every build-sample save has a one-line summary.
  - Variants are named by a GitHub topic word or a group key, matched by the same spelling rules as the gather. Holding one word holds its whole spelling group.
  - Rule ids: `bad_shape`, `no_subjects`, `missing_name`, `missing_for_note`, `missing_not_for_note`, `duplicate_name`, `duplicate_variant`, `unknown_topic_word`, `group_in_two_subjects`; the gates before them are `no_build_sample`, `summaries_missing` and `list_is_set`. Every problem is listed, one message per mistake, and a refused list stores nothing. Outside about 20 to 60 subjects the list is stored with a warning.
  - A new proposal replaces the proposed list. A subject whose name matches after Unicode normalising, lower-casing and collapsing spaces keeps its identifier; a renamed subject is a new one. Before any trial, proposed subjects left out are deleted with their topic-group rows; in the trial's fix round they are retired instead (see FEATURE-007 below).
  - Every proposed subject has origin `proposal`. Proposals outside the fix round write no change-log rows; the log reader and undo come with the corrections Feature (FEATURE-006).
- `src/subject-trial.ts` and `src/subject-checks.ts` (FEATURE-007): the two-run trial.
  - The trial sample: 30 saves (`--size`) that no topic mapping covers (no GitHub topic word held by a proposed or set subject's topic group) and that are outside the build sample, drawn with the build sample's stratified draw and stored once (no redraw). Fewer eligible saves: all of them. None at all (a small catalog): uncovered build-sample saves are reused, said plainly and counted in `reused_build_saves`.
  - The orders: run 1 is a random shuffle of the proposed subjects, run 2 exactly its reverse; both are recorded in `trial_runs`, and `--run` prints one run's order for a fresh second-run context.
  - The quote rule: a subject counts only when its quote is found, as whole words after Unicode normalising, lower-casing and turning punctuation into spaces, in one of the save's own fields (title, description, address, a video tag). A quote found only in a folder name, or nowhere, makes the tag "no subject fits" with the named subject kept as the wish. A quote needs 3 letters or digits.
  - The thin rule: a save is unsure, whatever the agent answered, when its page is dead (`partial` with `dead_link`, or the reserved `parked` and `taken_over` that no ingest writes yet) or when its own text (title, description, host without `www.` plus path, video tags) holds under 15 letters and digits (`--min-own-text`, FU-012). `video_not_returned_by_api` is not a dead page: a failed YouTube API batch writes it for live videos too. An unsure tag keeps the checked answer.
  - The figures: agreement (saves whose two checked answers are equal, the thin rule set aside), the no-fit share and the largest subject's share of all trial tags, plus unsure for information. Thresholds are settings compared on whole counts: agreement below 80%, no-fit above 20%, one subject above a third. A single run (the agent reports it could not start a fresh context) tests only the last two.
  - The decision is made once, by the run that completes the trial. Nothing crossed: the list is set in the same transaction. A threshold crossed: exactly one `subjects propose` is the fix round; subjects it leaves out are retired, never deleted, so the recorded orders and trial tags keep pointing at real rows. Then `subjects set` sets the list; it also keeps the list as it is without a fix round.
  - Two change-log actions: `fix_round` (`asked_by` agent, old and new list) and `list_set` (`asked_by` run or agent, with the trial id, the figures, single run, whether the fix round was used, and the thresholds when set at once). Trial tags are agent-made, carry their trial run, and never touch a save's folder, topics or title.
  - Rule ids: `trial-tags` `bad_shape`, `no_trial`, `trial_complete`, `run_already_in`, `single_run_recorded`, `not_fresh`, `not_in_trial`, `duplicate_save`, `missing_saves`, `unknown_subject`, `missing_quote`, `quote_too_short`, `missing_wish`; `single-run` `no_trial`, `trial_complete`, `run_already_in`, `single_run_recorded`; `set` `list_is_set`, `no_proposed_list`, `no_trial`, `trial_not_complete`; `propose` adds `trial_in_progress` and `fix_round_used`. Tag checks: `quote_found`, `quote_only_in_folder`, `quote_not_found`, `agent_no_fit`; unsure reasons `dead_page`, `thin_text`.
- `src/subject-tagging.ts` (FEATURE-008): tagging the whole catalog in batches.
  - The gate, in order: `no_trial`, `trial_not_complete` (two runs, or run 1 and "single run"), `list_not_set` (also while the fix round is open). `subjects queue` lists the saves still to tag (every save with no batch tag and no topic mapping, whatever its ingest status, in id order, 50 by default) with the trial's evidence fields and the set list; the agent can stop and go on.
  - `subjects tag` takes `{ "tags": [ ... ] }`, the trial's tag shape without `run`. Every tag goes through FEATURE-007's `checkTag` unchanged. Then saves the two trial runs disagreed on (the trial named in the newest `list_set` row; checked answers compared with the thin rule set aside) become unsure with reason `trial_disagreed`, keeping the checked answer; a dead or thin save keeps `dead_page` or `thin_text`. A single run has no second answer, so it makes no save unsure.
  - Trial tags are evidence only: they never count in status or review, and trial saves are tagged again in batches. Saves covered through topic words are not batch-tagged and count as "with a subject (through topic words)".
  - One live tag per save: a save with a live tag is refused (`already_tagged`) until its batch is undone, so the state before every batch is "not yet tagged". `subjects undo-batch` deletes the batch's tag rows and marks the batch undone in one transaction; the log row keeps the full copy, so live tags are always `batch_id IS NOT NULL`.
  - Two change-log actions: `tag_batch` (`asked_by` agent; the batch, made by agent, the thin length, the trial, every tag with its check and the counts) and `tag_batch_undo` (`asked_by` user; the undone change id, tags removed and saves). `status` adds a `Subject tags` section: with a subject (through topic words, tagged), unsure, no subject fits, not yet tagged, adding up to every save.
  - Rule ids: gates `no_trial`, `trial_not_complete`, `list_not_set`; `tag` `bad_shape`, `no_tags`, `unknown_save`, `duplicate_save`, `covered_by_topic`, `already_tagged`, `unknown_subject`, `missing_quote`, `quote_too_short`, `missing_wish`; `undo-batch` `unknown_batch`, `batch_already_undone`; `review` `unknown_batch`, `unknown_subject`, `bad_shape`. Unsure reasons add `trial_disagreed`.
- `skills/pre-kompl-search/SKILL.md` (The subject run) and `subject-run.md` (FEATURE-014): the steps and contracts the agent follows.
- FEATURE-004 built the structure and the gather, FEATURE-005 the build sample and the proposed list, FEATURE-007 the trial and setting the list, and FEATURE-008 tagging the whole catalog in batches. Later Features fill the rest: the user's corrections with the log reader and undo, tags following list changes, and the skill text that tells the agent how to use all of this.

## References

- PRD Amendment 1, FR-7 and FR-8; Amendment 2, Change 1 step 1, and FR-7 and FR-8 (amended) (`.project/prd.md`)
- Decisions D-003, D-004 and D-010 (`.project/decisions.md`)
- `src/db.ts` (`SCHEMA_STEPS`, `upgradeSchemaIfNeeded`), `src/subject-gather.ts`, `src/subject-sample.ts`, `src/subject-list.ts`, `src/subject-checks.ts`, `src/subject-trial.ts`, `src/subject-tagging.ts`, `src/cli.ts` (`subjects` commands)
