---
name: pre-kompl-search
description: Use when the user asks about content in their pre-kompl catalog — saved bookmarks across YouTube, GitHub, Twitter, and web pages. Triggers include "what X do I have", "find my saved Y", "tools for Z", "did I bookmark anything about W", "show me my repos for", "videos I saved on", and similar questions about previously-bookmarked content. Also use it to build and look after the catalog's subject list, such as "build a subject list", "sort my saves by subject", "tag my bookmarks by subject", "organize my saves into subjects", and requests to rename, merge, split or undo subjects or tag batches. Catalog is a SQLite DB at $PRE_KOMPL_DB or ~/.pre-kompl/catalog.db.
---

# pre-kompl catalog search

The pre-kompl catalog is a personal bookmark catalog. Browser bookmark folders, if the user has any, are kept as an optional signal; notes files and Twitter exports carry no folders at all. The catalog stores Instances (one per real-world resource) and Items (one per bookmark — multiple Items can point at the same Instance).

## Two access patterns

This is the classical LIS dichotomy. Identify which one the user is doing before you query:

- **Known-item search (KIS)**: user remembers something specific exists and wants to retrieve it. Phrases: "the tide-table repo", "that video on the comet flyby", "the tweet with the knot diagram". Top hit is usually the answer.
- **Subject search**: user wants resources ON a topic. Phrases: "what do I have on bird migration", "pottery glaze videos", "guides for birders". Returns a set; user picks from it.

The catalog is shaped for both: descriptive metadata (title, creator, URL) serves KIS, subject access points (folder paths, eventually subject authorities) serve subject search.

## The primary tool: `pre-kompl search`

Almost every catalog question goes through one CLI command. `pre-kompl` is the command installed with npm (`npm link` or `npm install -g .` from the repo); this skill, the Claude Code plugin and the pi package don't include it. Inside the repo, `npx tsx --no-warnings src/cli.ts` is equivalent. If the shell can't find `pre-kompl` and you are not inside the pre-KOMPL repo, tell the user to install pre-KOMPL with npm first (README, Install) instead of working around it.

```
pre-kompl search "<query>" [--source <list>] [--kind <list>] [--folder <prefix>]
                           [--creator <list>] [--topic <list>]
                           [--status <list> | --status all] [--partial <list>]
                           [--subject <name|id>] [--limit <n>] [--json]
```

Filter flags accept comma-separated values. `--creator` prefix-matches authority preferred names (case-insensitive). `--topic` prefix-matches GitHub topic tags from `source_payload_json.topics[]` (GitHub repos only).

Defaults:
- `--status ok` — partial/error rows excluded. Use `--status all` to include them, or `--partial dead_link --status all` to surface specifically that class. When the default hides matching partial rows, the result says how many (`hidden_partial_count`).
- `--limit 20`
- Without `--json`, prints a human-readable Discovery-layer-shaped view: ranked items grouped by source, then a facet panel with refinement suggestions.

The search uses SQLite FTS5 with BM25 ranking, prefix-matching (`bird` matches `birds`, `birding`, `birdsong`), and porter stemming for English. Stopwords (`for`, `with`, `the`, etc.) are dropped automatically — so "guides for birders" is treated as "guides birders". Punctuation is a word break (`iana.org` → `iana org`, `x-ray` → `x ray`); single characters are dropped, so `c++` alone has nothing to search on.

Zero results trigger automatic relaxation: drop the rightmost token and retry (`relaxed_mode: "drop_token"`). If still zero and the original query had 2+ tokens, retry once with OR across all tokens (`relaxed_mode: "or"`). Single-token queries are not OR-relaxed — they are already broad. If all relaxation fails, the search returns honestly empty rather than throwing.

## When to use `--json` vs pretty output

For the user: pretty output, group by source, BM25-ranked.

For yourself (programmatic reasoning before answering the user): always use `--json`. The envelope is:

