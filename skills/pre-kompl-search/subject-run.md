# The subject run: command reference

This file goes with the section "The subject run" in `SKILL.md`. It lists, for each `pre-kompl subjects` command in run order, its usage line, the JSON fields you use, the file it takes and what to do about each refusal. At the end is "The optional trial", used only when the user asks for it.

The examples come from an invented hobby catalog. Use your own catalog's subjects, save ids and words.

## How every command answers

- Always add `--json`, except to `pre-kompl status`, which has none (see "status"). The answer is one JSON document on stdout. Notes go to stderr and are information only.
- A command that takes a file reads a JSON file you wrote in your working folder (`<file>`), or stdin when you give `-`.
- **A refusal** exits with code 1 and prints `{ "<flag>": false, "problems": [ { "rule": "<rule id>", "message": "..." } ] }`. The flag is `stored` (propose, set, tag, trial-tags, single-run), `shown` (queue, review, counts, new-words, wishes, digest without `--write`), `written` (digest `--write`, list `--out`), `changed` (change, add-wished), `undone` (undo, undo-batch), `consolidated` (consolidate) or `run` (upkeep). `summaries` prints `"stored": 0` instead of `false`.
- A refused file stores nothing, and every problem is listed at once. Fix them all and send the whole file again.
- A few refusals print only a plain message on stderr, with no JSON: `sample` and `trial` when they can't draw, a flag with a bad value, and a file that can't be read. Read the message and do what it says.
- The gates before tagging, counts, consolidate and the digest: `list_not_set` (set the list first) and `trial_not_complete` (a trial was drawn: finish it, see the end of this file).

## counts

`pre-kompl subjects counts [--json]`

Step 1, and again after tagging. Before a list is set it exits 1 with `list_not_set`: that is expected at step 1, not a fault. `size` is always there, even in that refusal: `{ "saves", "floor", "keep_floor", "band": { "low", "high" }, "split_above" }`. At 150 saves: floor 5, keep floor 3, band 6 to 12, split above 30.

Once the list is set it also returns `saves`, `subjects`, `with_subject`, `through_topics`, `tagged`, `no_fit` and `unsure` (`{ "saves", "percent" }`), `not_yet_tagged`, `largest`, `near_empty`, `per_subject`, `below_floor` (`[ { "id", "name", "saves", "unsure", "size" } ]`), `round`, `signals` and `reproposal`.

- Every percent is of all saves. A subject's saves are its sure tags plus the saves its topic words cover; unsure tags never count toward a subject.
- `round.state` is `"due"` (run `consolidate`), `"done"` or `"not_set"`.
- `reproposal.flag` is `"set"` when a new list is requested: the subject count was outside the band at two judged syncs in a row (`count_outside_band`), or the catalog has doubled since the list was set (`catalog_doubled`). It is judged only when no save waits to be tagged; otherwise `judged` is false and `not_judged` says why.

## titles

`pre-kompl subjects titles [--limit <n>] [--json]`

Reads only (it records that you read it; the digest says so). Every save, one line each, in folder order: `{ "saves", "shown", "limit", "left_out": { "saves", "by_folder" }, "lines": [ { "id", "title", "site", "folder", "topics" } ] }`. The default `--limit` is 2500; read the whole view once before proposing. `folder` is the user's own folder name: a clue to read, never a quote or a variant.

## gather

`pre-kompl subjects gather [--min-saves <n>] [--json]`

Reads only. Returns `catalog` (`saves`, `github_saves_with_topics`, `topic_words`), `topic_groups` (`[ { "key", "label", "saves", "variants": [ { "word", "saves" } ] } ]`, GitHub topic words joined by spelling only), `ungrouped_topic_words` and `clues` (`video_tags`, `title_words`, `sites`, `channels`, each `[ { "value", "saves" } ]`).

Topic group keys, labels and words, and ungrouped topic words, are the only words a subject may hold as `variants`. Clues never become variants. A catalog with no GitHub topics has no topic groups, and then no subject has variants.

## sample

`pre-kompl subjects sample [--size <n>] [--redraw] [--json]`

Draws the build sample once (50 saves without GitHub topics) and stores it; every later call prints the same sample. Returns `sample_id`, `size`, `candidates`, `summaries_in` and `saves`: `[ { "id", "position", "source", "kind", "title", "description", "address", "folder_words", "video_tags", "ingest_status", "partial_reason", "summary" } ]`.

