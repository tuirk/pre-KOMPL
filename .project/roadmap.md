# Roadmap

## Product Direction

North star: a pre-KOMPL user knows each save's format and finds saves by subject, whichever words a page, a repo owner or an old bookmark folder used. New saves arrive and gaps close on their own, and the subject list is built and kept by the user's agent with no step from the user, who can still correct it at any time (PRD Goals G1 to G4, Amendments 1 and 2).
Current MVP: the subject run tested on known-answer catalogs (a thin vertical through the real product), re-selected 2026-12-21 21:40 after Amendment 2. It replaces the selection of 19:40 (FEATURE-004 to FEATURE-007, the user's checked 30-save sample).
MVP status: validated (2026-12-22, the owner's verdict at week-01 close, D-017; evidence: FEATURE-016 MVP Record)
MVP Feature IDs: FEATURE-004, FEATURE-005, FEATURE-007, FEATURE-008, FEATURE-015, FEATURE-014, FEATURE-016
MVP hypothesis: an agent following only the pre-KOMPL skill builds a list, runs the two-run trial and tags a whole catalog under the code checks well enough that, with the owner's usual model, each of two messy synthetic catalogs written by Gemini reaches at least 85% right, at most 10% wrong and at most 15% unsure, catches at least half the fit-nothing saves, and has unsure saves at least twice as likely to be wrong as the rest (R-001).
MVP success / failure evidence: success = the scorer's MVP record shows the usual model meeting every line on both synthetic catalogs, with Haiku, Gemini CLI, the silver check and tokens per 100 saves reported beside it; failure = any line missed on either catalog after the one fix round. Early read before the build: the FU-003 dry run by hand on a small Gemini-written known-answer catalog (D-012).
Current release target: the taxonomy update as one release of the public tool; version number open (PRD Q6)
Primary user/value: any pre-KOMPL user, one person working with an AI agent, mainly people with technical tendencies, vibe coders included (D-006); they get honest formats, subjects with no curation work, and a catalog that stays current, for free with any agent (D-007)

## Milestones

| ID | Milestone | Goal | PRD Link | Success Evidence | Status |
| --- | --- | --- | --- | --- | --- |
| M1 | Format-only kinds | Kind answers only "what format is this?", rules decide in a fixed order, and unknown formats are counted honestly | PRD FR-1 to FR-6; Amendment 1 FR-18; Amendment 2 Change 3, FR-32 | 21 of 21 values with "for" and "not for" notes; values no rule assigns: 0; "format still unknown" (`website`, `webpage`, `other`) reported against the 216 of 394 baseline | Done (week 01: FEATURE-001 to 003; MT-001, MT-002 carried) |
| M2 | Subjects set by the agent, proven (current milestone, holds the MVP) | The agent builds, checks and applies the list with no user step, and the known-answer test shows it tags well enough | Amendment 2 Change 1 steps 1 to 8, Change 2, FR-25 to FR-28, FR-47 | Pass line met on both synthetic catalogs; real-links score and silver check reported beside it; tokens per 100 saves recorded | Done (week 01; MVP validated by the owner, D-017; real-links score not run, Cursor rows FU-022) |
| M3 | Subjects stay current and searchable | Search by subject, corrections on request, digest and upkeep after each sync | PRD FR-10 to FR-16; Amendment 2 Change 1 steps 9 to 11, FR-29 to FR-31 | A search for "agents" finds every spelling and tagged save; every automatic change logged and undoable; subjects empty for two syncs retired | Planned |
| M4 | Saves arrive and stay complete | New bookmarks without exports; nothing deleted or moved is lost; incomplete saves retried on their own | Amendment 2 Change 5 and 6, FR-35, FR-38 to FR-42 | No manual export for Chrome, Brave, Edge, Firefox and the drop folder; every temporary failure retried on schedule; 17 of 17 dead links shown as `broken` | Planned |
| M5 | More ways to filter | Reading status, licence types, folder labels and a SKOS export | Amendment 2 Change 4, FR-33 to FR-37, FR-46 | Each facet filters search and is counted in status; the SKOS file passes the integrity checks | Planned |
| M6 | Any agent, for free | One npm install, one skill folder, optional MCP, a Claude Code plugin and a pi package, and docs that match | Amendment 2 Change 7, FR-17, FR-43 to FR-45, NFR-8 | Install runs on Windows and Linux; every skill and README command runs as written | In progress (npm install and the one skill folder done in FEATURE-028; MCP, plugin, pi package and docs later) |

## Now / Next / Later

### Now

- Week 01 closed 2026-12-22: M1 and M2 done, the MVP validated by the owner (D-017); the week is squash-merged into main locally (no push, FU-001, FU-025).
- Next: /week-start for week 02, with M3 (search by subject, corrections on request, digest, upkeep) first; carried hand checks MT-001 to MT-004, MT-006 and MT-007.

### Next

- M3 (search by subject, corrections, digest, upkeep), then M4 (sync and gap-filling); the MVP passed (D-017).

### Later

- M5 facets and the SKOS export, M6 wrappers and the final docs.
- Safari bookmarks.
- A purpose or project list, as its own short list.
- Wrappers for agents other than Claude Code and pi, on request.
- YouTube video tags as automatic mappings, X hashtags and YouTube channel topics.

## Out Of Scope

- Rewriting the user's browser folders or anyone's GitHub topics.
- Folder words mapping saves to subjects by themselves (Amendment 1).
- Any LLM, embedding or API-key dependency inside pre-KOMPL.
- One shared subject list for all users.
- Broader/narrower hierarchy and related terms.
- Cross-source creator identity and Work grouping.
- The person checking tags, paid services and paid APIs, scraping X, and a fully automatic X import (Amendment 2).
- Audience level, place and genre as facets.

## Open Product Questions

| ID | Question | Source | Owner | Status |
| --- | --- | --- | --- | --- |
| Q1 | Names and scope notes of the new kind values | PRD Q1 | Tuana | Resolved 2026-12-21 by PRD Amendments 1 and 2 (D-001) |
| Q2 | Target share of saves whose format is still unknown (`website`, `webpage` and `other`) | PRD Q2, Amendments 1 and 2 | Tuana | Open, before week close |
| Q3 | How many saves a GitHub topic group needs | PRD Q3 | Tuana | Resolved 2026-12-21: 3 saves, as a setting (D-004) |
| Q4 | When new words and saves are reviewed | PRD Q4 | Tuana | Resolved 2026-12-21: after each import (D-002); Amendment 2 makes it the agent's upkeep after each sync |
| Q5 | Coverage targets and the sitting time | PRD Q5 | Tuana | Withdrawn by Amendment 2 (no sitting; NFR-5 withdrawn); accuracy is set by the MVP pass line |
| Q6 | Updating the public articles after release, and the version number | PRD Q6 | Tuana | Open, at release |
| Q7 | A second catalog sample for RA-1 | PRD Q7 | Tuana | Resolved by Amendment 2: replaced by the test catalogs of Change 2 |
| Q8 | Size of the build sample | Amendment 1 Q8 | Tuana | Resolved 2026-12-21: 50 saves, as a setting (D-005) |
| Q9 | Target share of saves with no subject after tagging | Amendment 1 Q9 | Tuana | Open, before week close |
| Q10 | The share of a folder's saves that makes it "mostly" one subject | Amendment 2 Q10 | Tuana | Open; holds FEATURE-020 (P2) in Backlog |
| Q11 | Whether a real-links catalog can be gathered for free and cleanly, and from which lists and sites | Amendment 2 Q11 | Tuana, with Claude | Open; holds FEATURE-017 in Backlog until a feasibility check |
| Q12 | A target for the agent's tokens per 100 saves | Amendment 2 Q12 | Tuana | Open, before week close |
| Q13 | Which agents besides Claude Code are available for the MVP test, and which model family other than Claude writes the synthetic catalogs at no paid cost | Amendment 2 Q13, widened at /breakdown 2026-12-21 | Tuana | Resolved 2026-12-21: Gemini CLI on its free tier writes the catalogs and runs as the third agent; Haiku is the weaker Claude model (D-012). The free tier is checked before install |
| Q14 | Does the pass line apply to every agent tested, or to the owner's usual model only? | /mvp-slice 2026-12-21 | Tuana | Open, before the MVP record is judged. Working default: the usual model must pass; Haiku and Gemini are reported, and a model that fails becomes a stated minimum in the skill |

## Latest Roadmap Update

Date: 2026-12-21 (21:40)
Changed: MVP re-selected (FEATURE-004, 005, 007, 008, 015, 014, 016) with a restated hypothesis and evidence; Q13 resolved (Gemini CLI, D-012); Q14 added; Now updated
Reason: /mvp-slice after the Amendment 2 refinement
Source: `.project/tasks.yml`, `.project/health.md`, owner's answers 2026-12-21

Earlier update, 2026-12-21 (21:27):
Changed: backlog refined for PRD Amendment 2 (subjects without the user, known-answer MVP test, 21 kinds, facets, sync, gap-filling, any agent); milestones M2 to M6 rewritten; MVP marked for re-selection; Q5 withdrawn, Q7 resolved, Q10 to Q13 added (Q13 widened to the catalog writer)
Reason: /breakdown, after the owner approved Amendment 2 (2026-12-21 21:08 +03:00)
Source: `.project/prd.md` (approved 2026-12-21 16:35 +03:00; Amendment 1 approved 19:19, Amendment 2 approved 21:08)

Earlier updates, 2026-12-21: MVP selected (FEATURE-004 to FEATURE-007) at 19:40 by /mvp-slice; milestones M1 to M3 after Amendment 1 by /breakdown.