```json
{
  "query_raw": "what user asked",
  "query_executed": "the* sanitized* fts5* expression*",
  "relaxed": false,
  "relaxed_mode": "none",
  "items": [
    {
      "instance_id": "inst_gh_owner__repo",
      "source": "github",
      "kind": "repository",
      "title": "...",
      "description": "...",
      "url_canonical": "...",
      "ingest_status": "ok",
      "partial_reason": null,
      "creator_name": "preferred name + variants",
      "folder_paths": ["Hobbies|Birds"],
      "topics": ["ornithology", "field-guide"],
      "subjects": [{"id": "sub_...", "name": "Birdwatching", "origin": "agent", "unsure": false}],
      "bm25_rank": -3.42
    }
  ],
  "count": 39,
  "hidden_partial_count": 4,
  "facets": {
    "source": {"github": 19, "web": 20},
    "kind": {"repository": 19, "article": 12, "docs": 8},
    "folder": [{"path": "...", "count": 16}, ...],
    "creator": [{"name": "...", "count": 4}, ...],
    "topic": [{"name": "ornithology", "count": 3}, ...],
    "subject": [{"id": "sub_...", "name": "Birdwatching", "count": 12}, ...]
  },
  "subject": null,
  "unsure_items": [],
  "unsure_count": 0
}
```

`relaxed_mode` is `"none"`, `"drop_token"`, or `"or"`. `topics[]` is populated for GitHub repos (from indexed topic tags); empty for other sources. `folder_paths` is empty for bookmarks outside any folder. `subjects[]` and `facets.subject` are empty until a subject list is set. `hidden_partial_count` is how many partial rows also matched but were hidden by the default `--status ok` (always 0 when `--status` is set). It is common when the user ingested without API keys, since GitHub/YouTube saves then land as `partial / missing_api_key` with only the saved title and URL.

`facets` is the heart of the discovery-layer pattern. They tell you what refinements the user could make. Use them in your answer: "you have 39 results, 19 GitHub repos and 20 web articles, mostly in your Hobbies folder (16) — want me to narrow?" (mention folders only if `facets.folder` is non-empty).

## The schema (for when you need raw SQL)

If `pre-kompl search` doesn't fit (date ranges, exact URL lookup, custom aggregations, dead-link cleanup), drop to the read-only `sql` subcommand:

```bash
pre-kompl sql "SELECT ..." [--json] [--limit <n>]
```

Works on Windows without the `sqlite3` CLI installed. Uses the same `PRE_KOMPL_DB` / `.env` as other commands. Only `SELECT` / `WITH` queries are allowed. Default output is pipe-separated with a header row; `--json` returns an array of row objects.

Tables that matter:

`instances` — one row per real-world resource
- `id` PRIMARY KEY
- `source` — 'youtube' | 'github' | 'twitter' | 'web'
- `kind` — the format; run `pre-kompl kinds --json` for the 21 values and their scope notes (old names such as `github-repo` still work in `--kind` for one release; `sql` sees only the new names)
- `url_canonical` — normalized URL (dedup key)
- `title`, `description` — surface metadata. Length varies by source: GitHub gives ~one line, YouTube 1-2 paragraphs, web's og:description ≤200 chars
- `creator_authority_id` → authorities.id
- `ingest_status` — 'ok' | 'partial' | 'error'
- `partial_reason` — when partial: 'missing_api_key' (GitHub/YouTube saved without a key; title and URL come from the bookmark), 'empty_text' (tweet URL seen only in a browser bookmark or notes file), 'truncated_text', 'dead_link', 'paywalled', 'blocked', 'brand_default_title', 'failed', 'not_html'
- `fetched_at` — unix epoch ms
- GitHub repo `topics[]` — stored in `source_payload_json` at ingest and copied into the FTS `topics` column (searchable via `pre-kompl search`). Not mapped to `subject_authority_ids` yet — see repo `docs/decisions/subject-authorities-deferred.md`.

`items` — one row per bookmark (multiple Items can point at the same Instance)
- `instance_id` FK → instances.id
- `url_as_saved` — exact URL bookmarked (preserves intent — use for click-through)
- `bookmark_folder_path` — pipe-separated, "Folder|Subfolder"; `''` when the bookmark sat outside any folder or the source has no folders. Browser root containers ("Bookmarks bar", "Other bookmarks", "Bookmarks Menu", ...) are stripped.
- `save_date` — unix epoch **milliseconds** (divide by 1000 for SQLite `datetime(..., 'unixepoch')`)

`authorities` — controlled vocabulary
- `type` — 'creator' | 'subject'
- `preferred` — canonical display name
- `variants_json` — JSON array of alternate names

## The folders question