`--redraw` is refused with a plain message once a list exists, unless a new list is requested (`reproposal.flag` `"set"`): then it starts the new list.

## summaries

`pre-kompl subjects summaries <file> [--json]`

File: one line per build-sample save, in your own words, written before you think about any list. You may send them in parts; a later file adds to (or replaces) earlier lines.

```json
{ "summaries": {
  "inst_web_k3v9q2x7": "Guide to identifying shorebirds by their winter plumage",
  "inst_yt_Qx81bR0aZ2c": "Video on mixing a matte glaze from three raw materials"
} }
```

Returns `{ "stored", "size", "summaries_in", "missing": [ save ids ] }`. Go on when `missing` is empty.

| Rule | What to do |
| --- | --- |
| `bad_shape` | Send the shape above. |
| `no_build_sample` | Run `pre-kompl subjects sample --json` first. |
| `not_in_sample` | Use only `id` values from the sample. |
| `empty_summary`, `line_break` | Give that save one non-empty line. |

## propose

`pre-kompl subjects propose <file> [--json]`

File: the whole list. Each subject has a `name`, a `for` note (what belongs), a `not_for` note (what looks close but does not belong) and, only when the gather has topic words for it, `variants`.

```json
{ "subjects": [
  { "name": "Birdwatching", "for": "Finding, identifying and recording wild birds",
    "not_for": "Keeping pet birds; bird-themed art", "variants": ["ornithology"] },
  { "name": "Pottery glazes", "for": "Glaze mixes, firing results and glaze faults",
    "not_for": "Throwing and shaping clay; buying finished pottery" }
] }
```

Returns `{ "stored": true, "subjects", "kept", "new", "dropped", "retired", "fix_round", "warnings": [], "size" }`. Check the stored list with `pre-kompl subjects list --json`.

- A new proposal replaces the whole proposed list. A subject whose name matches an earlier one (ignoring case and spacing) keeps its identifier; a renamed subject is a new one.
- `warnings` holds the band line when the list is outside `size.band` ("14 subjects; for 150 saves the method aims at 6 to 12 subjects ..."), and a `mutual_not_for` line when two subjects each exclude the other (merge them if their saves are one interest). The list is stored; fix it with a new proposal.
- With a set list, a proposal is accepted only when a new list is requested; it is then staged and replaces the set list at `subjects set`.

| Rule | What to do |
| --- | --- |
| `no_build_sample` | Run `pre-kompl subjects sample --json`. |
| `summaries_missing` | Send the missing summaries first. |
| `list_is_set` | The list is set and no new list is requested: see "When the user asks for a change" in SKILL.md. |
| `reproposal_waiting` | A new list is staged; run `pre-kompl subjects set --json`. |
| `trial_in_progress`, `fix_round_used` | A trial was drawn: see "The optional trial". |
| `bad_shape` | Send `{ "subjects": [ ... ] }` with `variants` as a list of words. |
| `no_subjects` | The list needs at least one subject. |
| `missing_name`, `missing_for_note`, `missing_not_for_note` | Give every subject a name and both notes. |
| `duplicate_name` | Two subjects share a name: merge them or rename one. |
| `duplicate_variant`, `group_in_two_subjects` | A word, or one topic group's words, sit on two subjects: keep them on one. |
| `unknown_topic_word` | That variant is not a GitHub topic word here: remove it. |
| `generic_name` | A catch-all name ("Misc", "Household stuff", "Personal admin"): name what the saves are about ("Household budgeting"). |
| `protected_user_change` | The new list drops, renames or re-notes a subject the user changed: keep the user's version. |

## list

`pre-kompl subjects list [--out <file>] [--json]`

Reads only. Returns `{ "subjects": [ { "id", "name", "state", "origin", "for", "not_for", "topic_groups": [ { "label", "variants" } ], "created_at", "updated_at" } ] }`. `state` is `proposed`, `set` or `retired`; report the `set` ones. `--out <file>` also writes the same view to a new file, for the user; an existing file is refused (`file_exists`; a file that cannot be written is `write_failed`).

## set

`pre-kompl subjects set [--json]`

