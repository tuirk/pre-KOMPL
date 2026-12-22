# The subject run: command reference

This file goes with the section "The subject run" in `SKILL.md`. It lists, for each `pre-kompl subjects` command in run order, its usage line, the JSON fields you use, the file it takes and what to do about each refusal. At the end is the **Trial run brief** you hand to the fresh second trial run.

The examples come from an invented hobby catalog. Use your own catalog's subjects, save ids and words.

## How every command answers

- Always add `--json`. The answer is one JSON document on stdout. Notes (for example "the sample holds all of them") go to stderr and are information only.
- A command that takes a file reads a JSON file you wrote in your working folder (`<file>`), or stdin when you give `-`.
- **A refusal** exits with code 1 and prints `{ "<flag>": false, "problems": [ { "rule": "<rule id>", "message": "..." } ] }`. The flag is `stored` (propose, trial-tags, single-run, set, tag), `undone` (undo-batch), `shown` (queue, review, counts, digest without `--write`) or `written` (digest `--write`). `summaries` prints `"stored": 0` instead of `false`.
- A refused file stores nothing, and every problem is listed at once. Fix them all and send the whole file again.
- A few refusals print only a plain message on stderr, with no JSON: `sample` and `trial` when they can't draw, a flag with a bad value, and a file that can't be read. Read the message and do what it says.

## gather

`pre-kompl subjects gather [--min-saves <n>] [--json]`

Reads only. Returns:

- `catalog`: `saves`, `github_saves_with_topics`, `topic_words`;
- `topic_groups`: `[ { "key", "label", "saves", "variants": [ { "word", "saves" } ] } ]`, GitHub topic words joined by spelling only;
- `ungrouped_topic_words`: `[ { "word", "saves" } ]`, topic words on fewer saves than `min_saves`;
- `clues`: `video_tags`, `title_words`, `sites`, `channels`, each `[ { "value", "saves" } ]`.

Topic group keys, labels and words, and ungrouped topic words, are the only words a subject may hold as `variants`. Clues help you see what the catalog is about; they never become variants. A catalog with no GitHub topics has no topic groups, and then no subject has variants.

## sample

`pre-kompl subjects sample [--size <n>] [--redraw] [--json]`

Draws the build sample once (50 saves without GitHub topics) and stores it; every later call prints the same sample. Returns `sample_id`, `size`, `candidates`, `summaries_in` and `saves`: `[ { "id", "position", "source", "kind", "title", "description", "address", "folder_words", "video_tags", "ingest_status", "partial_reason", "summary" } ]`.

`folder_words` are the user's own folder names: a clue to read, never a quote or a variant. `--redraw` is not part of a run.

## summaries

`pre-kompl subjects summaries <file> [--json]`

File: one line per build-sample save, in your own words, written before you think about any list. You may send them in parts; a later file adds to (or replaces) earlier lines.

```json
{ "summaries": {
  "inst_web_k3v9q2x7": "Guide to identifying shorebirds by their winter plumage",
  "inst_yt_Qx81bR0aZ2c": "Video on mixing a matte glaze from three raw materials"
} }
```

Returns `{ "stored", "summaries_in", "size", "missing": [ save ids ] }`. Go on when `missing` is empty.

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

Returns `{ "stored": true, "subjects", "kept", "new", "dropped", "retired", "fix_round", "warnings": [] }`. Check the stored list with `pre-kompl subjects list --json`.

- A new proposal replaces the whole proposed list. A subject whose name matches an earlier one (ignoring case and spacing) keeps its identifier; a renamed subject is a new one.
- In the trial's fix round, the proposal is that round (`"fix_round": true`), and subjects you leave out are retired, not deleted.
- `warnings` says when the list is outside about 20 to 60 subjects. It is information only; the list is stored.

The list rules and the gates, with what to do:

