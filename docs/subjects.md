# Subjects: how the run works

This page explains what happens when your agent builds and looks after your catalog's subject list. You never need to type these commands: you ask your agent in plain words, and the agent skill (`skills/pre-kompl-search/SKILL.md`) tells it every step. The contract for each command (file shapes, JSON fields, refusals) is in [subject-run.md](../skills/pre-kompl-search/subject-run.md); this page does not repeat it.

The examples come from a small test catalog of 10 saves about birds and pottery.

## The steps

| Step | Command | What happens |
| --- | --- | --- |
| 1. Sizes | `subjects counts` | Code gives the size rules for this catalog (see below) |
| 2. Titles | `subjects titles` | Every save's title, site and last folder, one line each; the agent reads them all once |
| 3. Sample | `subjects gather`, `subjects sample` | Code lists the evidence (GitHub topic words grouped by spelling, recurring title words, video tags, sites and channels), then draws 50 saves (without GitHub topics) spread across sources and folders, and keeps that sample |
| 4. Summaries | `subjects summaries <file>` | The agent writes one line in its own words per sample save, before it thinks about any list |
| 5. Propose | `subjects propose <file>`, `subjects list` | The agent sends its list: each subject has a name, a "for" note and a "not for" note. Code checks the rules: no duplicate names, every note present, no catch-all names such as "Misc" or "Household stuff" |
| 6. Set | `subjects set` | The list is set, without a trial unless you asked for one |
| 7. Tag | `subjects queue`, `subjects tag <file>` | The agent tags the catalog in batches (50 saves at a time) until none is left |
| 8. Consolidate | `subjects consolidate` | Subjects under the size floor are retired and their saves go back to the queue; a subject above the split size gets one split review |
| 9. Re-tag | `subjects queue`, `subjects tag <file>` | The returned saves are tagged again |
| 10. Split review | `subjects change <file>` or `subjects consolidate --keep "<reason>"` | The agent splits the large subject by meaning, or keeps it with a reason of at least 20 characters |
| 11. Wishes | `subjects wishes`, `subjects add-wished <file>` | Wishes from "no subject fits" answers that at least the floor of saves share become new subjects; their saves are offered for a re-tag (`queue --retag`, `tag --retag`). A wish under 3 letters ("AI", "UX") stays on its save as a tag word and never becomes a subject |
| 12. Digest | `subjects digest --write` | Code writes a short report of plain facts, which the agent passes on to you |

A run can stop and go on later: `pre-kompl status` shows whether there is no list yet, a proposed list or a set list, and the agent picks up from there.

## Size rules

The sizes come from your catalog's number of saves, and no setting changes them. `subjects counts` prints them:

- **Floor:** a new subject needs at least 3% of the saves (between 3 and 20 saves).
- **Keep floor:** a set subject is kept down to half the floor (at least 3 saves).
- **Band:** how many subjects the list aims at.
- **Split size:** a subject above 6 floors is reviewed for a split.

At 150 saves: floor 5, keep floor 3, 6 to 12 subjects, split review above 30 saves. At 400 saves: 12, 6, 7 to 13, 72. A very small catalog gets a narrow band: the test catalog of 10 saves aims at 1 to 1 subjects, and its list of 2 was stored with a warning. A list outside the band is always stored with that warning, never refused.

The digest the agent wrote at the end of the test run:

```text
Subject digest, 2026-12-23 09:03 UTC
The list has 2 subjects: Birdwatching, Pottery glazes.
8 of 10 saves have a subject.
No subject fits: 1 save (10%).
Unsure: 1 save (10%).
The largest subject is "Birdwatching" with 4 saves (40% of all saves).
For 10 saves, a subject needs at least 3 saves, and the list aims at 1 to 1 subjects.
After tagging, no subject had fewer than 3 saves.
The list was set without a trial.
The agent last read the titles of all saves on 2026-12-23 09:01 UTC.
This is the first digest.
```

`pre-kompl subjects digest` (without `--write`) prints the latest digest again. Other read-only views: `subjects list` (the list with its notes; `--out <file>` saves a copy to a new file and refuses an existing one) and `subjects review` (tags by batch and by subject, with unsure ones apart).

## Corrections and undo

Before the list is set, a change is simply a new proposal. Once it is set, corrections go through `pre-kompl subjects change <file>`, with a JSON file that says who asked and what to change. The agent writes `"asked_by": "user"` only for a change you asked for in words, and `"agent"` for its own. For example:

```json
{ "asked_by": "user", "changes": [
  { "action": "rename", "subject": "Birdwatching", "name": "Birding" },
  { "action": "notes", "subject": "Pottery glazes", "not_for": "Throwing and shaping clay; kilns" }
] }
```

```text
Applied 2 changes as chg_d0dbcdbe-b75 (asked by user):
  #3 rename sub_1c57c56f-2b9: "Birdwatching" -> "Birding"
  #4 notes "Pottery glazes" (sub_3de55b7c-a63): "not for" edited
Undo the newest with `pre-kompl subjects undo --asked-by <user|agent>`.
```

- **rename** changes only the name; tags and search results stay.
- **notes** edits the "for" and "not for" notes.
- **merge** moves one subject's topic words and tags into another and retires the first, for example `{ "action": "merge", "subject": "Shorebirds", "into": "Birding" }`. `into` must be a subject on the set list.
- **split** makes a new subject out of an existing one (topic words optional); the old subject's tagged saves go back to the queue to be tagged again.
- **retire** takes a subject off the list; its tagged saves go back to the queue.

A file applies completely or not at all, and the list rules are checked after every change. A change the agent makes on its own can't overrule a change you asked for: it is refused, and the agent tells you.

Everything is logged. `pre-kompl subjects log` shows the log, newest first, and which change undo would reverse next. `pre-kompl subjects undo --asked-by user` (or `agent`) reverses the newest change not yet undone, one change at a time: a correction together with the tag moves it caused, a whole tag batch, a subject added from wishes, or the spelling joins of an import. Setting the list itself is not undone. If something changed the same rows since, undo refuses rather than guess. To undo one specific batch of tags, `pre-kompl subjects undo-batch <batch-id>` (batch ids come from `subjects review`); its saves are then waiting to be tagged again. The agent undoes a batch only when you ask.

## After a new import

When a list is set, every `ingest` ends with a subject step. Importing a notes file with one new link:

```text
  Subjects (list set):
    Joined by spelling:   0 words
    Waiting for review:   0 words in 0 groups → `pre-kompl subjects new-words`
    Waiting to be tagged: 1 saves, 1 from this import → `pre-kompl subjects queue`
```

- A new GitHub topic word spelled like a word a subject already holds (`field-guides` next to `field-guide`) joins that subject at once. The join is logged, and `subjects undo` removes it.
- Topic word groups that reached 3 saves after the list was set wait for review: `pre-kompl subjects new-words` lists them. They stay searchable with `--topic` until the next new list takes them up.
- New saves wait in `pre-kompl subjects queue` until your agent tags them.

## Upkeep after each sync

After each import, the agent runs `pre-kompl subjects upkeep` first and follows its steps in the order upkeep prints them: tag the queue, group the wishes, re-tag the offered saves, start any requested new list, answer any split review, and end with the digest. Upkeep counts once per sync: a second call with no import in between retires nothing.

- **Small subjects.** A set subject is retired when it is below the keep floor at two syncs in a row. A subject whose retirement was undone, one you changed, or a new subject whose saves are not re-tagged yet is kept.
- **Large subjects.** A subject above the split size, or one that has grown to 1.5 times its size at its last review, gets one split review. The digest waits until it is answered.
- **A new list.** It is requested when the number of subjects is outside the band at two judged syncs in a row, or when the catalog has doubled since the list was set. The agent then draws a new sample, writes its summaries, proposes and sets the new list. Subjects that keep their identifier keep their tags; the saves of dropped subjects return to the queue.
- **Re-tags before the digest.** After any new subject (from wishes, a split or a new list), its offered saves are re-tagged before the digest is written. An unsure save is offered for a retry at most 2 times; after that it stays unsure.

## The optional trial

Only when you ask, for example "test the list before tagging". After `propose` and before `set`, the agent tags 30 saves outside the sample twice (`subjects trial`, `subjects trial-tags <file>`), the second time in a fresh context (a subagent or a new session) that never saw the first answers. If the two runs agree on under 80% of saves, or more than 40% fit no subject, the agent may change the list once; otherwise the list is set as it is. If the agent can't start a fresh context, it records a single run (`subjects single-run`) and agreement is not measured. Once a trial is drawn, saves the two runs answered differently are stored as unsure when the catalog is tagged.