Folders are optional. Many users have none, or only a few. When they exist, folder names are the user's personal pre-coordinate classification (Ranganathan PMEST-style: they've decomposed each bookmark into facets and concatenated them into a folder path). They are searchable — the FTS row includes folder segments, so a query "bird migration" matches the folder `Hobbies|Bird Migration` via the "bird" + "migration" tokens.

Do NOT hard-code folder name mappings. Different users have different folder schemes; some have no useful folders at all. Let the FTS handle it: queries that match folder tokens will surface those rows. Use the `facets.folder` in the response to learn THIS user's taxonomy from the result set.

When a user's question maps cleanly to a folder ("anything in my Hobbies folder"), use `--folder` directly:

```
pre-kompl search "bird migration" --folder "Hobbies"
```

`--folder` is a prefix match on the stored path, so `--folder "Hobbies"` also covers `Hobbies|Birds`. But don't assume; check first by running the bare search and reading `facets.folder`.

## Honest limits to surface

- **Descriptions are short.** GitHub gives ~one line, web's og:description is one sentence. If user asks comparative questions ("which is best for X", "does Y handle streaming"), the catalog has triage-grade metadata, not body content. Say so plainly. Don't fabricate. Offer to list the candidates so they can open and compare.
- **Folder match is keyword-shaped.** If user types "astronomy" and their folders are all named "Cooking" / "Woodwork" / "Music", folder facet won't help. Keyword search across titles/descriptions still works.
- **Partial rows are excluded by default.** If `hidden_partial_count > 0`, rerun with `--status all` before saying "nothing found": without API keys, every GitHub/YouTube save is partial. Use `--partial dead_link --status all` to surface cleanup candidates.

## Agent query playbook

Follow this multi-pass flow before answering catalog questions:

1. **Always start** with `pre-kompl search "<phrase>" --json`. Identify KIS vs subject search from the user's phrasing.
2. **Subject questions take several searches.** The catalog matches keywords, not sentences: turn the question into 2–4 keyword searches (the core term, a synonym, a narrower `--source` or `--kind` pass where the facets suggest it), then merge the hits by `instance_id` so a resource found twice is listed once. Answer from the merged set, grouped by kind or source, with a short note on why each top hit fits the question.
3. **If `count === 0`:** shorten the query → try anchor synonyms (e.g. "ceramics" → "pottery") → try single-token searches → read `facets.folder` from a broad `--limit 5` probe if needed.
4. **If subject + inventory question** ("how many X do I have"): dedupe by `instance_id` in your head — multiple Items can point at the same Instance; don't count duplicate rows as separate resources.
5. **Status scope:** default `--status ok` for "useful stuff"; `--status all` for audit/debug or dead-link cleanup.
6. **When to refine:** read `facets` and offer `--source`, `--folder`, `--creator`, or `--topic` narrowings when the result set is large or ambiguous.
7. **Response template:** state count + source/kind split + dominant folder (only if the user has folders) + top 3–5 hits + one refinement offer.

Examples of facet-driven refinement:

```
pre-kompl search "glaze" --creator potter --json
pre-kompl search "" --topic ornithology --source github --json
```

## Patterns

**Subject search**: just call `pre-kompl search "<topic>" --json`, summarize the count + top hits + dominant facets, offer narrowings.

**Known-item search**: same, but treat the top result as the answer when BM25 rank is high and the query was specific.

**Creator browse** ("what else by X") — prefer search filters when possible:
```bash
pre-kompl search "" --creator potter --json
```

For joins search can't express:
```bash
pre-kompl sql \
  "SELECT i.title, i.url_canonical, i.source FROM instances i
   JOIN authorities a ON i.creator_authority_id = a.id
   WHERE a.preferred LIKE '%potter%' AND i.ingest_status='ok'"
```

**Recent saves**:
```bash
pre-kompl sql \
  "SELECT i.title, i.source, datetime(it.save_date/1000,'unixepoch') AS saved
   FROM items it JOIN instances i ON it.instance_id = i.id
   WHERE i.ingest_status = 'ok'
   ORDER BY it.save_date DESC LIMIT 20"
```

