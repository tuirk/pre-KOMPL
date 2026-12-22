# PRD: pre-KOMPL taxonomy update (kind fix and subject list)

## Approval Status

- Amended: Amendment 1 (format-only kinds, agent tagging, folder words as clues), approved by Tuana Irkey on 2026-12-21 19:19 +03:00, and Amendment 2 (subjects without the user, sync, gap-filling, the full taxonomy and any agent), approved by Tuana Irkey on 2026-12-21 21:08 +03:00, both appended at the end of this document. Where an amendment differs from the sections above it, the later text wins.
- Status: Approved for /project-init
- Approved by: Tuana Irkey
- Approved at: 2026-12-21 16:35 +03:00
- Approved scope: Fix pre-KOMPL's kind facet (address rules, a kind for tools, reachable values with scope notes, paywall as access only) and add a flat, user-approved subject list for GitHub topics and folder words, proposed by fixed rules and the user's agent, for any pre-KOMPL user, with no LLM inside pre-KOMPL.

## Product Summary

pre-KOMPL is a local, open-source catalog of one person's saved links, searched by that person and their AI agent. This update makes two of its facets work properly. Kind will tell the user what format a save is, so "other" no longer swallows most web pages. A small agreed subject list will let the user find saves by topic, whichever word a repo owner, a page or an old bookmark folder used.

The update is for any pre-KOMPL user, so nothing in it may depend on one person's words. pre-KOMPL itself stays free of LLM calls and API keys. The judgement work comes from the user's own agent, and the user approves it.

## Problem Statement

A taxonomy is an agreed list. pre-KOMPL has two facets with agreed lists (kind and source) and two made of free words (bookmark folders, written by the user, and GitHub topics, written by repo owners). Both halves have gaps, measured on the author's catalog (394 saves, 21 Dec 2026).

**Kind is an agreed list that mostly isn't used.** 216 of 394 saves (55%) are "other", and 180 of those were fetched without trouble. The causes are in the design rather than the bookmarks:

| Group in "other" | Saves | Cause |
|---|---|---|
| Tools, apps and services (51 front pages, plus most of 67 deeper pages on tool sites) | about 118 | The list has no kind for them |
| Papers (doi.org, arXiv, SSRN) | 20 | `paper` can never be assigned, because the `/Article/` test in `src/sources/web.ts` lines 104-105 also matches "ScholarlyArticle" |
| Blog posts, docs and courses, forums | 32 | `blog-post`, `docs` and `forum-post` are on the list, but no rule assigns them |
| Hugging Face models and datasets | 10 | No kind fits |
| Pages that couldn't be read (dead, failed, blocked, not HTML) | 36 | Nothing to read, and the web address is never used instead |

In addition, `paywalled` is stored as a kind, although the access facet already records it.

**Free words have no agreed list behind them.** 48 of 74 GitHub repos carry 355 different topic words, with near-duplicates such as ai-agents (10 repos), agents (6), agent (5) and ai-agent (3), or rag (8) and retrieval-augmented-generation (3). A search for one spelling misses the others. Folders cover 355 of 395 bookmarks (90%), in 12 folder paths built from 13 words of the user's own (`A.I.`, `LLMs`, `Cryptoverse`...). The catalog holds 14 distinct path values, but one is empty and one is the bare `Bookmarks` root. Each time the agent answers a question, it guesses again which folders match, and nothing it learns is kept. There is no subject facet at all, because subject authorities were deferred on 30 May 2026.

## Review Of Past Decisions

The PRD keeps what had a sound reason, reverses what was wrong and reopens what has gone out of date.

