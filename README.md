# pre-KOMPL

A local catalog of the links you have saved over the years: browser bookmarks, X (Twitter) bookmarks and links scattered through your notes. Each tool keeps its own pile with its own weak search; pre-KOMPL puts them in one searchable file on your computer. You import your exports once, then ask your AI agent what you saved on a topic, or have it sort your saves into subjects.

**Status:** version 0.1.0. It runs from a clone of this repository. It is not on npm yet, and the Claude Code plugin has no marketplace entry yet. Developed and tested on Windows; macOS and Linux are not tested yet.

## What it does

- **Imports** browser bookmark files, X/Twitter bookmark exports in JSON, and any text file that contains web addresses. One folder, one command.
- **Searches** everything you saved by words in the title, description, folder names, author, address and GitHub topics, with filters to narrow the results.
- **Names the format** of every save (its *kind*): video, repository, paper, blog post, docs and 16 more.
- **Builds a subject list with your agent.** Your AI agent reads your saves, proposes subjects and tags every save. pre-KOMPL's own code checks the agent's work: each tag must quote words that really appear in the save's title, description, address or video tags, and every change is logged and can be undone. The check catches invented evidence, not a wrong judgement; see [What the checks cannot tell](#what-the-checks-cannot-tell).
- **Comes with an agent skill** (`pre-kompl-search`), packaged as a Claude Code plugin and a pi package, so your agent knows how to use all of this.

Your catalog is one SQLite file on your own computer. pre-KOMPL never calls an AI model itself, and nothing you import is silently dropped.

## Quick start

```bash
git clone https://github.com/tuirk/pre-KOMPL.git
cd pre-KOMPL
npm install
npm link                       # puts the `pre-kompl` command on your PATH
pre-kompl ingest ~/my-exports  # a folder holding your bookmark exports
pre-kompl search "glaze"
pre-kompl install-skill        # teaches your agent the commands
```

Then ask your agent things like "what have I saved about bird migration?" or "build a subject list for my saves".

