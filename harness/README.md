# Known-answer test harness

A builder-only tool for proving the subject method before release (FR-47, approved by D-010). It loads a test catalog with known answers into a scratch pre-KOMPL catalog with no network call, scores a finished subject run against the answer key, and builds the silver check from a catalog copy.

It is not part of the product:

- it lives outside `src/`, so `npm pack` never publishes it;
- it is not a `pre-kompl` subcommand, and the `pre-kompl-search` skill never mentions it;
- it is not a test runner. It adds no dependency and uses the product's own modules.

Run it from the repository root:

```bash
npx tsx --no-warnings harness/known-answer.ts <load|score|stability|silver> ...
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

  Since D-025 the three non-ok states no longer make a tag unsure; only thin own text does, so a dead page's tag is checked like any other.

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
- `notes` is optional and free-form; the scorer never reads it.
- Key format v2 adds two optional fields, which only the fair score reads:
  - `granularity`: `{ "rule": "<the rule in words>", "min_subject_saves": 5, "tolerate_clean_splits": true, "declared_merges": [["Subject A", "Subject B"]] }`. The minimum is a whole number of at least 1; each merge is two planted subjects (`unknown_planted_subject` otherwise).
  - `acceptable_extra_groups`: `[{ "name": "Shopping and deals", "saves": ["s009", "s084"] }]`, fits-nothing saves a run may fairly give a subject of their own. Each save must be FITS NOTHING in the key (`extra_save_not_fits_nothing`).
  - Wrong types are `bad_shape`. `load` accepts both fields and writes neither into the catalog.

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
npx tsx --no-warnings harness/known-answer.ts score <catalog.json> <answer-key.json> --db test-fixtures/<name>.db [--agent <label>] [--tokens <n> | --transcript <file>] [--started <epoch s> --ended <epoch s>] [--concurrency <n>] [--json]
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
7. Tokens per 100 saves = round(tokens × 100 / N). Give the total with `--tokens`, or give `--transcript` and the last `result` event's usage is summed (input, output, cache read, cache creation) and its `total_cost_usd` becomes `cost_usd`. `tokens.source` says which. Tokens are a measure, not a pass rule.

Steps 1 to 6 are the strict score. Its fields keep their names at the top level (`right`, `wrong`, `unsure`, `fit_nothing`, `mapping` and the rest); the fair score sits beside it.

### The fair score

The fair score reads the key's v2 fields (see the format above). Each run subject R is described by its sure saves only (stored with that subject): n, the two key values holding most of them (T1, T2, tie by key order, FITS NOTHING last), p1 = T1's share and p12 = the two together. A save stored with a subject or "no subject fits" is fair-right when:

- it is strict-right; or
- clean split (only with `tolerate_clean_splits`): its key is T1, T1 is planted, p1 ≥ 0.9 and n ≥ the minimum; or
- declared merge: T1 and T2 are a `declared_merges` pair, p12 ≥ 0.9, and its key is T1 or T2; or
- acceptable extra: its key is FITS NOTHING, R's T1 is FITS NOTHING with p1 ≥ 0.9 and n ≥ the minimum, and R holds at least 80% of one `acceptable_extra_groups` list. These saves also count as caught.

It counts per save, so one stray save of a declared partner in a pure subject is right too. Fair unsure is strict unsure; fair wrong is N − fair right − unsure. A key without the v2 fields gives fair = strict.

Also reported:

- `shape`: a class per run subject, the first that matches: `fn_extra` (T1 is FITS NOTHING, p1 ≥ 0.5, with `acceptable`), `small` (n < the minimum, 5 when the key states none), `declared_merge` (p1 < 0.9, p12 ≥ 0.9), `undeclared_merge` (T2 planted, p1 < 0.9, at least 3 saves outside T1), `match` (R and T1 map to each other), `clean_child` (p1 ≥ 0.9), `mixed`. `shape_counts` counts all seven.
- `bcubed_f` (percent) and `vi.over_split` = H(run | key), `vi.over_merge` = H(key | run), in bits. A run subject is a cluster, unsure saves included; no-fit, untagged and fits-nothing saves are singletons in B-cubed and one label in VI.
- `answers`: every save's answer (a run subject's name, `FITS NOTHING`, or null), which `stability` reads.

### Time

`--started` and `--ended` (epoch seconds, both or neither) and `--concurrency` fill `time`; without any of them it is null. All are whole seconds:

- `wall_s` = ended − started, and `per_100_saves_s` = round(wall × 100 / N);
- `list_building_s`: start to the first `list_set` change;
- `tagging_s`: that to the last `tag_batch` change;
- `after_tagging_s`: that to the end;
- `concurrency`: as given. A consolidation phase has no action name yet (FEATURE-032), so its re-tags would count as tagging.

More refusals: `tokens_twice`, `bad_tokens`, `bad_time`, `bad_concurrency`, and for `--transcript` `outside_test_folder`, `no_transcript` or `no_result_event` (then use `--tokens`).

### The pass line (v2)

The pass line is judged on whole counts, with the fair figures:

| Line | Met when |
| --- | --- |
| `fair_right_85` | fair right × 100 ≥ 85 × N |
| `fair_wrong_10` | fair wrong × 100 ≤ 10 × N |
| `unsure_15` | unsure × 100 ≤ 15 × N |
| `fit_nothing_half` | there are fit-nothing saves, and fair caught × 2 ≥ their number |

A run passes only when all four lines are met. The strict score is reported beside it (D-024). The unsure lift (`unsure_vs_other.times`) is reported, not a pass rule: one run has too few unsure saves to judge it, so `stability` pools it. The mark applies to the synthetic catalogs only: a silver score is reported, never a pass rule.

## `stability`

```bash
npx tsx --no-warnings harness/known-answer.ts stability test-fixtures/<runs>/*/score.json [--json]
```

It reads score files from `score --json` and groups them by catalog and agent label without its trailing `-<n>` (`dev-opus-2` is in `dev-opus`). Per group:

- each run's run-subject count, with the spread;
- the adjusted Rand index (ARI) of every pair of runs, over the saves' answers, with "no subject fits" and untagged as one cluster; the mean, and each run's mean to the others;
- the medoid: the run with the highest mean ARI to the others (a tie goes to the first label); null for one run;
- the pooled unsure lift, Σ unsure wrong × Σ other ÷ (Σ other wrong × Σ unsure), only with 20 or more unsure saves;
- mean tokens, mean wall seconds and mean seconds per 100 saves, over the runs that report them.

It refuses `bad_shape`, `no_answers` (a score file from before FEATURE-031), `no_agent_label` and `different_saves`.

## `run-agent.sh`

```bash
RUN_CONCURRENCY=<n> sh harness/run-agent.sh <dev|nondev> <opus|sonnet> <label> <out-dir> [--from <run folder>] [--prompt <text>] [--work-root <dir>] [--dry-run]
```

It runs one agent on a synthetic catalog, in folders of its own. First copy the `catalog-dev` and `catalog-nondev` folders into this checkout's `test-fixtures/f016-scores/`.

- `<out-dir>/<label>/` must be inside `test-fixtures/` and new. It gets `catalog.db` (a new `load`, or with `--from` a copy of that run's catalog files), `home/`, and `bin/pre-kompl`, a wrapper for this checkout's `bin/pre-kompl.js`.
- The working folder is `<work-root>/<out-dir name>/<label>/work`, with the `pre-kompl-search` skill in `.claude/skills/`. The default work root is `../pre-kompl-agent-runs` beside the repository, so the agent loads no `CLAUDE.md` or `AGENTS.md`; it refuses a work folder that exists or has one of them in it or above it.
- The environment: `PRE_KOMPL_DB` and `PRE_KOMPL_HOME` point into the run folder; `YOUTUBE_API_KEY`, `GITHUB_TOKEN`, `FIRECRAWL_API_KEY` and `FIRECRAWL_BUDGET` are empty (empty, so `.env` can't fill them); `ANTHROPIC_API_KEY` is unset; the wrapper's folder is first on PATH; HOME stays, for `claude`'s login.
- It writes `env.txt`, `concurrency.txt` and `command.txt`. A real run then writes `start.txt`, runs `claude -p` with rerun2's prompt and flags (`transcript.jsonl`, `stderr.txt`, `exit.txt`), writes `end.txt`, and scores with every time flag into `score.json`.
- `--dry-run` stops before `start.txt`: it sets everything up and prints both commands. A real run costs tokens (D-033).
- It refuses a missing or bad `RUN_CONCURRENCY`, an unknown catalog or model, an out folder outside `test-fixtures/`, an existing label, and a missing catalog pair.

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