| # | Past decision | Reason given then | Verdict | Why |
|---|---|---|---|---|
| 1 | Kind is pre-KOMPL's own list; YouTube's 32 categories are not used | categoryId is too noisy (Karpathy's "Intro to LLMs" sits in People & Blogs) | **Keep** | An agreed list only helps if it fits your purpose |
| 2 | Web kind comes only from the page's own label | None recorded | **Wrong** | It sent 55% of saves to "other"; the web address is a cheap, reliable second signal |
| 3 | `tool` and `website` dropped from kind (in the July article, gone from today's code) | None recorded | **Wrong** | Tools are the biggest group in the author's catalog |
| 4 | `paper`, `docs`, `blog-post`, `forum-post` on the list | Planned formats | **Half done** | The values exist, but nothing assigns them |
| 5 | `paywalled` as a kind | None recorded | **Wrong** | A leftover from July, when kind also held `not-html`; paywall is an access state |
| 6 | Source is four fixed values taken from the web address | Four input pipelines | **Keep** | Nothing in the data contradicts it |
| 7 | Kind and source live in code, not as authority records | Short, fixed lists | **Keep** | A list that changes only with the code needs no table |
| 8 | Folders stay the user's free words, are searchable and are never rewritten; the skill reads each user's folders | Every user's folder words differ | **Keep** | They are the user's own scheme |
| 9 | "Folder paths already serve as personal classification", so no subject list | Hand curation doesn't pay | **Partly wrong** | 40 of 395 bookmarks (10%) have no folder, each save sits in one folder only, the articles admit folder trees decay, and the agent's folder guesses are thrown away |
| 10 | GitHub topics go into the search index only; subject authorities deferred (decision record, 30 May 2026) | Only about 1 in 8 repos has topics | **Right then, reopen now** | 48 of 74 repos (65%) now have topics, which meets the record's own reopening trigger |
| 11 | Controlled subjects need hand curation that doesn't pay at personal scale | One person curating alone | **Out of date** | With the agent proposing and the person approving, curation becomes a short review (research finding 1) |
| 12 | Layer 1 only: no fuzzy matching, embeddings or LLM inside pre-KOMPL | Cost per ingest; works without keys | **Keep** | The agent supplies judgement from outside |
| 13 | No broader/narrower hierarchy | Maintenance doesn't pay | **Keep** | Lists of a few dozen terms work flat (research finding 5) |
| 14 | No related terms | Expensive, little use | **Keep** | Same reason |
| 15 | YouTube channel topics as baseline subjects (column exists, empty) | Planned | **Not worth it now** | The values are coarse (Technology, Knowledge, Lifestyle) |
| 16 | No cross-source identity, no Work grouping | Zero cross-source pairs found | **Keep** | Still true |

## Target Users / Personas

| Persona | Need | Context | Priority |
|---|---|---|---|
| A pre-KOMPL user | Find saves by format and topic, and keep a topic list that is theirs without much effort | One person, a personal catalog of hundreds to a few thousand saves | Primary |
| That user's AI agent (through the pre-KOMPL skill) | Search by subject, propose groups and descriptions, never decide alone | Runs the command line with `--json` | Primary |

## Goals

- G1: A save's kind tells the user its format, and "other" holds only things that really fit nothing.
- G2: The user can find saves by subject, whichever word a repo owner, a page or a folder used.
- G3: The subject list stays the user's own, because the agent proposes and the user approves. Building and keeping it takes little effort.
- G4: Nothing the user or a platform wrote is lost or rewritten.

## Non-Goals

- Rewriting the user's browser folders or anyone's GitHub topics.
- Any LLM, embedding or API-key dependency inside pre-KOMPL.
- One shared subject list for all users.
- Broader/narrower hierarchy and related terms.
- Cross-source creator identity and Work grouping.
- YouTube channel topics as subjects.

## User Journeys / Use Cases

### UJ-1: First subject list

- Actor: the user, with their agent.
- Trigger: after upgrading, or after a first import.
- Flow: pre-KOMPL groups the free words by fixed rules (case, plural, hyphen) and lists the groups. The agent proposes further groups, a preferred name and a one-line description for each. It also drafts the description for the groups the fixed rules found, so the user edits descriptions instead of writing them and the sitting stays short. The user approves, renames, merges or rejects them in one sitting, and approved subjects become searchable at once.
- Desired outcome: a flat list of a few dozen subjects that covers the words that recur.
- Edge cases: words used on one save only stay unmapped but searchable. Ambiguous short words (`agent`, `a.i.`) wait for the user's decision.

### UJ-2: New words arrive

- Actor: the user.
- Trigger: a later import.
- Flow: a new word that is already a variant maps by itself. Other new words wait in a review list, and the status command shows how many are waiting. The agent proposes groups when the user asks.
- Desired outcome: the list stays current without a scheduled chore.

### UJ-3: Search by subject

- Actor: the agent, answering "what do I have on agents?"
- Flow: it searches by subject instead of guessing folders and spellings.
- Desired outcome: every save whose topics or folder words belong to that subject, with counts by kind, source and folder.

### UJ-4: Re-sort kinds after upgrading

- Actor: the user.
- Flow: the reclassify command applies the new kind rules to the existing catalog without fetching pages again, and the status command shows the new counts.

### UJ-5: Undo a bad merge

- Actor: the user.
- Flow: the user undoes the last list change, and every save returns to how it was.

## Functional Requirements

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-1 | The product must assign a web save's kind from its web address as well as from the page's own label, for well-known patterns (paper hosts such as doi.org, arXiv and SSRN, documentation sites, forums, Hugging Face) | P0 | Catalog measurement |
| FR-2 | The product must have a kind for tools, apps and services, including a site's front page | P0 | Catalog measurement; July article |
| FR-3 | Every value on the kind list must be reachable by at least one rule, or be removed from the list | P0 | `web.ts` lines 104-105; catalog measurement |
| FR-4 | A paywall must be recorded only as an access state, never as a kind | P0 | Decision review #5 |
| FR-5 | The product must re-sort existing saves under new kind rules without fetching pages again, and later rule changes must also apply without fetching again | P0 | `src/reclassify.ts`; catalog measurement |
| FR-6 | Every kind value must have a one-line scope note that both the address rules and a person follow, and the user and the agent must be able to read it. The 67 deeper pages on tool sites are the test case, for example whether a tool's documentation page is a tool or `docs` | P0 | User review, 21 Dec 2026 |
| FR-7 | The product must keep a subject list per catalog. Each subject has a permanent identifier, a preferred name (a label that can change), the free words it covers (variants) and a one-line description (scope note). It is either proposed or approved, and it cannot be approved without a description | P0 | Research findings 1, 3 and 4; user review, 21 Dec 2026 |
| FR-8 | The product must propose subject groups from GitHub topics and folder words using fixed rules only (case, plural, hyphen and underscore, spacing, a small acronym table), without calling an LLM | P0 | Research finding 1; decision review #12 |
| FR-9 | The product must accept proposed groups from the agent through the command line, and must never make a proposal official without the user's approval | P0 | Research finding 1 |
| FR-10 | The user must be able to approve, rename, merge, split or reject subjects, and undo the last change. A rename changes only the label, so the identifier, the mappings and search results stay the same. An identifier is never changed later, even when its wording no longer matches the name | P0 | Research finding 1; user review, 21 Dec 2026 |
| FR-11 | Original folder paths and topics must stay unchanged and searchable; mapping them to a subject never rewrites them | P0 | Decision review #8; research finding 2 |
| FR-12 | Search must filter by subject and show subject counts among its facets. A subject search must find every save whose topics or folder words are variants of that subject | P0 | Problem statement |
| FR-13 | The product must propose groups only for words that recur (threshold [TBD - threshold]), leaving one-off words unmapped but searchable | P1 | Research recommendations |
| FR-14 | New words from later imports must map automatically when they match a variant; the rest must wait in a review list whose size the status command shows | P1 | Research finding 6 |
| FR-15 | The user must be able to read the whole list (names, variants, descriptions, states) in one view, and export it as a plain file | P1 | Research recommendations |
| FR-16 | The product must log each subject list change (old, new, date), and the undo in FR-10 works from this log. Every change to the kind list, such as adding or removing a value, must be recorded with its reason in the repository's decision records | P1 | Research finding 6; decision review #3; user review, 21 Dec 2026 |
| FR-17 | The pre-KOMPL skill must teach the agent to search by subject and to propose and describe subjects, instead of guessing folders for each question, and must contain no user's own words | P1 | Articles 00 and 03 (skill method) |

## Non-Functional Requirements

| ID | Requirement | Priority | Source |
|---|---|---|---|
| NFR-1 | No LLM, embedding or new API key inside pre-KOMPL; everything keeps working without keys | P0 | Articles 00 and 01; decision review #12 |
| NFR-2 | Upgrading an existing catalog must lose nothing, and must back up the catalog file before changing its structure | P0 | The author's catalog is the only copy |
| NFR-3 | Nothing is silently dropped (the never-drop principle) | P0 | `D:\notes\pre-kompl-docs\never-drop.md` |
| NFR-4 | Works for any user's words, and none are built in | P1 | Articles 00 and 03 |
| NFR-5 | The first approval sitting for a catalog of this size fits in one short session ([TBD - minutes]) | P1 | Goal G3 |

## Tech Stack And Architecture Notes

Status: Suggested, apart from the existing product's constraints.

### Confirmed Decisions

- The existing repository and stack stay (TypeScript command line and SQLite, `tuirk/pre-KOMPL`).
- Layer 1 only inside pre-KOMPL (NFR-1).

### Suggestions For Coding Agents

| Area | Suggestion | Rationale | Tradeoffs | Decision Status |
|---|---|---|---|---|
| Subject storage | Subject rows in the existing `authorities` table, which already has preferred, variants, scope note and broader/narrower columns, plus a state. Its `id` column (convention `auth_sub_<slug>`) serves as the permanent identifier; the slug is set once and never follows a rename. Old slugs that no longer match their names (`auth_sub_ai-agents` after a rename) are expected, and must never be "tidied" | Matches the original design and SKOS labels | Needs a schema version step | Suggested only |
| Kind scope notes | One line per value next to the `Kind` type in `src/types.ts`, shown by the CLI help and the skill | One source for the rules, the person and the agent | None significant | Suggested only |
| Search | Fold approved subject names into the search index next to topics | Option the decision record already named | Index rebuild on each list change | Suggested only |
| Kind rules | Address patterns in the existing URL classifier; fix the test order in `web.ts`; store the page's own type labels | Fixes FR-1 to FR-6 cheaply | Patterns need upkeep | Suggested only |
| Agent exchange | Proposals in and the list out as JSON through the command line | Keeps the LLM outside pre-KOMPL | None significant | Suggested only |

### Architecture-Relevant Constraints

- Schema changes use a version step with a migration, as the search index already does, and a backup comes first (NFR-2).
- The public repository's existing users must be able to upgrade their catalogs in place.

## Scope Boundaries

### In Scope

- Kind fixes (FR-1 to FR-6).
- A subject list for GitHub topics and folder words, with agent proposals and user approval (FR-7 to FR-16).
- Updating the skill (FR-17), the README and a new decision record that supersedes `docs/decisions/subject-authorities-deferred.md`.

### Out of Scope

- Everything under Non-Goals.

### Deferred / Later

- The agent tagging saves that have no folder and no topic (40 saves, 10%) from the approved list, in the way Readwise's taxonomy prompt works.
- X/Twitter hashtags (only 1 tweet in the sample).
- A shallow hierarchy, if a real filtering need appears.
- YouTube channel topics.

## Success Metrics

Baselines are from a copy of the author's catalog. Targets marked "suggested" are hers to set.

| Metric | Baseline | Target | Measurement | Status |
|---|---|---|---|---|
| Share of saves in "other" | 216 of 394 (55%) | [TBD - target; suggested 20% or less] | Status counts after reclassify | Directional |
| Papers filed as `paper` | 0 of about 20 | All doi.org, arXiv and SSRN saves | Count by address | Set |
| Kind values no rule assigns | 4 | 0 | Code review | Set |
| Kind values with a scope note | 1 of 14 (only `gist-stub` has a comment) | All | Code review | Set |
| Approved subjects without a description | none yet | 0 | List view | Set |
| Topic words on 3 or more repos that belong to an approved subject | 0 of 40 | [TBD - suggested all 40] | List coverage report | Directional |
| Folder words that belong to an approved subject | 0 of 13 | [TBD - target] | List coverage report | Directional |
| A search for "agents" finds repos tagged ai-agents, ai-agent, agents and agent | Misses spellings | Finds all four | Manual check | Set |
| Size of the first approved list | none | Roughly 20 to 50 subjects (research anchor, not a rule) | List view | Directional |
| Time for the first approval sitting | none | [TBD - minutes] | The author's own run | Directional |

## Risks And Assumptions

| ID | Risk / Assumption | Type | Confidence | Impact | Validation / Mitigation |
|---|---|---|---|---|---|
| RA-1 | The author's catalog (heavy on crypto, security and AI) is a fair first sample; other users may save more videos or posts | Assumption | Medium | Rules tuned to one catalog | Keep rules generic; check on a second sample [TBD - sample] |
| RA-2 | The agent groups short, ambiguous words wrongly | Risk | Medium | Bad subjects | Approval gate and undo (FR-9, FR-10) |
| RA-3 | The list goes stale | Risk | Medium | Subjects miss new saves | Review list and count (FR-14) |
| RA-4 | An address rule misfiles a save (a doi.org link to a dataset) | Risk | Low | A few wrong kinds | Rules are readable and easy to change |
| RA-5 | "Agent proposes, person approves" is new and thinly tested | Risk | Medium | The workflow may feel heavy | A small first version; measure the sitting time |

## Dependencies

| Item | Type | Owner | Impact | Mitigation / Next Action |
|---|---|---|---|---|
| `tuirk/pre-KOMPL` public repository | Repository | Tuana | Every change is public once pushed | Pushes and releases only on her go |
| The author's catalog `D:\notes\pre-kompl-catalog\catalog.db` | Test data | Tuana | It is the only copy | Measure and test on copies only |
| `skills/pre-kompl-search/SKILL.md` | Product part | Build | The agent's behaviour depends on it | Updated in scope (FR-17) |

## Open Questions / [TBD]

| ID | Question / Unknown | Classification | Owner | Needed Before | Next Action |
|---|---|---|---|---|---|
| Q1 | Names and scope notes of the new kind values (for tools, apps and services, and for models and datasets), tested on the 67 deeper pages on tool sites | Deferrable | Tuana | /breakdown | Decide during breakdown |
| Q2 | Target share for "other" | Deferrable | Tuana | Week close | Suggested 20% or less |
| Q3 | How many saves a word needs before it is proposed (2 or 3) | Deferrable | Tuana | /breakdown | Suggested 2; 87 words qualify at 2 and 40 at 3 |
| Q4 | When new words are reviewed (a count threshold, or after each import) | Deferrable | Tuana | /breakdown | Suggested after each import, with the count in the status command |
| Q5 | Coverage targets for topic and folder words, and the sitting time | Deferrable | Tuana | Week close | Measure on the first run |
| Q6 | Whether the public articles get updated after the release, and the version number | Deferrable | Tuana | Release | Decide at release |
| Q7 | A second catalog sample for RA-1 | Deferrable | Tuana | Before release | Optional |

There are no hard blockers apart from approval.

## Source Notes

- User confirmed in chat (21 Dec 2026): a proper tool, PRD first; for any pre-KOMPL user; the PRD decides what is worth doing and judges past decisions; governance follows best practice for one person with an agent.
- User review of the draft (21 Dec 2026): subjects get a permanent identifier with the name as a label (FR-7, FR-10); a description is required before approval (FR-7); every kind value gets a scope note (FR-6); the change log rises to P1 and covers kind list changes (FR-16); folder counts clarified.
- User notes at approval (21 Dec 2026): identifiers are never tidied after renames (FR-10); the agent drafts descriptions and the user edits them (UJ-1).
- Catalog measurements: a copy of `D:\notes\pre-kompl-catalog\catalog.db`, 21 Dec 2026 (394 saves, 395 bookmarks).
- Code: `tuirk/pre-KOMPL` at commit 183af86, mainly `src/types.ts`, `src/sources/web.ts` and `src/reclassify.ts`.
- Decision record: `docs/decisions/subject-authorities-deferred.md` (accepted 30 May 2026).
- Articles: `D:\notes\pre-kompl-docs\articles-2026-11` (00 to 03) and `articles-2026-07` (01, for the July kind list); design notes `facets.md` and `authorities.md`.
- Research: `research/01-subject-list-practice.md`.

## PRD Amendment 1: format-only kinds, agent tagging, folder words as clues

### Approval Status

- Status: Approved
- Amends: PRD "pre-KOMPL taxonomy update (kind fix and subject list)", approved by Tuana Irkey on 2026-12-21 16:35 +03:00
- Drafted: 2026-12-21
- Approved by: Tuana Irkey
- Approved at: 2026-12-21 19:19 +03:00
- After approval: this amendment is appended to both PRD copies (`D:\prd-drafts\pre-kompl-taxonomy\PRD.md` and `D:\pre-kompl\.project\prd.md`), and /breakdown reworks the backlog from it. Where this amendment and the PRD differ, the amendment wins.

### Why

A review of the first breakdown on 21 Dec 2026 found three problems, which were checked against the code and a copy of the author's catalog.

1. **Kind mixed several questions.** `tweet` repeats the source facet exactly, and `github-repo` and `github-creator-page` carry their source in their names, so a GitLab repository or a Bluesky post could never share their kind. `gist-stub` is a dead value, because no save ever gets it: gists are refused at ingest and logged as errors (`src/orchestrator.ts`, line 142). `paywalled` belongs to the access facet, as the PRD already found.
2. **`tool` was too wide.** A prototype of the address rules on the author's 240 web saves put about 93 saves in `tool`, which would make it the largest kind. 65 of them are front pages, and about 1 in 4 of those is a publication, a guide, a directory, a forum or a shop rather than a tool. Address rules cannot tell these apart.
3. **A subject added almost nothing for saves without topics.** Only GitHub repos have topics. Of the 240 web saves, 38 have no folder and 95 sit only in a top-level catch-all folder, so 133 (55%) would get no topical subject from folders. Many of the remaining folder words name a purpose ("PURCHASE BOTS"), a project, a format or a status rather than a topic. A folder-based subject would only rename what the folder already says.

The review also found a source the PRD missed. 52 of the 77 YouTube saves carry the uploader's own tags (about 16 per video, 664 distinct words), which pre-KOMPL stores and never uses. They are noisy keyword lists, so they serve as clues only.

### Change 1: kind answers only "what format is this?"

Kind values name formats only. No value repeats another facet (source, creator, access) or records an ingest state. Every scope note has a "for" half and a "not for" half.

| Value | For | Not for |
|---|---|---|
| video | One video, on any site | A channel (profile), a playlist |
| video-playlist | An ordered list of videos or episodes | A channel (profile) |
| profile | A person's or organisation's page on a platform: a YouTube channel, a GitHub account, an X profile, a Medium author page, a link-in-bio page | A company's own site (website) or product (tool) |
| repository | A code repository on GitHub, GitLab or a similar code host | A Hugging Face model or dataset; a project's own site |
| social-post | A short post on a social platform: X, Bluesky, Mastodon, Threads, LinkedIn | A forum thread (forum-post), a blog post (blog-post) |
| article | A news, magazine or reference article from a publisher | A personal or company blog (blog-post); research (paper) |
| blog-post | A post on a blog or newsletter, including a company's own blog | A news outlet (article); a product page (tool) |
| paper | A research paper, preprint or thesis | An article or post about a paper |
| docs | Documentation, guides, tutorials and manuals for using something | A course with lessons (course); a how-to post on a blog (blog-post) |
| course | A course or programme with lessons or modules | A single tutorial (docs); one lecture video (video) |
| forum-post | A forum thread, a Q&A question or a community board | A social post; comments under a blog post |
| tool | A page of an app, online service or product that you use: sign-in, pricing, dashboard, app, download and product pages, and Hugging Face Spaces | The tool's blog, docs or code; a site's front page (website) |
| website | A whole site, saved by its front page. It is assigned by the shape of the address, not by reading the site, so it can hold publications, shops, forums and tools alike | Any deeper page whose format a rule knows |
| model | A page for one AI model | The model's paper (paper) or code (repository) |
| dataset | A page for one dataset | A dashboard over data (tool) |
| document | A file rather than a web page (a PDF, a slide deck, an office file), used only when no other format is known | A file whose format is known, such as a research paper as a PDF (paper) |
| audio | A podcast episode or an audio recording | A video (video) |
| other | Nothing above fits. A rule that is not sure leaves the save here instead of guessing | |

Compared with today's list:

- **Removed:** `paywalled` (the paywall stays recorded in the access status and the partial reason) and `gist-stub` (never assigned).
- **Renamed:** `creator-page` and `github-creator-page` become `profile`, `github-repo` becomes `repository` and `tweet` becomes `social-post`.
- **New:** `tool`, `website`, `model`, `dataset`, `course`, `document` and `audio`.

That gives 18 values, which needs no hierarchy (ANSI/NISO Z39.19 treats lists under about 100 terms as flat).

### Change 2: agent tagging is brought forward

The PRD deferred "the agent tagging saves that have no folder and no topic". It is now in scope, and it covers every save that GitHub topics do not cover (web pages, videos and posts), not only the saves without folders. Subjects reach a save in two ways:

1. **GitHub topics** map to subjects automatically through the subject's variants, as before.
2. **The user's agent tags** each other save from the approved list, using the title, description, address, folder words and video tags as evidence. Agent tags are marked as agent-made and kept apart from topic mappings.

Three conditions apply.

- **Test before bulk tagging.** Before the agent tags everything, it tags a sample of 30 saves spread across folders and sources (or all of them, if there are fewer). The user checks the sample, and the subject descriptions that caused mistakes are fixed. Only then does bulk tagging run, and pre-KOMPL refuses bulk tagging until a sample has been tagged and marked as checked.
- **"No subject fits" is an answer.** The agent can record that no approved subject fits a save instead of guessing. pre-KOMPL counts these saves apart from saves that are not tagged yet.
- **Build the list from web saves too.** GitHub topics come from repos only and lean towards developer words. The first sitting therefore also takes subjects proposed bottom-up by the agent from a sample of saves without topics (their titles, descriptions, addresses and video tags), spread across folders and sources. Without this, the agent would have nowhere to put most web saves.

### Change 3: folder words are clues, not mappings

Folder words no longer map saves to subjects by themselves, because folders mix topics with purposes, projects, formats and statuses, and many saves sit only in a catch-all folder. Folder words keep two roles. They are offered as candidate subject names in the first sitting, because they are the user's own vocabulary, and they are evidence the agent reads when it tags a save. Folders stay unchanged and searchable, and the folder filter works as before (FR-11).

### Requirement Changes

#### Amended requirements

An amended requirement changes only what it states, and the rest of the original requirement stands. FR-7, for example, keeps the permanent identifier, the preferred name, the required description and the proposed and approved states; only its definition of variants changes.

| ID | Amended requirement | Priority |
|---|---|---|
| FR-1 | The product must assign a web save's kind from its web address as well as from the page's own label, for well-known patterns: paper hosts, documentation sites, course platforms, forums, Hugging Face, code hosts, social platforms, video and podcast hosts, file types such as PDF, product pages and front pages | P0 |
| FR-2 | The product must have `tool` for pages that rules recognise as an app, service or product page, and `website` for a site saved by its front page | P0 |
| FR-6 | Every kind value must have a one-line scope note with a "for" half and a "not for" half, which both the address rules and a person follow, and the user and the agent must be able to read it | P0 |
| FR-7 | A subject's variants are the GitHub topic words it covers. Folder words and video tags are never variants | P0 |
| FR-8 | Fixed-rule proposals (case, plural, hyphen and underscore, spacing, a small acronym table) group GitHub topics only. Folder words are offered as candidate names, not grouped into variants | P0 |
| FR-12 | Search must filter by subject and show subject counts among its facets. A subject search must find every save mapped through a topic variant and every save the agent tagged, and must show which way each save got the subject | P0 |
| FR-13 | The threshold for fixed-rule proposals applies to GitHub topic groups only (threshold still [TBD], Q3 parked) | P1 |
| FR-14 | New saves from later imports wait in a tagging queue, and new topic words wait in the review list; the status command and the import summary show both counts | P1 |
| FR-16 | The change log also records each tagging batch (the saves, the subjects, agent-made, the date), so a batch can be undone | P1 |
| FR-17 | The skill must also teach the tagging workflow: the bottom-up proposals, the 30-save sample, "no subject fits", and bulk tagging only after a checked sample | P1 |

#### New requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-18 | Kind values must name formats only: no value repeats another facet or records an access or ingest state. A re-sort applies the renamed values without fetching again, and the old names keep working as search filters for one release | P0 |
| FR-19 | The agent must be able to assign approved subjects to saves through the command line as JSON. Each assignment is marked agent-made and never rewrites a folder, a topic or a title | P0 |
| FR-20 | The agent must be able to record "no subject fits" for a save. The product must count and list these saves apart from saves not yet tagged | P0 |
| FR-21 | The product must give the agent a sample of 30 saves spread across folders and sources (or all saves, if fewer) to tag, show the sample's tags for the user to check, and refuse bulk tagging until a sample has been tagged and marked as checked | P0 |
| FR-22 | The user must be able to review the agent's tags by batch or by subject, and undo a whole batch | P0 |
| FR-23 | The product must give the agent a sample of saves without topics, spread across folders and sources, as JSON, so it can propose subjects bottom-up for the first sitting (sample size [TBD], Q8) | P0 |
| FR-24 | When the list changes, agent tags follow the subject's identifier through renames and merges. When a subject is split or rejected, the saves tagged with it return to the tagging queue | P1 |

### User Journey Changes

- **UJ-1 (first subject list)** now draws proposals from three places: fixed-rule groups of GitHub topics, folder words as candidate names, and the agent's bottom-up proposals from a sample of saves without topics.
- **UJ-2 (new words arrive)** also covers new saves, which wait in the tagging queue until the agent tags them.
- **UJ-3 (search by subject)** finds both topic-mapped and agent-tagged saves.
- **UJ-6 (new: tag the saves).** After the list is approved, the agent tags a sample of 30 saves, spread across folders and sources, and the user checks it. Descriptions that caused mistakes are fixed, the user marks the sample as checked, and the agent tags the rest in batches. Saves where no subject fits are recorded as such. A bad batch can be undone.

### Success Metric Changes

| Metric | Baseline | Target | Measurement | Status |
|---|---|---|---|---|
| Saves whose format is still unknown (`website` plus `other`, reported together) | 216 of 394 (55%, all in `other`) | [TBD, Q2]. A prototype estimate for the author's catalog is about 114 (29%) | Status counts after reclassify | Directional; replaces "Share of saves in other" |
| Kind values no rule assigns | 5 (`blog-post`, `docs`, `forum-post`, `paper`, `gist-stub`; the PRD counted 4) | 0 | Code review | Set |
| Kind values that belong to another facet or record a state | 5 (`github-repo`, `github-creator-page`, `tweet`, `paywalled`, `gist-stub`) | 0 | Code review | Set |
| Kind values with a "for" and "not for" scope note | 0 of 18 | 18 of 18 | Code review | Set |
| Saves with no subject after tagging, counted apart as "no subject fits" and "not yet tagged" | 394 of 394 (no subjects exist) | [TBD, Q9] | Status counts | Directional |
| Wrong tags in the 30-save sample, before and after the description fixes | none | Recorded at each check | The user's check | Directional |
| Approved subjects with at least one tagged save that is not a GitHub repo | none | Most of the list [TBD] | List coverage report | Directional |

The metric "Folder words that belong to an approved subject" is withdrawn, because folder words no longer map to subjects.

### Scope Changes

- **In scope, added:** the format-only kind list (FR-18), agent tagging with a sample check (FR-19 to FR-22, FR-24), and bottom-up proposals from saves without topics (FR-23).
- **Deferred, removed:** "The agent tagging saves that have no folder and no topic", now in scope.
- **Deferred, added:** YouTube video tags as automatic mappings (they are clues only in this update).
- **Non-goals, added:** folder words mapping saves to subjects by themselves.

### Review Of Past Decisions: Additions

| # | Past decision | Verdict | Why |
|---|---|---|---|
| 17 | Kind values named after their source (`github-repo`, `github-creator-page`, `tweet`) | **Wrong** | The names tie a format to one site; a GitLab repository or a Bluesky post can never share them |
| 18 | `gist-stub` on the kind list | **Wrong** | No save ever gets it; gists are refused at ingest and logged as errors |
| 9 (revisited) | "Folder paths already serve as personal classification" | **Partly wrong, now resolved differently** | Folders mix topics with purposes, projects, formats and statuses, so they become clues for the agent rather than subject mappings |
| 19 | Agent tagging deferred (this PRD, 21 Dec) | **Reversed** | Without it, subjects add almost nothing for the 346 of 394 saves (88%) that have no topics |

### New Risks

| ID | Risk | Confidence | Impact | Mitigation |
|---|---|---|---|---|
| RA-6 | Agent tagging spreads mistakes across hundreds of saves and costs the user's agent time and tokens | Medium | Wrong subjects at scale | The 30-save sample first, "no subject fits", review by batch and batch undo (FR-20 to FR-22) |
| RA-7 | Renamed kind values break existing users' and agents' filters and scripts | Medium | Searches return nothing | Old names work as filters for one release; the README and skill explain the change (FR-18, FR-17) |
| RA-8 | `website` hides real formats (publications, shops, forums) | High | Format unknown for many front pages | An honest scope note, and `website` reported with `other` as "format still unknown"; subjects still tell what the site is about |
| RA-9 | The bottom-up sample misses small topics, so some saves get "no subject fits" | Medium | Gaps in the list | The no-subject count shows the gap, and the agent can propose new subjects at any later review |

### Open Questions: Changes

| ID | Question | Classification | Needed Before |
|---|---|---|---|
| Q2 (changed) | Target share of saves whose format is still unknown (`website` plus `other`) | Deferrable | Week close |
| Q3 (parked) | The threshold now applies to GitHub topic groups only; parked by the owner until this amendment is settled | Deferrable | /breakdown |
| Q8 (new) | Size of the bottom-up sample for the first sitting (suggested 50, spread across folders and sources) | Deferrable | /breakdown |
| Q9 (new) | Target share of saves with no subject after tagging | Deferrable | Week close |

### Unchanged

Everything else in the approved PRD stands. That includes the subject list's permanent identifiers, descriptions, states and change log (FR-7, FR-10, FR-16). It also includes the rule against LLM calls inside pre-KOMPL (NFR-1): tagging and proposals are the user's agent's work, done through the command line. Backups before structure changes (NFR-2), never-drop (NFR-3) and rules that work for any user (NFR-4) stand as well.

### Source Notes

- Owner's review of the first breakdown (21 Dec 2026): the four problems, and the three conditions in this amendment (sample before bulk tagging with "no subject fits" and a metric, bottom-up proposals from web saves, honest `website` with "format still unknown" reported together).
- Owner's decisions (21 Dec 2026): `course` is its own kind, not part of `docs`; `creator-page` stays as a format, renamed `profile`.
- Catalog measurements and the kind prototype: a read-only copy of `D:\notes\pre-kompl-catalog\catalog.db`, 21 Dec 2026. The prototype figures are estimates for one catalog, used as a test case and not as targets.
- Research: `research/02-kind-values-and-threshold.md` (format vocabularies in Dublin Core, schema.org and Zotero; page labels as weak signals; no standard threshold).

## PRD Amendment 2: subjects without the user, sync, gap-filling, the full taxonomy and any agent

### Approval Status

- Status: Approved
- Amends: PRD "pre-KOMPL taxonomy update (kind fix and subject list)", approved 2026-12-21 16:35 +03:00, and its Amendment 1, approved 2026-12-21 19:19 +03:00
- Drafted: 2026-12-21
- Built from: the owner's decisions of 21 Dec 2026 (D-006 to D-010), made on two review pages, "pre-KOMPL system proposal" and "pre-KOMPL subject method"
- Approved by: Tuana Irkey
- Approved at: 2026-12-21 21:08 +03:00
- After approval: this amendment is appended to both PRD copies (`D:\prd-drafts\pre-kompl-taxonomy\PRD.md` and `D:\pre-kompl\.project\prd.md`). Then /breakdown refines the backlog, /mvp-slice runs again because the MVP test changes, and /week-start re-approves week 1. Where this amendment differs from the PRD or Amendment 1, this amendment wins.

### Why

1. **The user's part was too heavy for a quick, small tool.** Amendment 1 asked the user to approve the subject list in a sitting and to check 30 tagged saves before bulk tagging. The owner decided that subjects must be built, checked and applied without the user, who can still rename, merge or undo at any time.
2. **The audience is wider than developers (D-006).** pre-KOMPL is mainly for people with technical tendencies, vibe coders included, so the agent carries the taxonomy knowledge and the person never needs its vocabulary.
3. **The catalog goes stale.** New saves arrive only through a fresh export and ingest. An incomplete row stays incomplete for good (41 of 394 saves today), because the only fix is to delete the catalog and ingest again. The code defines the link statuses `broken`, `region_locked` and `private`, but nothing sets them, so the 17 dead links read `live` or `unknown`.
4. **The taxonomy had gaps.** Kind lacked a value for unsorted pages, images and books. There was no reading status. Licence was not a facet, and GitHub's `NOASSERTION` (a licence file GitHub could not match) was easy to misread as "no licence".
5. **pre-KOMPL should work with any agent, for free (D-007).** Today it is installed by cloning the repository and is taught only to Claude Code.

### Change 1: subjects are built, checked and applied by the agent, without the user

The user takes no required step. They can ask their agent, in plain words and at any time, to rename, merge, split or undo, and the agent never overrides a change the user made. pre-KOMPL still has no AI inside (NFR-1). Every check that code can do is done by code, so it does not rest on the agent's word.

1. **Gather (code).** Topic groups by spelling rules (case, plural, hyphen and underscore, spacing) on 3 or more saves (D-004), with no acronym table. Clue counts for video tags, title words, sites and channels on 3 or more saves. A build sample of 50 saves (D-005) and a separate trial sample of 30, both spread across folders and sources.
2. **Propose (agent).** A one-line summary per build-sample save, written before any list exists. Then one proposal pass and one merge pass, aiming at about 20 to 60 subjects. Each subject has a name, a "for" note naming concrete things, a "not for" note and its topic-word variants.
3. **List rules (code).** Both notes are present, no name or variant appears twice, and each topic group belongs to at most one subject.
4. **Trial (agent, two runs).** The 30 trial saves are tagged twice, each run with the list in a different order that pre-KOMPL generates and records. The second run must start in a fresh context. If the host cannot start one, the second run is skipped and the report says "single run".
5. **Fit check (the agent answers, code verifies).** For each save, the agent quotes the words that meet the subject's "for" note. Code checks that the quote appears in the save's own text (title, description, address, video tags), not only in a folder name. With no verified quote, the save gets "no subject fits", together with the subject the agent wished existed.
6. **Thin evidence (code).** A save whose own text is very short, or whose page is dead, parked or taken over, is stored as "unsure", whatever the agent says.
7. **One fix round, if needed (agent).** If the two runs agree on fewer than 80% of the trial saves, if more than 20% get "no subject fits", or if one subject takes more than a third, the agent sharpens notes, merges or splits once. The list is then applied either way. The trial is a trigger for this round, not a measurement.
8. **Tag everything (agent, one pass, in batches).** Steps 5 and 6 apply to every save. Saves the two trial runs disagreed on are stored as unsure. Unsure tags are searchable but shown apart.
9. **Whole-catalog counts (code).** The largest subject's share, subjects with 0 or 1 save, and the no-fit and unsure shares. A largest share above about a quarter, or many near-empty subjects, triggers one new proposal at the next sync.
10. **Report (code).** One short digest of plain facts, never a task: subjects, saves tagged, no-fit, unsure, trial agreement or "single run", what changed, and the agent's cost where the agent reports it.
11. **Upkeep (after each sync).**
    - New saves are tagged the same way.
    - The agent groups wished-for subjects by meaning. A group on 3 or more saves (a setting) becomes a new subject, logged and undoable.
    - After a new subject, the no-fit and unsure saves are re-tagged, along with every save whose own text names the new subject or its variants.
    - Unsure saves are retried with the current list, at most twice.
    - A subject with no saves after two syncs is retired, logged.
12. **Optional second model.** When the person has two different agents, the second trial run may use the other one.

### Change 2: the MVP test moves from the user's check to known-answer test catalogs

The riskiest assumption is still R-001, that the agent tags well enough. Agreement between two runs shows consistency, not correctness, so correctness is measured once, before release, by the builder.

1. **A real-links catalog.** Public links that come with a human grouping, such as sections of curated "awesome" lists and questions from several Stack Exchange sites (cooking, travel, personal finance and others). It is used if a feasibility check shows it can be gathered for free and cleanly (Q11). Because its groups are noisy, its score is reported beside the others.
2. **Two synthetic catalogs** of about 150 saves each, one developer-heavy and one not, written by a different model family from the tagger. They are messy on purpose: overlapping subject pairs, misleading folder names, thin titles, dead-page stubs, and about 15% of saves that fit no planted subject.
3. **The owner's 48 repos with GitHub topics** are tagged with their topics hidden, then compared with the topic-to-subject mapping. The result is reported, not used as a pass rule.
4. **Agents tested:** Claude Code with the owner's usual model and with a weaker one (for example Haiku), and Codex or another agent if available (Q13).
5. **Scores per catalog:**
    - right, wrong and unsure, counted in both directions of the subject mapping, so over-broad and over-split lists both lose points;
    - "no subject fits" on the saves that fit nothing;
    - whether unsure saves are more often wrong than the rest;
    - the agent's tokens per 100 saves.
6. **Pass line:** on each synthetic catalog, at least 85% right, at most 10% wrong, at most 15% unsure, at least half of the fit-nothing saves marked "no subject fits", and unsure saves at least twice as likely to be wrong as other saves.
7. **Optional, one time only:** the owner, as the builder, marks 30 of her real saves right or wrong, to see whether the automatic signals point at the real mistakes. Users never do this.

The test catalogs and the scoring script form a new test harness. The owner approved it on 21 Dec 2026 (D-010), and it goes through /breakdown like any other work.

### Change 3: kind gets three more values and a fixed rule order

- **New values:**
    - `webpage`: an ordinary web page whose format no rule has identified yet. Not for a front page (`website`) or a page a rule knows.
    - `image`: a picture, photo, diagram or infographic, as a file or an image page. Not for a video or a document file.
    - `book`: a book or e-book, meaning its publisher, library or catalogue page, or the file. Not for an online shop's product page or a paper.
- **Changed scope notes:**
    - `other` now means "judged, and nothing fits", while a rule that is not sure uses `webpage`.
    - `tool` covers "pages of a software or online product", and physical goods go to `webpage`.
    - `audio` adds "a podcast show page", and `article` adds "an encyclopedia entry".
- **Folded in, not added:** podcast into `audio`, newsletter into `blog-post`, slides into `document`, thesis into `paper`.
- **Rule order:** the first sure answer wins, in this order:
    1. file type;
    2. known site;
    3. the page's own label;
    4. address shape;
    5. else `webpage`.
- **Reporting:** "format still unknown" is reported as `website`, `webpage` and `other` together. Only kinds that hold saves are shown. Genre (tutorial, review, opinion) stays out of kind.
- **Total:** 21 values.

### Change 4: the taxonomy gains facets and statuses

- **Reading status.** Three values, `to read`, `read` and `keep`, unset by default. The user sets it, or their agent sets it when asked.
- **Licence.** Each save keeps the exact licence its platform states, and gets a licence type from a fixed list of eight: permissive, copyleft, copyleft limited, public domain, non-commercial, other conditions, no licence, unknown. The types follow ScanCode LicenseDB's categories and are shown as a guide, not legal advice. GitHub's `NOASSERTION` maps to unknown, not to no licence.
- **Licence sources:**
    - GitHub, already stored;
    - YouTube's `status.license`, which pre-KOMPL already requests but does not store;
    - Hugging Face model and dataset cards;
    - arXiv.
- **Link status.** `broken` is set from dead links. The optional recheck adds `parked` and `taken_over`, which a later recheck can undo.
- **Folder label.** After tagging, a folder whose saves mostly share one subject is labelled with that subject, and its word becomes a candidate name. Other folders are labelled "mixed". This is judged by the folder's contents, never by its name (Q10 sets the share).
- **Same-as link.** Optional per subject: the matching Wikipedia or Wikidata entry.
- **Left out:** purpose or project (later, as its own short list), audience level, place and genre.

### Change 5: new saves arrive without exports

- **Reading sources.** A `sync` command reads the bookmark files of Chrome, Brave and Edge directly, Firefox from a copy that is checked for integrity and retried, and a drop folder for export files. Safari comes later.
- **When it runs.** The agent runs sync when the catalog is more than about 6 hours old.
- **X bookmarks** come only through a free route: the person runs the free twitter-web-exporter userscript now and then and drops its file into the folder. No paid API and no scraping (D-007).
- **Deleted bookmarks.** A bookmark deleted in the browser stays in the catalog, marked "missing since".
- **Moved bookmarks.** A moved bookmark keeps its folder history instead of overwriting its old folder.

### Change 6: gaps close on their own

- **When it runs.** Gap-filling runs after every ingest and sync, and on demand with a `fill-gaps` command (`--force` retries everything).
- **Reason classes.** Each partial reason is classed as fixable by a key, temporary or final.
- **Retries.** Temporary failures are retried after 1, 3, 7 and 30 days, then left alone. Each run fills at most 100 rows.
- **Never worse.** A retry never replaces a field with worse data.
- **Saved title.** The bookmark's own saved title is kept from now on, so a page that changes later can be noticed.
- **Optional recheck.** It flags dead, parked or taken-over sites, refreshes licences and follows repos that moved. On 21 Dec 2026, 2 of the owner's 11 repos stored without a licence showed MIT on GitHub, and 2 had moved.

### Change 7: pre-KOMPL works with any agent, for free

- **Install:** the command is published to npm and installed with one command.
- **Skill:** one Agent Skills folder, installed to `~/.agents/skills` and `~/.claude/skills`.
- **MCP:** an optional `pre-kompl mcp` server, for agents without a shell.
- **Wrappers:** a Claude Code plugin without its own `bin/` folder, and a pi package. Others only on request.
- **Catalog:** stays in `~/.pre-kompl`, outside any plugin folder.
- **SKOS export:** a small command exports the taxonomy as a SKOS file in the Turtle format (D-009).

### Requirement Changes

#### Amended requirements

An amended requirement changes only what it states, and the rest of the original requirement stands.

| ID | Amended requirement | Priority |
|---|---|---|
| FR-1 | Kind rules follow a fixed order: file type, known site, the page's own label, address shape, else `webpage` | P0 |
| FR-7 | A subject is either proposed (during a run) or set (by the agent or by the user). A subject set by the agent needs no approval. The agent never overrides a rename, merge or split the user made | P0 |
| FR-8 | Fixed-rule proposals group GitHub topics by case, plural, hyphen and underscore, and spacing, with no acronym table. Merges by meaning are the agent's work | P0 |
| FR-9 | The agent's proposals are applied after the automatic trial (FR-25 to FR-28), without the user's approval | P0 |
| FR-10 | The user may approve, rename, merge, split, reject or undo at any time through their agent; none of these is a required step | P0 |
| FR-17 | The skill teaches the method of Change 1, including the fresh second run and the quote rule | P0 |
| FR-21 | Bulk tagging waits for the two-run trial and at most one fix round (FR-25 to FR-28), not for a user's check | P0 |
| FR-22 | Reviewing tags by batch or by subject is optional; undoing a whole batch stays | P1 |

NFR-5 (the length of the user's first sitting) is withdrawn, because there is no sitting.

#### New requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-25 | pre-KOMPL gives the agent a trial sample of 30 saves, separate from the build sample and spread across folders and sources, and a different list order for each of two runs, which it records | P0 |
| FR-26 | pre-KOMPL accepts a subject for a save only with a quote that it finds in the save's own text (title, description, address, video tags); otherwise it records "no subject fits" with the agent's wished-for subject | P0 |
| FR-27 | pre-KOMPL stores a tag as "unsure" when the save's own text is very short, when its page is dead, parked or taken over, or when the two trial runs disagreed on it. Unsure tags are searchable and shown apart | P0 |
| FR-28 | pre-KOMPL allows one fix round when trial agreement is below 80%, no-fit is above 20%, or one subject takes more than a third of the trial, then allows bulk tagging. The three thresholds are settings | P0 |
| FR-29 | After tagging, pre-KOMPL reports the largest subject's share, near-empty subjects and the no-fit and unsure shares. A largest share above about a quarter, or many near-empty subjects, asks the agent for one new proposal at the next sync | P1 |
| FR-30 | After each run, pre-KOMPL writes a short digest of plain facts, never a task, including "single run" when the second run did not start fresh | P1 |
| FR-31 | After each sync, the agent tags new saves, groups wished-for subjects, adds a subject for a group on 3 or more saves (a setting), re-tags the saves it affects, retries unsure saves at most twice and retires subjects empty for two syncs. Every change is logged and undoable | P1 |
| FR-32 | The kind list has 21 values, adding `webpage`, `image` and `book`, with the scope notes of Change 3. "Format still unknown" is `website`, `webpage` and `other` together | P0 |
| FR-33 | A reading status facet with `to read`, `read` and `keep`, unset by default | P1 |
| FR-34 | A licence and a licence type (eight types, Change 4) from GitHub, YouTube, Hugging Face and arXiv, shown as a guide. `NOASSERTION` maps to unknown | P1 |
| FR-35 | Link status sets `broken` from dead links, and the optional recheck sets `parked` and `taken_over`, which a later recheck can undo | P1 |
| FR-36 | After tagging, each folder is labelled with its main subject or as "mixed", by its contents only | P2 |
| FR-37 | A subject may carry an optional same-as link to a Wikipedia or Wikidata entry | P2 |
| FR-38 | A `sync` command reads Chrome, Brave and Edge bookmark files, a checked copy of Firefox's, and a drop folder, and can run only when the catalog is older than a set age | P0 |
| FR-39 | A bookmark deleted in the browser stays in the catalog, marked "missing since"; a moved bookmark keeps its folder history | P1 |
| FR-40 | Files from the free X bookmark exporter, dropped in the folder, are ingested | P1 |
| FR-41 | Gap-filling runs after every ingest and sync and as a command, with reason classes, retries after 1, 3, 7 and 30 days, at most 100 rows a run, never worse data, and the saved title kept | P0 |
| FR-42 | An optional recheck flags dead, parked and taken-over sites, refreshes licences and follows moved repos | P1 |
| FR-43 | pre-KOMPL installs from npm, and its skill installs to `~/.agents/skills` and `~/.claude/skills` | P0 |
| FR-44 | An optional MCP server command | P1 |
| FR-45 | A Claude Code plugin without `bin/` and a pi package | P2 |
| FR-46 | The taxonomy can be exported as a SKOS file in Turtle | P2 |
| FR-47 | The MVP test harness of Change 2: the test catalogs, the scoring script and the pass line | P0 |

#### New non-functional requirements

| ID | Requirement | Priority |
|---|---|---|
| NFR-6 | No paid services or paid APIs (D-007) | P0 |
| NFR-7 | The person takes no required step for subjects, and every automatic change is logged and can be undone | P0 |
| NFR-8 | Everything works with any agent that can run a shell command; nothing requires Claude Code | P1 |
| NFR-9 | The agent's cost of a subject run stays small, measured as tokens per 100 saves in the MVP test (target in Q12) | P1 |

### User Journey Changes

- **UJ-1 (first subject list)** runs on its own: gather, propose, list rules, trial, at most one fix round, tag everything, digest. The user does nothing.
- **UJ-2 (new words arrive)** and **UJ-6 (tag the saves)** follow the upkeep of Change 1, step 11.
- **UJ-5 (undo)** works on any automatic change, not only the user's own.
- **UJ-7 (new: correct a subject).** The user tells their agent "rename X", "merge X and Y" or "undo the last change". The change is logged, and the agent never reverses it.
- **UJ-8 (new: saves arrive).** The user bookmarks as usual. Their agent runs sync when the catalog is a few hours old, and gap-filling follows.
- **UJ-9 (new: install in any agent).** One npm install and one skill folder, with an optional MCP server.

### Success Metric Changes

| Metric | Baseline | Target | Measurement | Status |
|---|---|---|---|---|
| MVP test on each synthetic catalog | none | At least 85% right, at most 10% wrong, at most 15% unsure, half the fit-nothing saves caught, unsure at least twice as likely to be wrong | Scoring script (FR-47) | Set |
| Real-links catalog and the owner's 48 repos | none | Reported beside the pass line | Scoring script | Directional |
| Agent tokens per 100 saves | none | [TBD, Q12] | Scoring script | Directional |
| New saves that need a manual export | Every one | None for Chrome, Brave, Edge, Firefox and the drop folder | Sync run | Set |
| Incomplete saves retried | 41 stuck for good | Every temporary failure retried on schedule | Status counts | Set |
| Kind values | 18 | 21, each with a "for" and a "not for" note | Code review | Set |
| Dead links shown as `broken` | 0 of 17 | 17 of 17 | Status counts | Set |

Withdrawn: "Wrong tags in the 30-save sample, before and after the description fixes" (no user check) and "Time for the first approval sitting" (no sitting).

### Scope Changes

- **In scope, added:** Changes 1 to 7 (FR-25 to FR-47, NFR-6 to NFR-9).
- **Deferred, added:**
    - Safari;
    - a purpose or project list;
    - wrappers for agents other than Claude Code and pi;
    - a fully automatic X import (no free route exists).
- **Non-goals, added:**
    - the person checking tags;
    - paid services and paid APIs;
    - scraping X.

### Review Of Past Decisions: Additions

| # | Past decision | Verdict | Why |
|---|---|---|---|
| 20 | The agent proposes and the person approves, with a 30-save check by the person (PRD G3, FR-9; Amendment 1) | **Reversed** | Too heavy for a quick, small tool (owner, 21 Dec 2026); replaced by code checks on every tag and a known-answer test before release |
| 21 | A small acronym table in FR-8 | **Wrong** | Research found no tool that ships one, and the thesaurus standard leaves such merges to the list's editor, here the agent |
| 22 | Licence is not a facet (research 05) | **Changed** | The owner wants to filter by what reuse is allowed; types make that possible without knowing licence names |
| 23 | `broken`, `region_locked` and `private` on the access list | **Half done** | Defined in code, never set; 17 dead links read `live` or `unknown` |
| 24 | Installed by cloning, taught only to Claude Code | **Out of date** | The audience uses several agents (D-006); Agent Skills is an open standard |

### New Risks

| ID | Risk | Confidence | Impact | Mitigation |
|---|---|---|---|---|
| RA-10 | Both trial runs make the same mistake, which no check on a real catalog can see | High | Wrong subjects at scale | The known-answer test (Change 2); unsure tags; undo |
| RA-11 | Agents rarely choose "none fits" from a list (research 07) | High | Forced, wrong subjects | The verified-quote rule, tested on the fit-nothing saves in Change 2 |
| RA-12 | The host cannot start a fresh context for the second run | Medium | Inflated agreement | "Single run" in the digest |
| RA-13 | AI-written test catalogs are cleaner than real saves | High | The test flatters the method | The real-links catalog beside them; a different model writes them |
| RA-14 | Reading Firefox's copy while it is open is unproven, and the Brave and Edge paths are only partly checked | Medium | Missed or broken syncs | Integrity check and retry; tests on each system |
| RA-15 | The X exporter's file may not pass today's parser | Medium | X saves fail | A short test with a tiny export, early |
| RA-16 | The native SQLite module may not install cleanly through npm, plugins and packages on Windows | Medium | Install fails | Tested in the packaging work |
| RA-17 | The agent's token cost lands on the person's plan | Medium | The tool feels expensive | Measured in the MVP test (NFR-9) |
| RA-18 | Licence types read as legal advice | Low | Misplaced trust | Shown as a guide; ScanCode says its categories "are not legally precise" |

### Open Questions: Changes

| ID | Question | Classification | Needed Before |
|---|---|---|---|
| Q3 (resolved) | 3 saves (D-004) | - | - |
| Q7 (resolved) | Replaced by the test catalogs of Change 2 | - | - |
| Q8 (resolved) | 50 saves (D-005) | - | - |
| Q10 (new) | The share of a folder's saves that makes it "mostly" one subject | Deferrable | /breakdown |
| Q11 (new) | Whether a real-links catalog can be gathered for free and cleanly, and from which lists and sites | Deferrable | The MVP test |
| Q12 (new) | A target for the agent's tokens per 100 saves | Deferrable | Week close |
| Q13 (new) | Which agents besides Claude Code are available for the MVP test | Deferrable | The MVP test |

### Unchanged

Everything else in the PRD and Amendment 1 stands. That includes:
- no LLM inside pre-KOMPL (NFR-1);
- backups before structure changes (NFR-2);
- never-drop (NFR-3);
- rules that work for any user (NFR-4);
- subject identifiers that never change after a rename;
- the change log.

### Source Notes

- Owner's decisions, 21 Dec 2026: D-006 (audience), D-007 (no paid services), D-008 (the six parts of the system proposal), D-009 (licence types and sources, SKOS export), D-010 (the subject method and its MVP test).
- Review pages: "pre-KOMPL system proposal" and "pre-KOMPL subject method".
- Subject method: `subject-method-v3.md`, which takes a fresh Fable 5.2 critique of v2 (`research/08-critique-subject-method-v2.md`).
- Research, taxonomy: `research/03-verification.md` to `research/08-critique-subject-method-v2.md`.
- Research, sync and gaps: `D:\prd-drafts\pre-kompl-sync\research\01` to `05`.
- Code read on 21 Dec 2026:
    - `src/types.ts` (access statuses);
    - `src/sources/youtube.ts` (requests `status`);
    - `src/sources/github.ts` (stores `license_spdx`);
    - `src/dedup.ts` and `src/sources/web.ts` (a moved bookmark overwrites its folder).
- GitHub API checks of 15 repos on 21 Dec 2026, for `NOASSERTION` and for repos stored without a licence.
- Catalog measurements from a read-only copy of the owner's catalog (394 saves).
