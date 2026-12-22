# Known-answer test harness

A builder-only tool for proving the subject method before release (FR-47, approved by D-010). It loads a test catalog with known answers into a scratch pre-KOMPL catalog with no network call, scores a finished subject run against the answer key, and builds the silver check from a catalog copy.

It is not part of the product:

- it lives outside `src/`, so `npm pack` never publishes it;
- it is not a `pre-kompl` subcommand, and the `pre-kompl-search` skill never mentions it;
- it is not a test runner. It adds no dependency and uses the product's own modules.

Run it from the repository root:

```bash
npx tsx --no-warnings harness/known-answer.ts <load|score|silver> ...
```

## Safety rules

- Every path the harness writes, and every catalog it reads, must be inside `test-fixtures/`. That folder is git-ignored. A path outside it is refused with `outside_test_folder`.
- `load` only creates a new catalog file. It refuses an existing one (`catalog_exists`), so it can't write into a real catalog.
- `score` and `silver --from` open catalogs read-only.
- Never point the harness at the real catalog. For the silver check, copy all three catalog files (`catalog.db`, `-wal`, `-shm`) into `test-fixtures/` first.
- Test catalogs built from real saves (the silver check) hold personal data. They stay in `test-fixtures/`. Nothing drawn from them goes into a committed file.

## The test catalog format

A test catalog is two JSON files. The answer key is kept in its own file, so the catalog the agent works on holds no answers.

`catalog.json` is an array of saves:

```json
[
  {
    "id": "s01",
    "url": "https://example.com/bread/sourdough-starter",
    "title": "Sourdough starter guide",
    "description": "Feeding schedule and hydration for a starter.",
    "folder": "Kitchen|Bread",
    "video_tags": [],
    "link_state": "ok"
  }
]
```

- `id`: a unique, non-empty string.
- `url`, `title`, `description` and `folder` are strings; use `""` for none. A folder is `|`-separated.
- `video_tags`: an array of strings. Only a YouTube address may have tags.
- `link_state` is one of these:

  | link_state | Stored as |
  | --- | --- |
  | `ok` | `ok`, access `live` |
  | `dead` | `partial / dead_link`, access `broken` |
  | `parked` | `partial / parked`, access `broken` |
  | `taken_over` | `partial / taken_over`, access `broken` |

  The three non-ok states are dead pages to the tag checks, so those saves are stored as unsure whatever the agent answers.

- Extra fields are ignored.

`answer-key.json`:

```json
{
  "writer_model": "who wrote the catalog",
  "subjects": [
    { "name": "Bread baking", "for": "Baking bread at home.", "not_for": "Kitchen shops." }
  ],
  "saves": { "s01": "Bread baking", "s02": "FITS NOTHING" },
  "notes": {}
}
```

- Each save id maps to a planted subject's name or to `FITS NOTHING` (any case).
- Names match regardless of case and spacing.
- Every catalog save must have an answer, and every answered id must be in the catalog.
- `notes` is optional and free-form.

## `load`

```bash
npx tsx --no-warnings harness/known-answer.ts load <catalog.json> <answer-key.json> --db test-fixtures/<name>.db [--json]
```

What it does:

- It validates both files and lists every problem at once. On any problem it writes nothing.
- Then it creates the new catalog and writes every save in one transaction: one instance, one item and one search row per save.
- Rows go through the product's own row code, so the saves are searchable like ingested ones.
- No fetch is allowed while it loads, so a load that finishes proves no network call was made.
- If anything fails, the transaction rolls back and the new files are deleted.
- GitHub topics are never stored.

The rule ids it can refuse with:

- `bad_shape`, `duplicate_id`, `bad_link_state`;
- `unsupported_address`: not http(s), a gist, or an address its source can't read;
- `duplicate_address`: two saves would merge into one row;
- `video_tags_not_youtube`;
- `unkeyed_save`, `key_for_unknown_save`;
- `unknown_planted_subject`, `duplicate_subject`;
- `outside_test_folder`, `catalog_exists`, `load_failed`.

A shortener address is loaded as a web save, unresolved.

After loading, run the subject chain on the scratch catalog with `PRE_KOMPL_DB` set to it (and `PRE_KOMPL_HOME` inside `test-fixtures/`).

## `score`

