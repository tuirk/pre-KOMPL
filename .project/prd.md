# PRD: pre-KOMPL taxonomy update (kind fix and subject list)

## Approval Status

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