| Rule | What to do |
| --- | --- |
| `no_build_sample` | Run `pre-kompl subjects sample --json`. |
| `summaries_missing` | Send the missing summaries first. |
| `list_is_set` | The list is set; see "When the user asks for a change" in SKILL.md. |
| `trial_in_progress` | The trial has started; the list can change only in its fix round. |
| `fix_round_used` | The one fix round is spent; run `pre-kompl subjects set --json`. |
| `bad_shape` | Send `{ "subjects": [ ... ] }` with `variants` as a list of words. |
| `no_subjects` | The list needs at least one subject. |
| `missing_name`, `missing_for_note`, `missing_not_for_note` | Give every subject a name and both notes. |
| `duplicate_name` | Two subjects share a name: merge them or rename one. |
| `duplicate_variant` | A word is held by two subjects: keep it on one. |
| `unknown_topic_word` | That variant is not a GitHub topic word here: remove it. |
| `group_in_two_subjects` | Two words of one topic group sit on different subjects: put the group on one. |

## list

`pre-kompl subjects list [--json]`

Reads only. Returns `{ "subjects": [ { "id", "name", "state", "origin", "for", "not_for", "topic_groups": [ { "label", "variants" } ], "created_at", "updated_at" } ] }`. `state` is `proposed`, `set` or `retired`; report the `set` ones.

## trial

`pre-kompl subjects trial [--size <n>] [--run <1|2>] [--json]`

The first call draws the trial sample (30 saves outside the build sample and the topic mappings, or all there are) and records two list orders; later calls print the same trial. Drawing it starts the trial, so the proposed list stays as it is until the fix round. Refused with a plain message when there is no proposed list.

