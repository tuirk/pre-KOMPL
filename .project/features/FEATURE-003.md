# Feature Delivery Record: FEATURE-003

## Identity and Scope Snapshot

Epic: EPIC-001 Kind tells the format
Feature: FEATURE-003 Keep page labels and read them in their place in the order
Type: Feature
Outcome: New web saves keep the page's own type labels, the label rules sit third in the fixed order, pages that label themselves scholarly articles are filed as papers, and a later change to label rules re-sorts saves from the stored labels without fetching again.
Traceability (prd_link): PRD FR-1, FR-3, FR-5; Tech notes "Kind rules"; Problem statement (ScholarlyArticle bug); Amendment 2 Change 3 (rule order)
Week / queue position: week-01, lane B position 3 of 3 (B3; lanes per D-011)
Feature branch: feature-FEATURE-003-page-labels (worktree D:/pre-kompl-wt/FEATURE-003; kept until week-close cleanup)
Weekly branch: week-01-subject-mvp
Status: closed
Research: local-only - the labels are the page's Open Graph type and JSON-LD types, which src/parsers/web-peek.ts already reads; their place in the order (third, after file type and known site) is fixed by Amendment 2 Change 3, and the label-to-kind mapping follows the scope notes in src/kinds.ts and the label slot FEATURE-002 left in src/kind-rules.ts; no current external API or standard could change the plan.
Implementation plan: .project/implementation-plan.md (planner run 01, Ready for builder); committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | A page that labels itself a scholarly article is filed as `paper`, not `article`, unless its file type or a known-site rule already gave a sure answer | smoke | passed | Builder run 02, S1 live: `osti.gov/biblio/1287750` and `ijcai.org/proceedings/2019/1` stored `["ScholarlyArticle"]` and are `paper` (address kind `webpage`). Known site wins: `dev.to/...event-loop-3dif` labelled DiscussionForumPosting stays `blog-post`; arXiv `paper` by known site. S2 (b): example.com given ScholarlyArticle+Article -> `webpage → paper`; (c) dev.to given the same stays `blog-post`; (d) python.org front page given SoftwareApplication stays `website`. Not live: nature.com, link.springer.com and biomedcentral redirect to an idp.nature.com sign-in page (3 KiB, no labels); peerj, elife, OUP, cureus, philpapers blocked; PLOS, MDPI, distill only og:type `article`; frontiersin, zenodo timed out. |
| AC-002 | Each new web save stores the page's own type labels, and a re-sort reads them, so a later change to label rules applies to existing saves without fetching again | smoke | passed | Builder run 02, S1: all 10 new web rows have non-null `page_labels` (example.com, blocked 404: `{"og_type":null,"json_ld_types":[]}`); `reclassify` right after ingest: scanned 10, "Nothing to reclassify". S2 on a copy, labels edited in place (no fetch): `reclassify` gave exactly `kind paper → webpage` 1 (osti, labels removed) and `kind webpage → paper` 1 (example.com), no status transitions. |
| AC-003 | Saves ingested before this change, which have no stored labels, keep the kind the other rules give them | smoke | passed | Builder run 02, S0 at 822e56c on a fresh real-catalog copy: reclassify scanned 394, updated 323; kinds repository 74, webpage 72, video 71, website 67, blog-post 26, paper 21, profile 10, model 9, forum-post 8, course 7, docs 7, tool 7, article 6, document 4, audio 3, social-post 1, video-playlist 1. S3 with new code on that copy: scanned 394, unchanged 394, "Nothing to reclassify"; web rows with `page_labels` 0; kind counts identical to S0. |

## Independent Review and Repair