Without API keys, GitHub and YouTube saves are stored with less detail and hidden from plain search; add `--status all` to see them (see [What the API keys do](#what-the-api-keys-do)). A subject list is built by your agent and uses a lot of tokens; use a strong model (see [What the checks cannot tell](#what-the-checks-cannot-tell)).

## Install

You need [Node.js](https://nodejs.org) 22 or newer and git. There is no build step: the command runs the TypeScript source directly through `tsx`. `better-sqlite3` ships prebuilt binaries for current Node versions, so common platforms need no compiler (checked on Windows only).

1. Clone the repository and install its packages: `git clone`, `cd pre-KOMPL`, `npm install`, as in Quick start.
2. Put the `pre-kompl` command on your PATH with `npm link` (or `npm install -g .`). Check it with `pre-kompl --version` (prints `0.1.0`) and `pre-kompl --help` (lists every command). Without `npm link`, run commands from inside the repository folder as `npx tsx --no-warnings src/cli.ts <command>` or `npm run cli -- <command>`.
3. Optional: add API keys. pre-KOMPL works without any key; keys only make imported saves richer. Copy `.env.example` to `.env` in the repository folder and fill in what you have, or set the same variables in your shell.

| Variable | Default | What it does |
| --- | --- | --- |
| `PRE_KOMPL_HOME` | `~/.pre-kompl` | Folder for the catalog (and a `logs` folder) |
| `PRE_KOMPL_DB` | `$PRE_KOMPL_HOME/catalog.db` | The catalog file itself |
| `YOUTUBE_API_KEY` | none | YouTube Data API v3 key: titles, descriptions, channels and tags for YouTube saves |
| `GITHUB_TOKEN` | none | GitHub token (`gh auth token` gives one): description, topics, languages and owner for GitHub saves |
| `FIRECRAWL_API_KEY` | none | Firecrawl key: a second try at web pages that blocked the first read |
| `FIRECRAWL_BUDGET` | `500` | The most Firecrawl credits one import may spend |

## Use it with your agent

The skill `pre-kompl-search` is what makes pre-KOMPL useful day to day. One question to your agent becomes a small search session:

- it turns your question into a few keyword searches, because the catalog matches words, not sentences;
- it reads the counts by source, kind, creator and folder, and narrows or widens from there;
- it merges the hits, removes repeats, and answers with the links grouped and a line on why each one fits;
- it says plainly when the catalog only holds a one-line description, not the page itself.

It also teaches the agent the whole subject run, and the corrections you can ask for. Install it once, and again after updating pre-KOMPL:

```bash
pre-kompl install-skill
```

This copies `skills/pre-kompl-search/` to `~/.claude/skills/pre-kompl-search` and `~/.agents/skills/pre-kompl-search`, replacing only its own folder. Other ways to load the same skill (use **one** of these, not several, or the skill shows twice: `pre-kompl-search` and `pre-kompl:pre-kompl-search`):

- **Claude Code plugin.** The `skills/` folder is a Claude Code plugin named `pre-kompl`: `claude --plugin-dir /path/to/pre-KOMPL/skills`. A plugin marketplace entry is not set up yet.
- **pi package.** `pi install /path/to/pre-KOMPL`. pi also reads the `~/.agents/skills` copy that `install-skill` makes, and the two clash by name.
- **Other agents.** Give the agent `skills/pre-kompl-search/SKILL.md` and `skills/pre-kompl-search/subject-run.md` as instructions.

The skill carries only instructions; the `pre-kompl` command comes from the install steps above.

Things to ask: "what do I have on bird migration?", "find that video about matte glazes", "which of my saves are dead links?", "build a subject list", "rename the subject Birdwatching to Birding", "undo the last tag batch".

## Import your saves

Get your export files first (check the menu names in your own browser version):

- Chrome, Edge, Brave: Bookmarks manager, the ⋮ menu, Export bookmarks.
- Firefox: Bookmarks, Manage bookmarks, Import and Backup, Export Bookmarks to HTML.
- Safari: File, Export, Bookmarks.
- X/Twitter: X has no bookmark export of its own; use a browser extension or tool that saves them as JSON (see below).
- Notes: any folder of Markdown or text files with links.

Put the files in one folder (subfolders are fine) and run `pre-kompl ingest ~/my-exports`. pre-KOMPL looks inside each file to decide what it is, whatever its name:

- **Browser bookmark files**: the HTML file that Chrome, Brave, Edge, Firefox and Safari export. Your folders are kept and become searchable; the browser's own top folders ("Bookmarks bar", "Other bookmarks", "Bookmarks Menu" and the like) are dropped. Folders are optional: nothing depends on them.
- **X/Twitter bookmark exports** in JSON. The reader knows seven common export shapes, from tools such as Twitter Bookmark Exporter, the Siftly bookmarklet, TweetHoarder and x-bookmarks.
- **Notes files**: any other text file (Markdown, plain text, HTML) is searched for `http` and `https` addresses.

Hidden files and folders and `node_modules` are passed over. Empty files, binary files and text files with no web address are skipped and shown with a ✗ in the scan. A real run on a small test folder with no API keys (trimmed):

```text
Upgraded the catalog structure to v1 (subject structure).
  ✓ bookmarks.html → browser_bookmarks (8 entries)
  ✓ reading-list.md → notes (3 entries)
  ✓ x-bookmarks.json → twitter_json (2 entries)
...
Summary
─────────────────────────────────────────────
  Items created:    10
  Instances:        10
  Authorities:      2

  Status:
    ok:             2
    partial:        8
    error:          2
```

On the very first import pre-KOMPL also prints `Upgraded the catalog structure to v1`; that is normal for a new catalog. *Items* are your save events, *instances* are the distinct links they point to (a link saved three times is one instance), and *authorities* are the creators found (channels, GitHub owners, X accounts, page authors).

Every entry ends up in one of three states:

- **ok**: stored with full details.
- **partial**: stored with less than full details, always with a reason; `pre-kompl partials` groups them. `missing_api_key` (a YouTube or GitHub save imported without the key: it keeps your bookmark's title and its address), `paywalled` (nytimes.com, ft.com, wsj.com, bloomberg.com, wired.com, newyorker.com, economist.com and stratechery.com are never fetched), `blocked`, `failed`, `no_og_tags`, `not_html`, `brand_default_title` (the page could not be read well), `dead_link` (the page is gone: its title says not found, or, with Firecrawl, the site answered with an HTTP error; without Firecrawl such a page is `blocked`) and `empty_text` (a tweet seen only as a bookmark or a notes link, with no X export holding its text).
- **error**: something that could not become a save at all, such as a GitHub gist or a `mailto:` link. `pre-kompl errors` lists each one with its file and the raw input.

So nothing is dropped without a trace. You can run `ingest` again on a newer export: a link you already have is not stored or fetched again; only new links are read (notes files are the exception for save events, see [Limits](#limits-and-known-issues)).

## Search

```text
$ pre-kompl search "glaze"

1 results for "glaze"

TWITTER (1)
  Thread: why my celadon glaze crawls, and how thinning the coat fixed it
    folder: —
    https://x.com/potter/status/1111111111111111111

  → 3 partial matches hidden — use --status all to include them.

Refine with:
  --creator:
    potter (1)
```

- It looks in the title, description, folder names, creator, the address, GitHub topics and the names of your subjects.
- Each word matches as a prefix (`bird` finds `birds` and `birding`), with English stemming. Small words such as "the" and "for" are dropped; punctuation splits words (`iana.org` becomes `iana org`), and single letters or digits are dropped.
- Results are ranked by relevance and grouped by source; a link saved several times shows once. If nothing matches, it drops words from the end of your query, then tries any one of your words.
- By default only `ok` saves are shown, and "partial matches hidden" tells you when `--status all` would show more. Without API keys, every GitHub save and every YouTube video and playlist is partial, so `--status all` matters.

<details>
<summary>Filters</summary>

| Flag | Narrows to |
| --- | --- |
| `--source <list>` | `github`, `youtube`, `web`, `twitter` |
| `--kind <list>` | kinds, such as `video,paper` (see [Kinds](#kinds)) |
| `--folder <prefix>` | bookmark folders starting with this path, such as `"Pottery"` or `"Hobbies\|Birds"` |
| `--creator <list>` | creators whose name starts with this |
| `--topic <list>` | GitHub topics starting with this |
| `--status <list>` | `ok` (default), `partial`, or `all` for every status |
| `--partial <list>` | partial reasons, such as `dead_link` |
| `--subject <name\|id>` | one subject from your set list (see [Subjects](#subjects)) |
| `--limit <n>` | how many results (default 20, at most 100) |
| `--json` | the full result as JSON, for scripts and agents |

Lists are comma-separated. Filters combine with words: `pre-kompl search glaze --folder Pottery --status all`.

</details>

An empty query with a filter browses instead, newest save first: `pre-kompl search "" --kind social-post`, or `pre-kompl search "" --partial dead_link --status all --limit 100`. A search with no words and no filter is refused, so the whole catalog is never dumped by accident.

For anything search can't express (date ranges, counts, exact address lookups), `pre-kompl sql` runs a read-only query: `pre-kompl sql "SELECT kind, COUNT(*) AS n FROM instances GROUP BY kind ORDER BY n DESC"`. Only `SELECT` and `WITH` are accepted. Output is pipe-separated, or JSON with `--json`; `--limit <n>` adds a limit when the query has none.

## Kinds

Every save gets one *kind*: what format it is, not what it is about. `pre-kompl kinds` prints all 21 with what each is for and not for; `pre-kompl kinds --json` gives the same list to an agent.

<details>
<summary>The 21 kinds</summary>

| Kind | For |
| --- | --- |
| `video` | One video, on any site |
| `video-playlist` | An ordered list of videos or episodes |
| `audio` | A podcast episode or show page, or an audio recording |
| `image` | A picture, photo, diagram or infographic |
| `profile` | A person's or organisation's page on a platform: a YouTube channel, a GitHub account, an X profile |
| `repository` | A code repository on GitHub, GitLab or a similar code host |
| `social-post` | A short post on X, Bluesky, Mastodon, Threads or LinkedIn |
| `forum-post` | A forum thread, a Q&A question or a community board |
| `article` | A news, magazine or reference article, including an encyclopedia entry |
| `blog-post` | A post on a blog or newsletter |
| `paper` | A research paper, preprint or thesis |
| `docs` | Documentation, guides, tutorials and manuals |
| `course` | A course or programme with lessons |
| `book` | A book or e-book: its publisher, library or catalogue page, or the file |
| `document` | A file such as a PDF, slide deck or office file, when no other format is known |
| `model` | A page for one AI model |
| `dataset` | A page for one dataset |
| `tool` | A page of a software product you use: sign-in, pricing, app, download pages |
| `website` | A whole site, saved by its front page |
| `webpage` | An ordinary web page whose format no rule has identified yet |
| `other` | Judged, and nothing above fits |

</details>

YouTube, GitHub and X saves get their kind from their own importer. Web saves go through fixed rules, and the first sure answer wins: the file type in the address, then well-known sites, then the page's own label read at import, then the shape of the address (`/docs/`, `/blog/...`, a front page). When no rule is sure, the save is `webpage` rather than a guess. The full order is in [docs/decisions/kind-rule-order.md](docs/decisions/kind-rule-order.md). `pre-kompl status` counts `website`, `webpage` and `other` as "Format still unknown". `pre-kompl reclassify` re-applies the kind rules (and the dead-link and brand-title rules) to stored saves without going online; run it after updating pre-KOMPL. Older kind names (`github-repo`, `tweet`, `creator-page`, `github-creator-page`) still work in `--kind` for one release.

## Subjects

Folders say where you put a link; subjects say what it is about. pre-KOMPL keeps one subject list for your catalog, built by your agent and checked by code:

- **Your agent does the thinking.** It reads every save's title and a closer sample, proposes the list, and tags each save with one subject (or says none fits), quoting the words that show it.
- **pre-KOMPL's code checks the work.** It checks the list's rules (no catch-all names such as "Misc", sizes that fit your catalog), checks that every quote really is in the save's own text, retires subjects too small to keep, and logs every change so it can be undone.
- **You don't approve anything.** Ask in plain words for a rename, merge, split, retire or undo; the skill teaches the agent the commands. A change you asked for is never reversed by the agent.

You start it by asking your agent, for example "build a subject list for my saves". The agent reads the size rules, reads every title, writes summaries of a sample of 50 saves, proposes the list, sets it, tags the catalog in batches of up to 50, retires subjects under the size floor and re-tags their saves, answers a split review for an outsized subject, turns repeated wishes into new subjects, and ends with a short digest. Testing the list on 30 saves before tagging (the trial) is optional and runs only when you ask. Sizes scale with your catalog: at 150 saves each subject needs at least 5 saves, the list aims at 6 to 12 subjects, and a subject above 30 saves is reviewed for a split.

The steps, the corrections, what happens after an import, and upkeep are explained in [docs/subjects.md](docs/subjects.md). The contract for each command (file shapes, JSON fields, refusals) is in [skills/pre-kompl-search/subject-run.md](skills/pre-kompl-search/subject-run.md).

### What code checks on every tag

- **The quote.** A tag counts only if its quote (at least 3 letters or digits, not only small words or address parts such as "github com") is found, as whole words, in the save's title, description, address or video tags. A refused quote is resent once from the save's own words; if the second quote also fails, the tag is stored as *unsure*.
- **Unsure.** Code also marks a tag unsure when the save's own text holds fewer than 15 letters and digits, or, after a trial, when the two trial runs answered it differently. The count includes the save's address, so very few saves are thin. A dead page is answered like any save, and a paywalled page is never fetched, so it can be tagged from words in its address alone. An unsure tag keeps the agent's answer but never counts toward the subject. Treat *unsure* as "code had a reason to doubt", not as a list of every doubtful tag.
- **No subject fits.** The agent may say no subject fits a save and name the subject it would want. Off-topic saves stay that way: a wish becomes a subject only when enough saves (the size floor) wish for the same thing.

Each save gets at most one subject from the agent. GitHub topic words are the only words that can be attached to a subject directly (its *variants*); a GitHub save whose topic words belong to a subject has that subject already. Topics come from the GitHub API, so without `GITHUB_TOKEN` there are none, and the agent tags every save itself.

### What the checks cannot tell

How good a subject list is depends on the model your agent uses: use the strongest model you have. The code's checks catch a quote that is not in the save, not a subject that is the wrong choice.

### What you see

`pre-kompl status` ends with the subject counts. From the test catalog, after one batch where one quote failed twice:

```text
Subject tags (list set, 2 subjects):
  With a subject:   8 (0 through topic words, 8 tagged)
  Unsure:           1
  No subject fits:  1
  Not yet tagged:   0
  Topic words waiting for review: 0 (in 0 groups)
```

Search by subject with `--subject`. Unsure tags are listed apart, after the sure results (trimmed):

```text
$ pre-kompl search "" --subject "birdwatching" --status all

4 results for "" with subject "Birdwatching"

GITHUB (1)
  shorebird-id: identify shorebirds from photos
    folder: Birds
    subjects: Birdwatching (agent)
    https://github.com/example-org/shorebird-id
    ⚠ partial:missing_api_key
...
Unsure tags for "Birdwatching" (1), kept apart:

  (no title)
    folder: —
    unsure: Birdwatching (agent)
    https://www.economist.com/science-and-technology/2024/04/10/how-birds-navigate
    ⚠ partial:paywalled
```

Each result says how it got its subject: `agent` (tagged) or `topic` (through a GitHub topic word). Subject names are also part of plain keyword search, so `pre-kompl search "birdwatching" --status all` finds the same 4 tagged saves. Every run ends with a digest of plain facts the agent passes on to you; `pre-kompl subjects counts` shows the whole-catalog figures at any time.

## All commands

| Command | What it does |
| --- | --- |
| `pre-kompl ingest <folder>` | Import every export file in a folder and its subfolders |
| `pre-kompl status` | Where the catalog is, counts by source, kind and status, and the subject counts |
| `pre-kompl search <query>` | Search, with the filters above |
| `pre-kompl partials [-n <count>]` | Partial saves grouped by reason, with examples (20 by default) |
| `pre-kompl errors [-n <count>]` | Inputs that could not be stored (20 by default) |
| `pre-kompl kinds [--json]` | The 21 kinds with what each is for and not for |
| `pre-kompl reclassify` | Re-apply the kind and status rules to stored saves, offline |
| `pre-kompl sql <query> [--json] [--limit <n>]` | A read-only SQL query |
| `pre-kompl rebuild-fts` | Rebuild the search index (rarely needed: the index upgrades itself) |
| `pre-kompl install-skill` | Install or update the agent skill |
| `pre-kompl subjects <command>` | The subject list, 24 commands: build it (`counts`, `titles`, `gather`, `sample`, `summaries`, `propose`, `list`, `set`), tag (`queue`, `tag`, `review`, `undo-batch`), after tagging (`consolidate`, `wishes`, `add-wished`, `digest`), correct it (`change`, `log`, `undo`), after a sync (`upkeep`, `new-words`), and the optional trial (`trial`, `trial-tags`, `single-run`) |

`pre-kompl <command> --help` shows a command's flags, for example `pre-kompl subjects tag --help`. Every `subjects` command also takes `--json`. Their settings (`--min-saves`, `--size`, `--min-own-text`, `--min-agreement`, `--max-no-fit`) keep their defaults unless you ask your agent to change them; the size rules have no setting.

## Your data and privacy

- **Where it lives.** The catalog is one SQLite file, `~/.pre-kompl/catalog.db` by default (`PRE_KOMPL_HOME` and `PRE_KOMPL_DB` move it). `pre-kompl status` prints its path. Back it up like any file.
- **Backups before upgrades.** When a new version changes the catalog's structure, pre-KOMPL first copies the file next to itself (`catalog.db.bak-before-upgrade-v<N>-<date>-<time>`). If the copy fails, nothing is changed. `pre-kompl sql` opens the catalog read-only and never upgrades it.
- **What goes online, and when.** Only `ingest` uses the network: each new web page is fetched once to read its title, description and page labels (at most 64 KB, 2-second timeout), except the paywalled sites above; with `YOUTUBE_API_KEY`, YouTube ids and channel handles go to the YouTube Data API; with `GITHUB_TOKEN`, repository and account names go to the GitHub API; with `FIRECRAWL_API_KEY`, the addresses of pages that blocked the first read go to Firecrawl. Every other command works offline. There is no telemetry.
- **No AI model inside.** pre-KOMPL never calls a language model. When your agent builds subjects or answers questions, it reads your saves' titles, descriptions and addresses, so that text goes wherever your agent sends its prompts: building a subject list sends every save's title, site and folder once, then the saves in batches of up to 50.
- **Keys stay out of git.** The repository ignores `.env` and `*.db` files, so keys and a catalog kept in the clone are not committed by accident.

### What the API keys do

| Without the key | With the key |
| --- | --- |
| YouTube saves are `partial / missing_api_key`: bookmark title and address only | Title, description, channel (as creator) and video tags. Each import prints the quota used out of 10,000 daily units |
| GitHub saves are `partial / missing_api_key`: bookmark title and address only | Description, topics, top languages and owner. Topics also feed the subject list |
| Web pages that block the first read stay `partial` (`blocked`, `failed`, ...) | Firecrawl renders the page and tries again, up to `FIRECRAWL_BUDGET` credits per import |

## Limits and known issues

- **Keys added later don't refresh old saves.** Saves already stored are not fetched again, so a key you add later only helps new saves. A full refresh means starting a new catalog (move `catalog.db` aside and import again), which also starts the subject list over.
- **Descriptions are short.** pre-KOMPL stores the title and a short description, not the page text. It is good for finding and sorting, not for comparing what pages say.
- **Re-importing a notes file repeats its saves.** Notes files have no save dates, so each import records each link's save again (the link itself is still stored once and shows once in search). Every import also records its errors again, so `pre-kompl errors` lists them twice after a second import of the same files.
- **Tweets need an X export for their text.** A tweet that appears only in your browser bookmarks or notes is stored as `partial / empty_text` until an X export with that tweet is imported.
- **GitHub gists are not supported.** They are listed by `pre-kompl errors`.
- **One subject per save from the agent,** and only GitHub topic words can be attached to a subject directly.
- **Results depend on the model.** See [What the checks cannot tell](#what-the-checks-cannot-tell); small models do badly.
- **Upgrading across an address-rule change** stops with "Canonicalization rules version mismatch". The message says what to do: start a new catalog and import again.
- **Not released yet.** Version 0.1.0 is not on npm, and the Claude Code plugin has no marketplace entry.

## Design notes for librarians

Libraries have long worked on the problems a pile of bookmarks has. pre-KOMPL borrows the patterns that still work at the scale of one person's saves:

| Problem | Library answer | In pre-KOMPL |
| --- | --- | --- |
| The same resource saved twice | Work / Instance / Item (FRBR, [BIBFRAME](https://www.loc.gov/bibframe/)) | Each save is an Item; the resource it points at is an Instance, so saves of the same video, repository or tweet collapse onto one Instance |
| Several axes at once | Faceted, post-coordinate classification (Ranganathan) | Kind, source, creator, folder, date, status and subject are stored apart and combined at search time |
| One creator, many names | Authority control (Cutter) | One authority record per creator and platform, holding the display name and the handle as a variant; both are indexed |
| Links rot and move | Access points (MARC 856) | Each save keeps the address exactly as saved, for opening, and a canonical address, for matching. Dead links are flagged, never dropped |
| "Find that one thing" versus "what do I have on X" | Known-item versus subject search | BM25 full-text search for known items; facet counts and query relaxation for subject searches |

The subject list is a small controlled vocabulary built from the collection itself: it is drafted from the titles of every save and a closer sample, each subject has scope notes ("for" and "not for"), and subject sizes scale with the collection (literary warrant: a subject needs enough saves to exist). Indexing consistency is tested by tagging the same saves twice in separate contexts, only when you ask for the trial. It is deliberately flat: one subject per save from the agent, no broader, narrower or related terms, and GitHub topic words as the only entry terms. Grouping several Instances under one Work is not built.

**Further reading:** C. A. Cutter, *Rules for a Dictionary Catalog* (1876); S. R. Ranganathan, *Colon Classification* (1933); IFLA, *Functional Requirements for Bibliographic Records* (1998); Library of Congress, *BIBFRAME 2.0*; R. Tagliacozzo & M. Kochen, "Information-seeking behavior of catalog users" (1970); S. Robertson & S. Walker, "Some simple effective approximations to the 2-Poisson model for probabilistic weighted retrieval" (1994); E. Svenonius, *The Intellectual Foundation of Information Organization* (2000).

## Relation to KOMPL

pre-KOMPL is a small, standalone sibling of [KOMPL](https://github.com/tuirk/Kompl). It was designed as the cheap first step: catalog everything for a few API calls, see what you have, and send only what is worth the cost to KOMPL's full-text processing. It reuses KOMPL's reader for X bookmark exports and needs nothing else from it.

## Contributing

Code conventions, the data model and the rules for changing the catalog structure are in [AGENTS.md](AGENTS.md). Design decisions are recorded in [docs/decisions/](docs/decisions/). `npm run typecheck` is the correctness gate; there is no test runner.

## Licence

MIT. See [LICENSE](LICENSE).