Sets the proposed list, with no trial. Returns `{ "set": true, "subjects", "retired", "trial": null }`. Refusals: `list_is_set` (already set: go on to tagging), `no_proposed_list`, `trial_not_complete` (a trial was drawn), `replacement_breaks_rules` (a staged new list would break a list rule against the user's later changes: propose again).

## queue

`pre-kompl subjects queue [--limit <n>] [--retag] [--json]`

Returns `{ "list_state": "set", "remaining", "shown", "limit", "subjects": [ { "id", "name", "for", "not_for" } ], "saves": [ ... ] }`. `saves` has the first `limit` saves still to tag (50 by default), with the sample's save fields except `position` and `summary`; `remaining` counts all of them. A smaller `--limit` gives shorter batches.

`--retag` shows the re-tag offer instead (`"offer": "retag"`). Each save adds `current` (its live tag: `outcome`, `subject_name`, `wish`, `unsure_reason`, `batch`), `reasons` and `new_subjects`. Reasons: `retry` (an unsure save), `no_fit_after_new_subject`, `names_new_subject`. `not_offered.retry_limit` counts unsure saves already retried 2 times; they stay unsure.

## tag

`pre-kompl subjects tag <file> [--retag] [--min-own-text <n>] [--json]`

File: one batch. A tag names a subject (by id or name) with a quote, or says no subject fits with a wish:

```json
{ "tags": [
  { "save": "inst_web_k3v9q2x7", "subject": "Birdwatching", "quote": "shorebirds by their winter plumage" },
  { "save": "inst_web_p7d0m4ra", "subject": null, "wish": "Beekeeping" }
] }
```

Returns `{ "stored": true, "batch", "tags", "subject", "no_fit", "unsure", "results", "remaining" }`; `--retag` adds `"retag": true` and `replaced`. The counts cover the whole batch. `results` lists only the saves where code changed or flagged your answer: any `check` other than `quote_found` and `agent_no_fit`, any unsure tag, a dropped placeholder wish (`dropped_wish`) or a short wish (`short_wish: true`). A batch stored just as you sent it returns `"results": []`. Each entry has `save`, `outcome` (`subject`, `no_fit` or `unsure`), `subject_id`, `subject_name`, `quote`, `wish`, `check` (`quote_found`, `quote_only_in_folder`, `quote_not_found`, `quote_too_weak`, `agent_no_fit`), `found_in`, `unsure_reason`, `own_text_length` and `partial_reason`. This is code's verdict: accept it. `pre-kompl subjects review --batch <id> --json` shows every tag of a batch.

A wish of fewer than 3 letters ("AI", "UX", "Go") is a short wish: it is stored on its save as a tag word, never refused, and never offered as a new subject (`wishes` and `add-wished` leave it out).

Unsure reasons: `thin_text` (the save's own text holds under 15 letters and digits), `quote_failed` (the quote failed twice; the tag stays under the subject you named) and `trial_disagreed` (only after a trial: its two runs answered that save differently). A dead page is not a reason; answer it like any save.

Any problem refuses the whole batch (`"stored": false`):

| Rule | What to do |
| --- | --- |
| `bad_shape`, `no_tags` | Send `{ "tags": [ ... ] }` with at least one tag. |
| `unknown_save`, `duplicate_save` | Use save ids from `queue`, each once. |
| `covered_by_topic`, `already_tagged` | That save needs no tag: leave it out and resend. Never undo a batch to get past this. |
| `unknown_subject` | Use a subject id or name from `queue`, or `"subject": null` with a wish. |
| `missing_quote`, `quote_too_short` | Quote at least 3 letters or digits from the save's own text. |
| `missing_wish` | A "no subject fits" answer needs a `wish`. |
| `quote_not_found`, `quote_too_weak` | The problem carries the save's `fields` and its `longest_match`. Resend that save once with words copied from those fields. The second failure is stored unsure (`quote_failed`). |
| `placeholder_wish` | Name the subject you wish for ("Board games"), not "Unknown", the save's own site or a wish with no letter ("?"). A second placeholder is stored with no wish; a thin save's placeholder is stored with no wish at once. |
| `not_offered` (`--retag`) | That save is not on the re-tag offer: leave it out. |
| `retry_limit` (`--retag`) | That save was retried 2 times and stays unsure: leave it out. |

## consolidate

`pre-kompl subjects consolidate [--keep "<reason>"] [--json]`

Run it once `remaining` is 0 under a newly set list. It retires every subject under the floor (sure, topic and unsure saves counted; logged and undoable) and returns its saves to the queue, then opens one split review for a subject above `split_above`. Returns `{ "consolidated": true, "size", "retired": [ { "id", "name", "size", "change_id" } ], "kept", "split_review": { "subject_id", "name", "saves", "opened_at", "kept" } | null, "not_yet_tagged" }`. A second call after re-tagging says "Retired: none".

Answer a split review by meaning: a `split` through `subjects change` (variants optional; the subject's tagged saves return to the queue), or `--keep "<reason>"` with a reason of at least 20 characters, which returns `{ "split_review_kept": true, "split_review": { ..., "kept": { "reason", "at" } } }`. It opens again only when the subject grows 1.5 times.

| Rule | What to do |
| --- | --- |
| `tagging_not_done` | Tag the waiting saves with `queue` and `tag` first. |
| `reason_too_short` | Give a reason of at least 20 characters. |
| `no_split_review` | No review is open; `--keep` is not needed. |
| `reproposal_open` | A staged new list waits; set it and tag first. |

## change

`pre-kompl subjects change <file> [--json]`

Only after the list is set. File: who asked, and one or more changes, applied all or nothing in order (each sees the earlier ones). A subject is named by id or name, among set subjects only.

```json
{ "asked_by": "user", "changes": [
  { "action": "rename", "subject": "Birdwatching", "name": "Birding" },
  { "action": "notes", "subject": "Birding", "not_for": "Keeping pet birds" },
  { "action": "merge", "subject": "Glaze faults", "into": "Pottery glazes" },
  { "action": "split", "subject": "Home cooking", "name": "Baking",
    "for": "Bread, cakes and pastry baked at home", "not_for": "Weeknight dinners" },
  { "action": "retire", "subject": "Kiln repair" }
] }
```

- `asked_by` is `"user"` only for a change the user asked for in words; `"agent"` for your own (a split review, for example).
- `notes` takes `for`, `not_for` or both. `merge`: `into` keeps its id, name and notes; the merged subject is retired and its tags move to `into`. `split`: a new subject; `variants` (topic words the old subject holds) are optional, and the old subject's tagged saves return to the queue. `retire`: its saves return to the queue.
- Returns `{ "changed": true, "asked_by", "batch", "changes": [ { "position", "change_id", "action", "subject_name", "summary", "old", "new", "tags_follow" } ] }`.

| Rule | What to do |
| --- | --- |
| `bad_shape`, `no_changes`, `missing_asked_by` | Send the shape above, with `asked_by` and at least one change. |
| `list_not_set` | Before the list is set, a new `propose` is the change. |
| `unknown_subject` | Name a set subject (a retired one comes back only through undo). |
| `same_subject`, `no_change`, `variant_not_held` | The change does nothing or names a word the subject does not hold: fix it. |
| `protected_user_change` | The user set that fact; their change stands. Tell the user. |
| `generic_name` and the list rules of `propose` | As in `propose`. |

## log

`pre-kompl subjects log [--limit <n>] [--json]`

Reads only. `{ "changes": [ { "id", "changed_at", "action", "asked_by", "summary", "old", "new", "undone_at" } ], "next_undo": { "change_id", "action", "asked_by", "summary", "problem" } }`, newest first. `next_undo` is what `undo` reverses next.

## undo

`pre-kompl subjects undo --asked-by <user|agent> [--json]`

Reverses the newest change not yet undone: a correction with its tag moves, a tag batch, an added subject or an import's spelling joins. Returns `{ "undone": true, "change_id", "action", "summary", "restored", "asked_by" }`. Refusals (`"undone": false`): `missing_asked_by`, `nothing_to_undo`, `cannot_undo` (setting the list is never undone), `state_changed` (the rows changed since; undo refuses rather than guess), `protected_user_change`.

## undo-batch and review

`pre-kompl subjects undo-batch <batch-id> [--json]`: only when the user asks. Removes the whole batch's tags, so its saves are not yet tagged again (logged as asked by the user). Returns `{ "undone": true, "batch", "tags_removed", "remaining" }`; undoing a re-tag batch adds `restored` and `not_restored` (earlier tags brought back, or not). Refusals: `unknown_batch`, `batch_already_undone`.

`pre-kompl subjects review [--batch <id> | --subject <id|name>] [--json]`: reads only; use it to find a batch the user means. With no flag: `{ "batches": [ { "id", "date", "made_by", "counts", "undone_at" } ], "subjects": [ { "id", "name", "state", "sure", "unsure" } ], "counts" }`. `--batch <id>`: that batch and its `tags`. `--subject <id|name>`: that subject's `sure` and `unsure` tags. Refusals (`"shown": false`): `unknown_batch`, `unknown_subject`, `bad_shape` (both flags given).

## wishes and add-wished

`pre-kompl subjects wishes [--json]`: reads only. `{ "saves": [ { "save", "title", "wish", "tag", "batch" } ], "wishes": [ { "wish", "saves" } ], "used" }`: live no-fit wishes not yet used by a new subject, with a tally by spelling. Short wishes (fewer than 3 letters) are left out: they stay on their saves as tag words.

`pre-kompl subjects add-wished <file> [--json]`: your grouping by meaning. Each group needs at least the floor of saves (`size.floor`) about one thing; a smaller group is returned in `below_threshold`, not added.

```json
{ "subjects": [
  { "name": "Bread baking", "for": "Sourdough, yeast breads and flatbreads baked at home",
    "not_for": "Cakes and pastry; buying bread", "saves": ["inst_web_b1", "inst_web_b2", "inst_web_b3", "inst_web_b4", "inst_web_b5"] }
] }
```

Returns `{ "changed": true, "batch", "added": [ { "id", "name", "change_id", "saves" } ], "below_threshold": [ { "name", "saves" } ], "retag_offer" }`. Then re-tag: `queue --retag` and `tag --retag`. Refusals (`"changed": false`): `bad_shape`, `not_a_wish` (also for a save whose wish is a short wish), `wish_already_used`, `save_in_two_groups`, `reproposal_open`, `generic_name` and the list rules.

## upkeep

`pre-kompl subjects upkeep [--json]`

After each sync, once the list is set. Retires set subjects below the keep floor at this sync and the one before, opens a split review when one is due, and returns `{ "run", "at", "same_sync", "keep_floor", "retired", "kept": [ { "id", "name", "rule" } ], "small", "retire_skipped", "checklist": { "not_yet_tagged", "wishes", "retag_offer", "retry_limit", "review_words", "reproposal_flag", "split_review" } }`. Without `--json` it also prints the run's steps in order: follow them.

- `same_sync: true`: no import since the last run, so nothing was retired and no run was counted.
- Kept reasons: `kept_after_undo` (its retirement was undone), `protected_user_change` (the user changed it), `retag_pending` (a new subject whose offered saves are not re-tagged yet), `last_subject`; when the retirement itself is refused, the refusal's rule id (or `refused`).

## new-words

`pre-kompl subjects new-words [--min-saves <n>] [--json]`

Reads only. `{ "list_set_at", "min_saves", "words", "groups" }`: topic groups on at least 3 saves that reached the threshold after the list was set and that no subject holds. They wait for the next new list and stay searchable as GitHub topics. Refusal: `list_not_set`.

## digest

`pre-kompl subjects digest [--write] [--tokens <n>] [--json]`

- `--write` is the last step of every run once the list is set. It counts and judges the new-list request as `counts` does, stores one digest of plain facts (only the latest is kept) and returns `{ "written": true, "digest": { ..., "agent_tokens", "changes", "text": [ ... ] } }`. Give the user the `text` lines as they are.
- `--tokens <n>` is the tokens your agent's host shows for this run; leave it out when the host shows none.
- Without `--write` it prints the latest digest as it was written.

Refusals: `consolidation_due` (finish tagging, then `consolidate`), `split_review_open` (answer the review first), `no_digest` (none written yet), `bad_shape` (`--tokens` without `--write`), and the gates.

## status

`pre-kompl status` is plain text only: it has no `--json`, so run it without one. It ends with a section like this:

```
Subject tags (list set, 9 subjects):
  With a subject:   131 (12 through topic words, 119 tagged)
  Unsure:           6
  No subject fits:  13
  Not yet tagged:   0
  Topic words waiting for review: 0 (in 0 groups)
```

The heading says `no list yet`, `list proposed, N subjects` or `list set, N subjects`. The four counts add up to every save. "Through topic words" are saves covered by a subject's variants; they are never tagged in batches.

## The optional trial

Only when the user asks to test the list before tagging; never on your own. It runs after `propose` and before `set`: 30 saves outside the build sample, tagged twice, the second time in a fresh context. Once drawn, the proposed list can change only in one fix round.

1. `pre-kompl subjects trial --run 1 --json` draws it and prints `sample_id`, `size`, `saves`, `state`, `figures` and `runs` (`[ { "run", "fresh_context", "tags_in", "list_order" } ]`). Tag every trial save in run 1's `list_order` and send `{ "run": 1, "tags": [ ... ] }` through `pre-kompl subjects trial-tags <file> --json`.
2. Start a fresh context: a subagent, or a new session of your agent started from the shell. Give it only the "Trial run brief" below, word for word, and the working folder. Never pass your run 1 answers or notes. If you cannot start one, run `pre-kompl subjects single-run --json` and tell the user "single run".
3. The run that completes the trial returns `trial`: `{ "state", "figures", "crossed" }`. `figures` has `agreement` (`agreeing`, `of`, `percent`; null for a single run), `no_fit`, `unsure` and `largest`. `crossed` lists `[ { "threshold", "percent", "setting", "text" } ]`: agreement under 80%, or no subject fits over 40%. Empty `crossed`: the list is set (`state` `list_set`). Otherwise `state` is `fix_round_allowed`: make at most one change with `pre-kompl subjects propose <file> --json`, then `pre-kompl subjects set --json`; or keep the list with `pre-kompl subjects set --json`.

In the trial, a quote not found is not refused: it becomes "no subject fits" with the subject you named as the wish (`check` `quote_not_found`). Later batch tagging returns saves the two runs answered differently as unsure (`trial_disagreed`).

`trial-tags` refusals: `bad_shape`, `no_trial`, `trial_complete`, `run_already_in`, `single_run_recorded`, `not_fresh` (only a fresh context sends run 2), `not_in_trial`, `missing_saves`, `duplicate_save`, `unknown_subject`, `missing_quote`, `quote_too_short`, `missing_wish`, `replacement_breaks_rules`. `single-run` refusals: `no_trial`, `trial_complete`, `run_already_in`, `single_run_recorded`. `propose` during the trial: `trial_in_progress`; after the fix round: `fix_round_used`. The settings `--min-agreement` and `--max-no-fit` on `trial-tags` and `single-run` are passed only when the user asks.

### Trial run brief

Give this block, word for word, to the fresh context that runs trial run 2, with the path of the working folder. Give it nothing else.

```text
You are trial run 2 of a pre-KOMPL subject trial. Work only in the working folder you are given.
Use only the `pre-kompl` command, run on its own exactly as shown (no pipe, redirect, `cd` or
other command around it), and one file you write in that folder, with your file-writing tool if
you have one. Do not read any other file.

1. Run: pre-kompl subjects trial --run 2 --json
   It prints the trial saves ("saves") and the subject list in your order ("runs"[0]."list_order").
2. Tag every trial save exactly once:
   - Read the subjects in your list order. Pick the one subject whose "for" note fits the save
     and whose "not_for" note does not.
   - Quote words copied exactly from the save's title, description, address or video tags:
     at least 3 letters or digits. Never quote "folder_words".
   - If no subject fits, answer "subject": null and a "wish": the subject you would want.
   - Answer dead or nearly empty saves too.
3. Write the file run2.json in the working folder:
   { "run": 2, "fresh_context": true, "tags": [
     { "save": "<save id>", "subject": "<subject id or name>", "quote": "<words from the save>" },
     { "save": "<save id>", "subject": null, "wish": "<subject you would want>" } ] }
4. Run: pre-kompl subjects trial-tags run2.json --json
   If it is refused ("stored": false), fix every listed problem and run it again.
   A tag that code turns into "no_fit" or "unsure" is accepted; never resend to change it.
5. Reply with the "trial" block from the answer ("state", "figures", "crossed") and nothing else.
```
