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
                           [--limit <n>] [--json]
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
    "topic": [{"name": "ornithology", "count": 3}, ...]
  }
}
```

`relaxed_mode` is `"none"`, `"drop_token"`, or `"or"`. `topics[]` is populated for GitHub repos (from indexed topic tags); empty for other sources. `folder_paths` is empty for bookmarks outside any folder. `hidden_partial_count` is how many partial rows also matched but were hidden by the default `--status ok` (always 0 when `--status` is set). It is common when the user ingested without API keys, since GitHub/YouTube saves then land as `partial / missing_api_key` with only the saved title and URL.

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
- `kind` — the format; run `pre-kompl kinds --json` for the 21 values and their scope notes (old names such as `github-repo` still work as filters for one release)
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
pre-kompl search "glaze" --creator riverside --json
pre-kompl search "" --topic ornithology --source github --json
```

## Patterns

**Subject search**: just call `pre-kompl search "<topic>" --json`, summarize the count + top hits + dominant facets, offer narrowings.

**Known-item search**: same, but treat the top result as the answer when BM25 rank is high and the query was specific.

**Creator browse** ("what else by X") — prefer search filters when possible:
```bash
pre-kompl search "" --creator Karpathy --json
```

For joins search can't express:
```bash
pre-kompl sql \
  "SELECT i.title, i.url_canonical, i.source FROM instances i
   JOIN authorities a ON i.creator_authority_id = a.id
   WHERE a.preferred LIKE '%Karpathy%' AND i.ingest_status='ok'"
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

**Dead-link cleanup**: `pre-kompl search "" --partial dead_link --status all --limit 100 --json` or via `pre-kompl partials`.

## The subject run

Your agent can build this catalog's subject list and tag every save with it. You (the agent) write the list and the tags; pre-KOMPL's code checks the list rules, checks that every quote really is in the save's own text, and marks saves with too little evidence as unsure. The user takes no step and approves nothing, and can ask in plain words at any time to rename, merge, split or undo. Always add `--json`, and run each command on its own, exactly as shown: no pipe, redirect, `cd` or other command around it, and read its whole JSON answer. Send your answers as JSON files written in your working folder, the current folder you run `pre-kompl` from (never a temporary folder), with your file-writing tool if your agent has one. The run needs no other shell command and no other file. `subject-run.md`, beside this file, holds every file shape, output field and refusal rule id: read it before you start.

### Where am I

If a run was started before, find the stage first and go on from that step; never start over. `pre-kompl status` ends with a `Subject tags` section whose heading says `no list yet`, `list proposed` or `list set`. Then:

- **No list yet:** `pre-kompl subjects sample --json` (it prints the stored sample; `summaries_in` says how many summaries are in). Go on at step 2 or 3.
- **List proposed:** `pre-kompl subjects trial --json` gives the trial's `state` and each run's `tags_in`. Go on at step 5, 6 or 7 (`fix_round_used` means: run `pre-kompl subjects set --json`).
- **List set:** `pre-kompl subjects queue --json` (step 8); if `remaining` is 0, write the digest (step 9).

### The steps

1. **Gather.** `pre-kompl subjects gather --json`: GitHub topic groups and recurring clues.
2. **Build sample.** `pre-kompl subjects sample --json`: 50 saves to read.
3. **Summaries.** Before you think about any list, write one line in your own words for every sample save, and send them with `pre-kompl subjects summaries <file> --json`.
4. **Proposal, then merge.** From the summaries and the gather, write a first list; then read it again and merge subjects that overlap, sharpen every "for" and "not for" note, and drop subjects that hold almost nothing. Send it with `pre-kompl subjects propose <file> --json` and check it with `pre-kompl subjects list --json`.
   - Variants are GitHub topic words from the gather only, never folder words. Leave them out when there are none.
   - Let the saves decide how many subjects there are. About 20 to 60 suits a catalog of a few hundred saves; a small catalog needs fewer. The size warning is information only.
5. **Trial run 1.** `pre-kompl subjects trial --run 1 --json` draws the trial. Tag every trial save (see "How to tag a save") and send the file with `"run": 1` through `pre-kompl subjects trial-tags <file> --json`.
6. **Trial run 2, in a fresh context.** Start a fresh context: a subagent if your agent can start one, or a new session of your agent started from the shell. Give it only the "Trial run brief" from `subject-run.md`, word for word, and the working folder. Never pass your run 1 answers, your notes about saves or your view of the list. The fresh context tags run 2 and sends it itself, with `"fresh_context": true`. If you cannot start a fresh context, run `pre-kompl subjects single-run --json` and tell the user "single run".
7. **At most one fix round.** The run that completes the trial returns `trial.crossed`. If it is empty, the list is already set. If not, either make one change to the list (sharpen notes, merge or split subjects) and send it with `pre-kompl subjects propose <file> --json`, then `pre-kompl subjects set --json`; or keep the list as it is with `pre-kompl subjects set --json`. There is no second round.
8. **Tag everything in batches.** `pre-kompl subjects queue --json` shows the saves still to tag with the set list. Tag every save shown and send them with `pre-kompl subjects tag <file> --json`. Repeat until `remaining` is 0.
9. **Digest.** At the end of every run once the list is set, run `pre-kompl subjects digest --write --json`. Add `--tokens <n>` only when your agent's host shows the tokens this run used; never estimate them. Give the user the digest's `text` lines as they are, and add no question, no request and nothing for the user to do. If a line says the agent will propose a new list at the next sync, that happens at the next sync, not now.

### How to tag a save

The same rules hold for trial run 1, the brief and the batches:

- Pick the one subject whose "for" note fits the save and whose "not for" note does not.
- Quote words copied exactly from the save's title, description, address or video tags: at least 3 letters or digits. Never quote folder words.
- If no subject fits, answer `"subject": null` with a `"wish"`: the subject you would want.
- Answer every save, dead or nearly empty ones too. Code may turn a tag into "no subject fits" or "unsure": accept it, and never resend to get around a check.

### When the user asks for a change

What a rename, merge, split, retire or note change can do depends on the stage:

- **Before the trial starts** (a proposed list, no trial drawn): put the change into a new `pre-kompl subjects propose <file> --json`; a proposal replaces the proposed list.
- **During the trial runs:** tell the user it can't be made now. If the trial opens the fix round, the change goes into that one proposal; if the list is set at once, the next case applies.
- **In the open fix round** (`state` `fix_round_allowed`): put the change into the fix round's proposal.
- **After the list is set:** this version has no command for it. Say so plainly, and never carry it out any other way: no catalog edit, no new run, no new sample.
- **Undo a tag batch:** find the batch with `pre-kompl subjects review --json`, then run `pre-kompl subjects undo-batch <batch-id> --json`. Those saves are then not yet tagged; tag them again only when the user asks, and say in your report that they are waiting.

In every later pass (the merge pass, the fix round, the batches), never reverse a change the user asked for in this session.

### What the agent never does

- Write run 2's tags itself, or send `"fresh_context": true` for tags it wrote, or claim a fresh context it did not have.
- Use more than one fix round.
- Reverse a change the user asked for.
- Change the catalog except through the commands named here: no ingest, reclassify, rebuild or `sample --redraw` during a run (`sql` and `search` only read, and the run needs neither).
- Use folder words as quotes or variants.
- Undo a batch unless the user asks.
- Ask the user to approve the list or the tags.
- Stop before `remaining` is 0 without saying where it stopped and what is left.

`pre-kompl subjects <command> --help` shows a command's flags. The settings flags (`--min-saves`, `--size`, `--min-own-text`, `--min-agreement`, `--max-no-fit`, `--max-share`, `--max-near-empty`) are passed only when the user asks for them.
