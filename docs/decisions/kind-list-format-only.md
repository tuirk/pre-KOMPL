# Decision: kind names the format, from one list of 21 values

**Status:** accepted (2026-12-21)  
**Supersedes:** the 14-value kind list in `src/types.ts`, which mixed format with source, access and ingest state

## What we did

A save's kind now answers only one question, "what format is this?". The list has 21 values in `src/kinds.ts`. Each value has a "for" note and a "not for" note, so the person, the agent and the code read the same boundaries. `pre-kompl kinds` prints the list, and `pre-kompl kinds --json` gives it to the agent.

The list is flat. Thesaurus guidance (ANSI/NISO Z39.19) treats lists under about 100 terms as flat, so there is no hierarchy.

### Removed values

| Value | Reason |
| --- | --- |
| `paywalled` | A paywall is an access state, not a format. It stays recorded in the access status and the partial reason, and the save now gets a format. |
| `gist-stub` | No save ever got it. Gists are refused at ingest and logged as errors (`src/orchestrator.ts`). |

### Renamed values

| Old | New | Reason |
| --- | --- | --- |
| `creator-page` | `profile` | The old name only fitted YouTube. A channel, a GitHub account and an X profile are the same format. |
| `github-creator-page` | `profile` | The name repeated the source facet. |
| `github-repo` | `repository` | The name repeated the source facet, so a GitLab repository could never share the kind. |
| `tweet` | `social-post` | The value repeated the source facet exactly, so a Bluesky or Mastodon post could never share it. |

### Added values

| Value | From | Reason |
| --- | --- | --- |
| `tool` | Amendment 1 | Product and app pages (sign-in, pricing, dashboards, downloads) are a format of their own. |
| `website` | Amendment 1 | A front page is a whole site. It is set by the shape of the address, so it can hold publications, shops and tools alike. This keeps `tool` from growing into the largest kind. |
| `model` | Amendment 1 | One AI model's page is not a repository or a paper. |
| `dataset` | Amendment 1 | One dataset's page is not a tool or a repository. |
| `course` | Amendment 1 | A course with lessons differs from a single tutorial (`docs`). |
| `document` | Amendment 1 | A file (PDF, slides, office file) when no other format is known. |
| `audio` | Amendment 1 | Podcasts and recordings had no home. |
| `webpage` | Amendment 2 | An ordinary page that no rule has identified yet, so `other` can mean "judged, and nothing fits". |
| `image` | Amendment 2 | Pictures, diagrams and infographics are a format the catalog holds. |
| `book` | Amendment 2 | A book's publisher, library or catalogue page, or the file. |

### Changed notes (Amendment 2)

- `other` now means "judged, and nothing above fits". A rule that is not sure uses `webpage`.
- `tool` covers pages of a software or online product. Physical goods go to `webpage`.
- `audio` adds a podcast show page.
- `article` adds an encyclopedia entry.

Some formats are folded into existing values instead of being added. A podcast goes into `audio`, a newsletter into `blog-post`, slides into `document` and a thesis into `paper`.

## How existing catalogs move

- `pre-kompl reclassify` renames old kinds on existing rows with no network call, and refreshes each changed row's search entry. A second run changes nothing.
- Old names still work as `--kind` search filters for one release. `--kind github-repo` and `--kind repository` find the same saves, before and after the re-sort. FU-010 removes the aliases later.
- `paywalled` and `gist-stub` get no alias, because they are removals. To find paywalled saves, use `--partial paywalled --status all`.
- Paywalled hosts, which are never fetched, get their kind from the kind rules like every web save, see [kind-rule-order.md](./kind-rule-order.md).

## What we did not do

- The rules that assign each value to web saves are in [kind-rule-order.md](./kind-rule-order.md).
- No schema change, search index version change or address rule change. Canonical addresses and save IDs stay the same.
- Genre (tutorial, review, opinion) stays out of kind.

## References

- PRD Amendment 1, Change 1 and FR-18 (`.project/prd.md`)
- PRD Amendment 2, Change 3 and FR-32 (`.project/prd.md`)
- Decisions D-001 and D-008 (`.project/decisions.md`)
- `src/kinds.ts` holds the list, the old-name map and the filter expansion
- `src/reclassify.ts` holds the rename on existing rows