Returns `sample_id`, `size`, `saves` (the sample's save shape), `state`, `figures` and `runs`: `[ { "run", "fresh_context", "tags_in", "list_order": [ { "id", "name", "for", "not_for" } ] } ]`. `--run 1` or `--run 2` keeps only that run in `runs`; read the subjects in that run's `list_order`.

- `state`: `waiting_for_runs`, `fix_round_allowed` (a threshold was crossed; one fix round is open), `fix_round_used`, or `list_set`.
- `figures` (null while waiting): `saves`, `runs`, `single_run`, `agreement` (`agreeing`, `of`, `percent`; null for a single run), `no_fit`, `unsure` and `largest` (the subject with most tags).

## trial-tags

`pre-kompl subjects trial-tags <file> [--min-own-text <n>] [--min-agreement <pct>] [--max-no-fit <pct>] [--max-share <pct>] [--json]`

File: one run's answer for every trial save, once each. A tag names a subject (by id or name) with a quote, or says no subject fits with a wish:

```json
{ "run": 1, "tags": [
  { "save": "inst_web_k3v9q2x7", "subject": "Birdwatching", "quote": "shorebirds by their winter plumage" },
  { "save": "inst_web_p7d0m4ra", "subject": null, "wish": "Beekeeping" }
] }
```

Run 2 adds `"fresh_context": true`, and only the fresh context that tagged run 2 may send it.

Returns `{ "stored": true, "run", "tags", "subject", "no_fit", "unsure", "results", "trial": { "state", "figures", "crossed" } }`.

- Each entry of `results` has, among other fields, `save`, `outcome` (`subject`, `no_fit` or `unsure`), `subject_name`, `wish`, `check` (`quote_found`, `quote_only_in_folder`, `quote_not_found`, `agent_no_fit`), `found_in` and `unsure_reason` (`dead_page`, `thin_text`). This is code's verdict: accept it.
- `figures` and `crossed` are null until the run that completes the trial. Then `crossed` lists `[ { "threshold", "percent", "setting", "text" } ]` (agreement under 80%, no subject fits over 20%, one subject over a third). Empty `crossed`: the list is set at once (`state` `list_set`). Otherwise `state` is `fix_round_allowed`.

| Rule | What to do |
| --- | --- |
| `bad_shape` | Send the shape above; `run` is 1 or 2. |
| `no_trial` | Run `pre-kompl subjects trial --run 1 --json` first. |
| `trial_complete`, `run_already_in` | That run is stored; go to the next step. |
| `single_run_recorded` | The trial is a single run; run 2 is not taken. |
| `not_fresh` | Only a fresh context sends run 2. If you can't start one, run `pre-kompl subjects single-run --json`. |
| `not_in_trial`, `missing_saves`, `duplicate_save` | Answer every trial save exactly once, and no other save. |
| `unknown_subject` | Use a subject id or name from the trial output, or `"subject": null` with a wish. |
| `missing_quote`, `quote_too_short` | Quote at least 3 letters or digits from the save's own text. |
| `missing_wish` | A "no subject fits" answer needs a `wish`. |

## single-run

`pre-kompl subjects single-run [--json]`

Records that run 2 could not start in a fresh context. Returns `{ "recorded": true, "single_run": true, "trial": { "state", "figures", "crossed" } }`; the trial completes on run 1 alone, without an agreement figure. Tell the user "single run". Refusals: `no_trial`, `trial_complete`, `run_already_in`, `single_run_recorded`.

## set

`pre-kompl subjects set [--json]`

Sets the proposed list after a complete trial: after the fix round, or to keep the list as it is. Returns `{ "set": true, "subjects", "retired", "trial": { "state", "figures" } }`. Refusals: `list_is_set` (already set: go on to tagging), `no_proposed_list`, `no_trial`, `trial_not_complete` (send the missing run first).

## queue

`pre-kompl subjects queue [--limit <n>] [--json]`

Returns `{ "list_state": "set", "remaining", "shown", "limit", "subjects": [ { "id", "name", "for", "not_for" } ], "saves": [ ... ] }`. `saves` has the first `limit` saves still to tag (50 by default), with the same fields as the sample's saves except `position` and `summary`; `remaining` counts all of them. Trial saves come back here and are tagged again. A smaller `--limit` gives shorter batches.

Refusals (`"shown": false`): `no_trial`, `trial_not_complete`, `list_not_set` (the fix round is open: propose or set first).

## tag

`pre-kompl subjects tag <file> [--min-own-text <n>] [--json]`

File: one batch, `{ "tags": [ ... ] }`, with the same tag shapes as `trial-tags` and no `run`. Returns `{ "stored": true, "batch", "tags", "subject", "no_fit", "unsure", "results", "remaining" }`. `results` is as in `trial-tags`, and `unsure_reason` can also be `trial_disagreed` (the two trial runs answered that save differently). Send batches until `remaining` is 0.

Any problem refuses the whole batch (`"stored": false`):

| Rule | What to do |
| --- | --- |
| `no_trial`, `trial_not_complete`, `list_not_set` | Finish the trial and set the list first. |
| `bad_shape`, `no_tags` | Send `{ "tags": [ ... ] }` with at least one tag. |
| `unknown_save`, `duplicate_save` | Use save ids from `queue`, each once. |
| `covered_by_topic`, `already_tagged` | That save needs no tag: leave it out and resend. Never undo a batch to get past this. |
| `unknown_subject`, `missing_quote`, `quote_too_short`, `missing_wish` | As in `trial-tags`. |

## undo-batch

`pre-kompl subjects undo-batch <batch-id> [--json]`

Only when the user asks. Removes the whole batch's tags, so its saves are not yet tagged again. Returns `{ "undone": true, "batch", "tags_removed", "remaining" }`. Refusals (`"undone": false`): `unknown_batch`, `batch_already_undone`.

## review

`pre-kompl subjects review [--batch <id> | --subject <id|name>] [--json]`

Reads only; use it to find a batch the user means. With no flag: `{ "batches": [ { "id", "date", "made_by", "counts", "undone_at" } ], "subjects": [ { "id", "name", "state", "sure", "unsure" } ], "counts" }`. `--batch <id>`: that batch and its tags. `--subject <id|name>`: that subject's `sure` and `unsure` tags. Refusals (`"shown": false`): `unknown_batch`, `unknown_subject`, `bad_shape` (both flags given).

## counts

`pre-kompl subjects counts [--max-share <pct>] [--max-near-empty <pct>] [--json]`

The whole catalog's figures: `{ "saves", "subjects", "with_subject", "through_topics", "tagged", "no_fit": { "saves", "percent" }, "unsure": { "saves", "percent" }, "not_yet_tagged", "largest": { "subject_id", "name", "saves", "percent" } | null, "near_empty": { "count", "of", "percent", "subjects": [ { "id", "name", "saves" } ] }, "per_subject": [ { "id", "name", "saves" } ], "levels": { "max_share", "max_near_empty" }, "crossed": [ { "level", "percent", "setting", "text" } ], "reproposal": { "flag", "judged", "not_judged", "set_at", "cleared_at", "reasons" } }`.

- Every percent is of all saves, except `near_empty.percent`, which is of the subjects on the set list. A subject's saves are its sure tags plus the saves its topic words cover; unsure tags never count toward a subject.
- `--max-share` here is the largest subject's share of **all saves** (default a quarter), not the trial's share of trial tags. `--max-near-empty` is the share of subjects with 0 or 1 save (default a quarter). A figure exactly at a level does not cross it.
- It does not only read: once the list is set, no save is waiting to be tagged and no new proposed list is waiting, a crossed level records a request for a new list at the next sync (`reproposal.flag` `"set"`). The request stays set, with its first `set_at` and `reasons`, until a new list is proposed. Otherwise `judged` is false and `not_judged` says why.

Refusals (`"shown": false`): `no_trial`, `trial_not_complete`, `list_not_set`.

## digest

`pre-kompl subjects digest [--write] [--tokens <n>] [--max-share <pct>] [--max-near-empty <pct>] [--json]`

- `--write` is the last step of every run once the list is set. It works out the counts and the next-sync request exactly as `counts` does, stores one digest of plain facts (only the latest is kept) and returns `{ "written": true, "digest": { ..., "agent_tokens", "changes", "text": [ ... ] } }`. Give the user the `text` lines as they are.
- `--tokens <n>` is the tokens your agent's host shows for this run; leave it out when the host shows none. pre-KOMPL never measures tokens.
- Without `--write` it prints the latest digest exactly as it was written (`--json`: the stored digest object).

Refusals (`"shown": false` without `--write`, `"written": false` with it): `no_trial`, `trial_not_complete`, `list_not_set`, `no_digest` (none written yet), `bad_shape` (`--tokens` without `--write`).

## status

`pre-kompl status` (plain text only) ends with a section like this:

```
Subject tags (list set, 24 subjects):
  With a subject:   310 (40 through topic words, 270 tagged)
  Unsure:           12
  No subject fits:  21
  Not yet tagged:   0
```

The heading says `no list yet`, `list proposed, N subjects` or `list set, N subjects`. The four counts add up to every save. "Through topic words" are saves covered by a subject's variants; they are never tagged in batches.

## Trial run brief

Give this block, word for word, to the fresh context that runs trial run 2, with the path of the working folder. Give it nothing else: not your run 1 answers, not your notes about saves, not your view of the list.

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
   - Answer dead or nearly empty saves too; code will mark them unsure.
3. Write the file run2.json in the working folder:
   { "run": 2, "fresh_context": true, "tags": [
     { "save": "<save id>", "subject": "<subject id or name>", "quote": "<words from the save>" },
     { "save": "<save id>", "subject": null, "wish": "<subject you would want>" } ] }
4. Run: pre-kompl subjects trial-tags run2.json --json
   If it is refused ("stored": false), fix every listed problem and run it again.
   A tag that code turns into "no_fit" or "unsure" is accepted; never resend to change it.
5. Reply with the "trial" block from the answer ("state", "figures", "crossed") and nothing else.
```