**Folder tree** (when no match, show user what they have; empty if they don't use folders):
```bash
pre-kompl sql \
  "SELECT bookmark_folder_path, COUNT(*) c FROM items
   WHERE bookmark_folder_path != ''
   GROUP BY bookmark_folder_path ORDER BY c DESC"
```

**Search by subject** (once the user's subject list is set): `pre-kompl search "" --subject "Birdwatching" --json` takes a set subject's name or id. Each hit's `subjects[]` says how it holds the subject: `"origin": "topic"` (a GitHub topic word) or `"agent"` (a tag). Saves tagged unsure are listed apart, in `unsure_items` and `unsure_count`: mention them as "maybe". `facets.subject` counts saves per subject in any search, and a plain keyword search also matches subject names (`pre-kompl search "birdwatching"`).

**Dead-link cleanup**: `pre-kompl search "" --partial dead_link --status all --limit 100 --json` or via `pre-kompl partials`.

## The subject run

Your agent can build this catalog's subject list and tag every save with it. You (the agent) write the list and the tags; pre-KOMPL's code checks the list rules, checks that every quote really is in the save's own text, and marks saves with too little evidence as unsure. The user takes no step and approves nothing, and can ask in plain words at any time to rename, merge, split, retire or undo. Always add `--json` (except to `pre-kompl status`, which has none), and run each command on its own, exactly as shown: no pipe, redirect, `cd` or other command around it, and read its whole JSON answer. Send your answers as JSON files written in your working folder, the current folder you run `pre-kompl` from (never a temporary folder), with your file-writing tool if your agent has one. If your agent can make several tool calls in one turn, write each file and run the command that sends it in the same turn, the file first: every extra turn re-reads the whole run so far. The run needs no other shell command and no other file. `subject-run.md`, beside this file, holds every file shape, output field and refusal rule id: read it before you start.

### Where am I

If a run was started before, find the stage first and go on from there; never start over. `pre-kompl status` (plain text, no `--json`) ends with a `Subject tags` section whose heading says `no list yet`, `list proposed` or `list set`. Then:

- **No list yet:** `pre-kompl subjects sample --json` prints the stored sample; `summaries_in` says how many summaries are in. Go on at step 3 or 4.
- **List proposed:** run `pre-kompl subjects set --json` (step 6). Only if the user asked for a trial and one was drawn, `pre-kompl subjects trial --json` gives its `state`; follow "The optional trial" in `subject-run.md`.
- **List set:** `pre-kompl subjects queue --json` (step 7). When `remaining` is 0, `pre-kompl subjects counts --json`: if `round.state` is `"due"`, run step 8; then steps 9 to 12.

### The steps

1. **Sizes.** `pre-kompl subjects counts --json`. Before a list is set it is refused (`list_not_set`, exit 1); that is expected here, and the answer still carries `size`: `floor`, `keep_floor`, `band` and `split_above` for this catalog. Use these numbers in every later step.
2. **Titles.** `pre-kompl subjects titles --json`: every save's title, site and last folder, one line each. Read it once, whole, so the list covers the whole catalog and not only the sample.
3. **Sample.** `pre-kompl subjects gather --json` (GitHub topic groups and recurring clues), then `pre-kompl subjects sample --json`: 50 saves to read closely.
4. **Summaries.** Before you think about any list, write one line in your own words for every sample save, and send them with `pre-kompl subjects summaries <file> --json`.
5. **Proposal.** From the titles, the summaries and the gather, write the list; read it again, merge subjects that overlap and sharpen every "for" and "not for" note. Aim inside `size.band`. A topic with at least `size.floor` saves in the titles gets its own subject, even when the sample holds only one or two of them, as long as the list stays inside `size.band`. Do: 6 kiln-firing titles become "Kiln firing". Don't: fold them into "Pottery glazes" with "kilns" in its notes. Send it with `pre-kompl subjects propose <file> --json`, then check it with `pre-kompl subjects list --json`. Variants are GitHub topic words from the gather only, never folder words; leave them out when there are none.
6. **Set.** `pre-kompl subjects set --json`. No trial on a first run (rule g).
7. **Tag everything in batches.** `pre-kompl subjects queue --json` shows the saves still to tag. Tag every save shown (see "How to tag a save") and send them with `pre-kompl subjects tag <file> --json`, in the same turn as writing the file. Its `results` lists only the saves code changed or flagged. Repeat until `remaining` is 0.
8. **Consolidate.** `pre-kompl subjects consolidate --json` retires the subjects under the floor; their saves go back to the queue.
9. **Re-tag the returned saves** with `queue` and `tag`, as in step 7, until `remaining` is 0.
10. **Split review.** If `consolidate` opened one (`split_review` is not null), answer it (rule e).
11. **Wishes.** `pre-kompl subjects wishes --json`. Group the no-fit wishes by meaning; send only groups with at least `size.floor` saves about one thing through `pre-kompl subjects add-wished <file> --json`. After any new subject, `pre-kompl subjects queue --retag --json` and `pre-kompl subjects tag <file> --retag --json`.
12. **Digest.** `pre-kompl subjects digest --write --json`, at the end of every run once the list is set. Add `--tokens <n>` only when your agent's host shows the tokens this run used; never estimate them. Give the user the digest's `text` lines as they are, and add no question, no request and nothing for the user to do.

### Rules with numbers

The examples use an invented catalog of 150 saves about birds, pottery, bread and cooking. Use your own catalog's numbers from `counts`.

- **(a) Off-topic saves stay "no subject fits".** Answer `"subject": null` with a real wish. A wish becomes a subject only through `add-wished`, with at least the floor of saves (5 at 150). Do: a saved car-insurance quote gets `"subject": null, "wish": "Car insurance"`. Don't: tag it to the nearest subject.
- **(b) Never create or widen a subject to hold leftovers.** A new subject needs the floor of saves about one thing (5 at 150), and a notes edit never adds a second topic. Do: 6 sourdough saves become "Bread baking". Don't: "Household and life admin" for 4 unrelated saves, or widen "Birdwatching" to "birds and other outdoor things".
- **(c) No catch-all names.** Code refuses them (`generic_name`). Do: "Household budgeting". Don't: "Misc", "Other links", "Household stuff", "Personal admin". Only a name the user asked for in words, sent with `"asked_by": "user"`, passes.
- **(d) Sizes come from `subjects counts`, and no flag sets them.** At 150 saves: floor 5, keep floor 3, band 6 to 12 subjects, split review above 30 saves. At 400 saves: 12, 6, 7 to 13, 72. Do: propose 9 subjects for 150 saves. Don't: aim at 20 to 60 subjects, or at your own sense of size.
- **(e) Consolidate after the first tagging, and answer a split review.** Once `remaining` is 0, run `consolidate`: subjects under the floor (5) are retired and their saves return to the queue. A subject above 6 floors (30) gets one split review. Split it by meaning with `subjects change` (variants optional), or keep it with `pre-kompl subjects consolidate --keep "<reason>" --json`, a reason of at least 20 characters. It reopens only at 1.5 times that size. Do: split "Home cooking" (35) into "Baking" and "Weeknight dinners", or keep it "because weeknight cooking and baking are one interest here". Don't: keep it "too short" (refused), split by source or by letter, or merge the retired small subjects into a big one.
- **(f) A refused quote is resent once, from the save's own words.** A quote not found (`quote_not_found`), or only stopwords and address parts such as "github com" (`quote_too_weak`), refuses the batch with the save's fields. Resend that save once with at least 3 letters or digits copied from its title, description, address or video tags. A second failure is stored unsure (`quote_failed`). A placeholder wish ("Unknown", the save's own site) is refused once (`placeholder_wish`), then stored with no wish. A short wish of fewer than 3 letters ("AI", "UX") is kept on its save as a tag word and is never offered as a subject. Do: resend "matte glaze from three raw materials". Don't: send the same words again, quote folder words, or switch to no-fit only to get past the check.
- **(g) The trial is optional.** Skip it on a first run; run it only when the user asks (30 saves, two runs; one fix round when agreement is under 80% or no subject fits over 40%). Do: the user says "test the list before tagging", so you follow "The optional trial" in `subject-run.md`. Don't: draw a trial unasked.

### How to tag a save

- Pick the one subject whose "for" note fits the save and whose "not for" note does not.
- Quote words copied exactly from the save's title, description, address or video tags: at least 3 letters or digits. Never quote folder words.
- If no subject fits, answer `"subject": null` with a `"wish"`: the subject you would want (rule a).
- Answer every save, dead or nearly empty ones too. Code may turn a tag into "unsure": accept it. A refused quote is resent once (rule f); never resend a stored tag to change it.

### After an import

When the list is set, `pre-kompl ingest` ends with a `Subjects (list set)` block: topic words joined by spelling, words waiting for review, and saves waiting to be tagged. A new topic word spelled like a word a set subject holds joins that subject at once; undo that join with `pre-kompl subjects undo --asked-by user --json` only when the user asks. `pre-kompl subjects new-words --json` lists new topic groups (at least 3 saves) that no subject holds: they wait for the next new list and stay searchable as topics meanwhile. Tag the new saves with `queue` and `tag`.

### After a sync: upkeep

After each sync, once the list is set, run `pre-kompl subjects upkeep --json` first. Its JSON gives the checklist counts; then work through these steps in order, skipping any whose count is 0:

1. Tag the queue (`not_yet_tagged`): `pre-kompl subjects queue --json`, then `pre-kompl subjects tag <file> --json`.
2. Group the wishes by meaning (`wishes`): `pre-kompl subjects wishes --json`, then `pre-kompl subjects add-wished <file> --json`.
3. Re-tag the offered saves (`retag_offer`): `pre-kompl subjects queue --retag --json`, then `pre-kompl subjects tag <file> --retag --json`.
4. When a new list is requested (`reproposal_flag`): the new list below.
5. Answer the split review (`split_review`), as below.
6. End the run with `pre-kompl subjects digest --write --json`.

Upkeep counts once per sync: a second call with no import in between retires nothing and counts no new run.

A set subject is retired when it is below the keep floor at two syncs in a row. The keep floor is half the floor, at least 3 saves: 3 saves for a catalog of 150. A subject whose retirement was undone, one the user changed, or a new subject whose offered saves were not re-tagged yet is kept.

A subject above 6 floors (30 saves for a catalog of 150), or one that has grown to 1.5 times the size it had at its last review, gets one split review. Answer it by meaning: split it into narrower subjects with `pre-kompl subjects change <file> --json`, or keep it as one with `pre-kompl subjects consolidate --keep "<reason>" --json`. The digest waits until it is answered.

A new list is requested when the number of subjects is outside the size rules' band at two judged syncs in a row, or when the catalog has doubled since the list was set. Start it with `pre-kompl subjects sample --redraw --json`, write the new sample's summaries, then `propose` and `set`. After any new subject (from wishes, a split or a new list), re-tag its offered saves with `pre-kompl subjects queue --retag --json` and `pre-kompl subjects tag <file> --retag --json` before the digest. An unsure save is offered for a retry at most 2 times; after that it stays unsure.

### When the user asks for a change

- **Before the list is set:** put the change into a new `pre-kompl subjects propose <file> --json`; a proposal replaces the proposed list.
- **After the list is set:** send it with `pre-kompl subjects change <file> --json`: rename, notes, merge (`into` must be a set subject), split (variants optional; the split subject's saves return to the queue) or retire. Use `"asked_by": "user"` only for a change the user asked for in words, and `"agent"` for your own (a split review, for example). A file applies all or nothing.
- **A refusal `protected_user_change`:** the user's change stands. Tell the user; never work around it.
- **Undo:** `pre-kompl subjects log --json` shows what `undo` reverses next (newest first). Then `pre-kompl subjects undo --asked-by user --json` (or `agent` for your own). It refuses (`state_changed`) rather than guess, and never undoes setting the list (`cannot_undo`).
- **Undo a tag batch:** only when the user asks. Find the batch with `pre-kompl subjects review --json`, then run `pre-kompl subjects undo-batch <batch-id> --json`. Those saves are then not yet tagged; tag them again only when the user asks, and say in your report that they are waiting.

### What the agent never does

- Draw a trial unasked, or write a trial's run 2 itself (see `subject-run.md`).
- Propose a catch-all name or a subject for leftovers (rules b, c).
- Send `"asked_by": "user"` for a change the user did not ask for in words, or reverse a change the user asked for.
- Change the catalog except through the commands named here: no ingest, reclassify, rebuild or `sample --redraw` during a run, except the one redraw that starts a requested new list (`sql` and `search` only read, and the run needs neither).
- Use folder words as quotes or variants.
- Undo a batch unless the user asks.
- Ask the user to approve the list or the tags.
- Stop before `remaining` is 0 without saying where it stopped and what is left.

`pre-kompl subjects <command> --help` shows a command's flags. The settings flags (`--min-saves`, `--size`, `--min-own-text`, `--min-agreement`, `--max-no-fit`) are passed only when the user asks for them.