```bash
npx tsx --no-warnings harness/known-answer.ts score <catalog.json> <answer-key.json> --db test-fixtures/<name>.db [--agent <label>] [--tokens <n>] [--json]
```

The scorer reads the run's stored tag states and writes nothing; redirect its output into `test-fixtures/` to keep it. It refuses these catalogs:

- `save_not_loaded`: a save is missing;
- `extra_saves`: the catalog holds saves that aren't in the file;
- `topic_covered_saves`: a save is covered by topic words, so the catalog wasn't loaded by the harness.

### How a run is scored

N is the number of saves in the key.

1. The run's answer for each save is the state the product stored:
   - a subject;
   - "no subject fits";
   - unsure, which keeps its checked answer (a subject, else "no subject fits");
   - not yet tagged, which is no answer.
2. The mapping runs both ways. It covers every save answered with a run subject, unsure saves included.
   - Each run subject maps to the key value (planted subject or FITS NOTHING) held by most of its saves. A tie goes to the value listed first in the key's `subjects`, with FITS NOTHING last.
   - Each planted subject maps to the run subject answered for most of its saves. A tie goes to the run subject first by name, then by id. It maps to none when none of its saves got a subject.
3. An answer is correct when:
   - the key says FITS NOTHING and the answer is "no subject fits"; or
   - the answer is run subject A, the key is planted subject T, A maps to T, and T maps to A.

   So an over-broad list (one subject for everything) and an over-split list (a subject per save) both lose points.
4. The three counts add up to N:
   - unsure: the saves stored as unsure;
   - right: the saves stored with a subject or "no subject fits" whose answer is correct;
   - wrong: everything else. A save not yet tagged counts as wrong, so a run that stopped early loses points.
5. Fit-nothing caught: of the saves the key says fit nothing, how many were stored as "no subject fits". An unsure save is not caught.
6. Unsure against other saves:
   - the unsure wrong rate is the unsure saves whose kept answer is not correct, over U unsure saves;
   - the other wrong rate is the wrong saves, over N − U;
   - "times" is the first rate over the second.

   With a zero denominator, times is null and a note says why:
   - "no unsure saves";
   - "no other saves";
   - "unsure wrong, no other save wrong";
   - "nothing wrong".
7. Tokens per 100 saves = round(tokens × 100 / N). `--tokens` is the run's total as the agent reported it; add input and output when it reports them apart. Tokens are a measure, not a pass rule.

### The pass line

The pass line is judged on whole counts:

| Line | Met when |
| --- | --- |
| `right_85` | right × 100 ≥ 85 × N |
| `wrong_10` | wrong × 100 ≤ 10 × N |
| `unsure_15` | unsure × 100 ≤ 15 × N |
| `fit_nothing_half` | there are fit-nothing saves, and caught × 2 ≥ their number |
| `unsure_2x` | U > 0, N − U > 0, and unsure wrong × (N − U) ≥ 2 × other wrong × U |

The `unsure_2x` line is not met with no unsure saves, because unsure then pointed at nothing. It is met when nothing is wrong at all.

A run passes only when all five lines are met. The mark applies to the synthetic catalogs only: a silver score is reported, never a pass rule.

## `silver`

```bash
npx tsx --no-warnings harness/known-answer.ts silver --from test-fixtures/<copy>/catalog.db --out test-fixtures/<dir> [--json]
```

It builds a test catalog pair from a catalog copy's GitHub saves with topics:

- The saves are every GitHub save whose topics are a non-empty list.
- Ids are `g01`, `g02` and so on, in instance-id order.
- The topics themselves are left out, so the agent must judge each save from its text.
- The key comes from the copy's own subject list: the proposed or set subjects, and the topic groups they hold.
- Each save's planted subject is the subject holding the most of its topic words.
  - A tie goes to the subject holding more of these saves overall, then to the first by name.
  - A save no subject holds is FITS NOTHING.
- `notes` gives the counts, and lists the saves whose tie was broken by rule.

It refuses with these rule ids:

- `outside_test_folder`;
- `out_exists`, so it never overwrites a pair;
- `no_catalog`;
- `no_topic_saves`;
- `no_topic_mapping`, when no proposed or set subject holds a topic group.

Load the pair with `load`, run the chain, and score it. The score is reported, never a pass rule.