Reviewer decision: pass with findings at week close (D-011; .project/weeks/week-01/runs/01-reviewer (lanes B and D), git-ignored; no blocker for this Feature; findings routed to FU-009, FU-023, FU-024, FU-025)
Feature close readiness: Ready on builder evidence; independent review deferred to week close (D-011)
Review findings: none yet (week close). Builder reviewer focus to carry: the label table and its no-answer list against the scope notes; the Product exclusion applied to og:type `book` as well as JSON-LD Book; the front-page and local-host guards in `labelKind`; the `mainEntity` recursion in web-peek `collectJsonLdTypes`; the shape checks in `pageLabelsFromPayload`; in `ingestOne` the kind is now worked out after the peek from the stored labels; dev.to pages carry DiscussionForumPosting, so forum-engine blogs without a known-site row would become `forum-post`; no schema, FTS or canonicalization change.
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution: carried to the week-close reviewer (D-011)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-003` prints these lines):
- .project/features/FEATURE-003/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-003/runs/02-builder/: ok; Build status: Complete (TASK-008, TASK-009; S0 to S3 and V1 passed; AC-001 live on OSTI and IJCAI)

## Branch and Close Evidence

Feature commit: 4120455 (feature-branch tip the squash absorbed)
Squash commit: 1a2ce52 on week-01-subject-mvp (post-commit note)
Squash content check: passed (`git diff --cached --quiet feature-FEATURE-003-page-labels -- . ":(exclude).project"` exit 0)
Full suite (once, at close): `npm run typecheck` exit 0 on the feature branch, 2026-12-22 (no automated suite exists; the week-close type-check still runs per D-011)
Lines added (product / verification / tooling): 131 / 10 / 0. Product: 103 TypeScript (src/kind-rules.ts +79 -6, src/sources/web.ts +10 -4, src/reclassify.ts +10 -6, src/parsers/web-peek.ts +4 -1) and 28 docs (docs/decisions/kind-rule-order.md +27 -3, README.md +1), from `git diff --numstat week-01-subject-mvp`. Verification: the 10-line git-ignored notes file test-fixtures/f003-labels/input/notes.txt. Over the plan's 80-110 estimate, mostly comments
Manual checks added (MT-...): none (every AC has smoke proof)
Skipped checks and reasons: independent reviewer and GitNexus detect_changes (week close, D-011); Firecrawl path (no key, D-007; it adds no labels); the NewsArticle, forum, social, APIReference, Course, Dataset, audio, video and profile label rows were not seen on live pages (covered by reading the table and by S2 on edited stored labels); live labels are a 2026-12-22 snapshot
Weekly branch: week-01-subject-mvp
Push result: skipped - no configured upstream (nothing is pushed before FU-001)
GitNexus diff impact: deferred to week close (D-011). Git-diff risk summary: src/kind-rules.ts gains `PageLabels`, `pageLabelsFromPayload`, an ordered 14-row label table and `labelKind` as step 3 of the pure `kindForWebSave` (still called only from ingestOne and currentKind); src/sources/web.ts `ingestOne` stores `page_labels` in source_payload_json and computes kind after the peek, with no new early return; src/reclassify.ts `currentKind` reads stored labels (no network); src/parsers/web-peek.ts follows `mainEntity`. No schema, FTS_SCHEMA_VERSION, canonicalization or search change
Roadmap/docs update: roadmap not needed (M1 advances; no milestone, direction or question changed); docs updated by the Feature (kind-rule-order.md step 3, accepted misfiles and the older-save note; README re-ingest bullet)
Continuity ledger pointers:
- Follow-ups (FU-...): FU-011 (new: scholarly labels rarely reach the rules), FU-010 (unchanged)
- Lessons (LL-...): none
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-001 (GitNexus keyword search off)
- Decisions (DEC-...): D-001, D-008, D-011
Closed at: 2026-12-22T12:28:53+03:00

## Checkpoint / Resume

Incomplete Tasks: none (TASK-008 and TASK-009 Complete in builder run 02)
Blockers: none
Known risks: page labels are weak signals, most pages say only "website", so they come third in the order; the smoke fetches live pages whose labels can change
Safe resume command: N/A - closed
