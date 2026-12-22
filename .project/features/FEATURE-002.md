# Feature Delivery Record: FEATURE-002

## Identity and Scope Snapshot

Epic: EPIC-001 Kind tells the format
Feature: FEATURE-002 Kind rules in a fixed order for web saves
Type: Feature
Outcome: Web saves get their kind from rules in a fixed order (file type, known site, the page's own label, address shape, else `webpage`), at ingest and by a re-sort without fetching again; `other` is kept for saves judged to fit no value, and the status command reports `website`, `webpage` and `other` together as the saves whose format is still unknown.
Traceability (prd_link): PRD FR-1, FR-2, FR-3, FR-5, FR-6; Amendment 1 Change 1 and Success Metric Changes; Amendment 2 Change 3, FR-1 (amended), FR-32; UJ-4
Week / queue position: week-01, lane B position 2 of 3 (B2; lanes per D-011)
Feature branch: feature-FEATURE-002-kind-rules (worktree D:/pre-kompl-wt/FEATURE-002; kept until week-close cleanup)
Weekly branch: week-01-subject-mvp
Status: closed
Research: local-only - the rule order and the formats each rule must reach are fixed by PRD Amendment 2 Change 3 and the scope notes FEATURE-001 shipped in src/kinds.ts; known sites are generic, well-known hosts recognised from the address alone, and no current external API or standard could change the plan.
Implementation plan: .project/implementation-plan.md (planner run 02, Ready for builder); committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | A re-sort files web saves as the scope notes say, with no network call, across the named host and page families | smoke | passed | Builder run 03, S1 on a fresh copy of the real catalog (test-fixtures/copy, PRE_KOMPL_DB and PRE_KOMPL_HOME under test-fixtures): reclassify scanned 394, unchanged 71, updated 323, no status transitions. Transitions: github-repo→repository 74, other→website 64, other→webpage 63, other→paper 20, other→blog-post 20, article→webpage 9, other→model 9, other→forum-post 8, other→tool 7, other→course 7, creator-page→profile 6, article→blog-post 6, other→docs 6, other→article 5, other→document 3, github-creator-page→profile 2, article→website 2, other→profile 2, article→audio 2, tweet→social-post 1, paywalled→website 1 (economist.com/), article→docs 1, article→document 1, paywalled→article 1 (wired.com/story/...), article→paper 1, other→video 1, other→audio 1. The 22 web `article` rows went to: blog-post 6 (4 substack /p/, developers.googleblog.com, electromaker.io/blog/), webpage 9 (decrypt.co, peterattiamd.com, qullamaggie.com, 2 freecodecamp.org/news, jbecker.dev, 2 lordfed.co.uk/p, operatorshandbook.com/archive), website 2 (merriam-webster.com/, traderxo.com/), audio 2 (darknetdiaries.com/episode/), docs 1 (docs.cloud.google.com), document 1 (drive.google.com/file), paper 1 (doi.org). Second reclassify: "Nothing to reclassify" (394 unchanged). FTS kind counts equal instances kind counts. Web list read against the scope notes: no sure-but-wrong kind found (all 19 doi.org + 1 SSRN + 1 arXiv html as paper, 9 Hugging Face models, HF /learn/ and Coursera /learn/ as course, reddit and Discourse /t/ as forum-post). V1 grep on src/kind-rules.ts and src/reclassify.ts printed nothing. |
| AC-002 | First sure answer wins (file type, known site, page label, address shape); else `webpage`; `document` only when no other format is known; `other` only for saves judged to fit nothing | smoke | passed | Builder run 03, S2 synthetic scratch catalog (test-fixtures/kind-rules, 29 addresses): all 29 got the planned kind. Order cases: arxiv.org/pdf/...pdf = paper (known site beats the document file), irs.gov/...fw4.pdf = document (no other format), standardebooks .epub = book and wikimedia .png = image (file type), python.org/ = website, example.com/some/page and the .invalid host = webpage, localhost:9/ = other. S1 left no `other` on the owner's catalog (no local hosts or archive files there). |
| AC-003 | Every kind value is assigned by at least one rule | smoke | passed | Builder run 03, S3: `kinds --json` lists 21 values. S2 gave 20 (paper, tool, blog-post, book, docs, image, webpage, article, audio, course, dataset, document, forum-post, model, other, profile, repository, social-post, video, website); S1 adds video-playlist (1 YouTube playlist). All 21 seen. |
| AC-004 | A web save ingested after the change gets the kind a re-sort would give, including unreadable and paywalled pages | smoke | passed | Builder run 03, S2: ingest 29 new, 17 ok, 12 partial (localhost:9 failed/other; .invalid failed/webpage; nytimes paywalled, access paywalled/article; arxiv pdf not_html/paper; wikimedia png not_html/image; irs pdf not_html/document; blocked: blogspot, medium, stackoverflow, example.com; no_og_tags: imgur, coursera). Reclassify right after: scanned 29, unchanged 29, "Nothing to reclassify" (no kind or status transition). |
| AC-005 | Status reports `website`, `webpage` and `other` together as "format still unknown", next to each kind's count, listing only kinds that hold saves | smoke | passed | Builder run 03, S1 status before re-sort: `Format still unknown: 216 of 394 (55%): website 0, webpage 0, other 216` under the old-name By kind list. After: 17 kinds listed, none empty (repository 74, webpage 72, video 71, website 67, blog-post 26, paper 21, profile 10, model 9, forum-post 8, course 7, docs 7, tool 7, article 6, document 4, audio 3, social-post 1, video-playlist 1) and `Format still unknown: 139 of 394 (35%): website 67, webpage 72, other 0`. S2 status: `Format still unknown: 4 of 29 (14%): website 1, webpage 2, other 1`. |
| AC-006 | A person sorting deeper pages from tool sites with the scope notes alone agrees with the rules | manual (week close) | manual_pending (MT-002) | Rule kinds from S1 for the manual-test entry (all ten are in the owner's catalog): cryptohopper.com/pricing tool; app.coderabbit.ai/login tool; hirensbootcd.org/download tool; apps.apple.com/us/app/tulabyte/id1566083358 tool; docs.yanda.io/trading-bot/how-to-use-crypto-bots docs; unsloth.ai/docs/models/gemma-4/train docs; 3commas.io/blog/binance-futures-trading-bot-by-3commas blog-post; cryptohopper.com/solutions/pro-traders webpage; trendspider.com/product/strategy-development-and-backtesting-tools webpage; pionex.com/offers webpage. Owner check pending (week close). |

## Independent Review and Repair

Reviewer decision: pass with findings at week close (D-011; .project/weeks/week-01/runs/01-reviewer (lanes B and D), git-ignored; no blocker for this Feature; findings routed to FU-009, FU-023, FU-024, FU-025)
Feature close readiness: Ready on builder evidence; independent review deferred to week close (D-011)
Review findings: none yet (week close). Builder reviewer focus to carry: src/kind-rules.ts host matching (explicit `x.com` exact vs `*.x.com` subdomain rows, a deviation from the plan's "exactly or as a subdomain" made for precision), the reserved first-segment sets (Hugging Face, code hosts, Medium, dev.to, vimeo, twitch, soundcloud), the `publisherPage` slug heuristic, and that every known host is a widely known platform (RA-1); the address-shape order and its "followed by more" checks; `ingestOne` no longer reads og_type / json_ld_types for kind (FEATURE-003 adds labels back); `currentKind` now covers every web row, so the first re-sort moves many saves; the status line arithmetic; the size overrun (448 product TypeScript lines against the plan's 300-350, mostly the known-site table).
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution: carried to the week-close reviewer (D-011)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-002` prints these lines):
- .project/features/FEATURE-002/runs/01-implementation-plan-creator/: failed; stopped by the orchestrator for the owner's usage limit (relaunch counts toward the cap of two)
- .project/features/FEATURE-002/runs/02-implementation-plan-creator/: ok; Plan status: Ready for builder (relaunch 1 of 2; branch fast-forwarded to 905a4e6 first)
- .project/features/FEATURE-002/runs/03-builder/: ok; Build status: Complete (TASK-005 to TASK-007; S0 to S3 and V1 passed)

## Branch and Close Evidence

Feature commit: 62152af (feature-branch tip the squash absorbed)
Squash commit: 822e56c on week-01-subject-mvp (post-commit note)
Squash content check: passed (`git diff --cached --quiet feature-FEATURE-002-kind-rules -- . ":(exclude).project"` exit 0)
Full suite (once, at close): `npm run typecheck` exit 0 on the feature branch, 2026-12-22 (no automated suite exists; the week-close type-check still runs per D-011)
Lines added (product / verification / tooling): 510 / 29 / 0. Product: 448 TypeScript (src/kind-rules.ts 421 new, src/reclassify.ts +15 -7, src/commands.ts +7, src/sources/web.ts +4 -21, src/cli.ts +1 -1) and 62 docs (docs/decisions/kind-rule-order.md 58 new, kind-list-format-only.md +2 -2, README.md +2 -2), from `git diff --numstat week-01-subject-mvp` plus the new files. Verification: the 29-line fixture test-fixtures/kind-rules/input/notes.txt (git-ignored, not committed). Over the plan's 300-350 TypeScript budget, mostly the known-site table and the precision sets
Manual checks added (MT-...): MT-002 (AC-006, sort ten tool-site pages at week close)
Skipped checks and reasons: independent reviewer and GitNexus detect_changes (week close, D-011); Firecrawl and API-key ingest paths (no keys by D-007); the S2 live fetches can vary run to run, which changes only ingest_status, never the kind
Weekly branch: week-01-subject-mvp
Push result: skipped - no configured upstream (nothing is pushed before FU-001)
GitNexus diff impact: deferred to week close (D-011). Git-diff risk summary: new pure module src/kind-rules.ts (`kindForWebSave({ url })`, no I/O); src/sources/web.ts `ingestOne` computes kind from it and no longer reads og:type / JSON-LD or `kindForPaywalledHost` (removed; its only callers were ingestOne and currentKind, per the planner's impact run and a grep); src/reclassify.ts `currentKind` uses it for every web row, with the existing single UPDATE and upsertInstanceFts on each changed row; src/commands.ts `cmdStatus` adds one plain-text line; src/cli.ts one help string. No schema, FTS_SCHEMA_VERSION, canonicalization or search-layer change; never-drop and status semantics unchanged (S1 had no status transition)
Roadmap/docs update: roadmap not needed (M1 advances; no milestone, direction or question changed); docs updated by the Feature (docs/decisions/kind-rule-order.md new; kind-list-format-only.md pointers; README status and reclassify rows)
Continuity ledger pointers:
- Follow-ups (FU-...): FU-010 (old kind names; unchanged)
- Lessons (LL-...): none
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-001 (GitNexus keyword search off)
- Decisions (DEC-...): D-001, D-008, D-011
Closed at: 2026-12-22T12:06:36+03:00

## Checkpoint / Resume

Incomplete Tasks: none (TASK-005 to TASK-007 Complete in builder run 03)
Blockers: none
Known risks: an address rule can misfile a save (RA-4); rules must stay generic (RA-1, NFR-4); `website` and `webpage` hide real formats (RA-8)
Safe resume command: N/A - closed
