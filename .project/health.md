# Project Health

## Project-Killing Risks

| ID | Risk | Category | Likelihood | Impact | Evidence | Mitigation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-001 | An agent following only the skill cannot tag a catalog well enough with no person checking, so subjects are wrong or missing for the 346 of 394 saves (88%) without GitHub topics (PRD RA-6, RA-9; Amendment 2 RA-10, RA-11) | Product / AI judgement | Medium | High: most of EPIC-002 and EPIC-003 loses its point | None yet. Research 07: agents rarely say "none fits", and their stated confidence barely predicts mistakes | MVP (re-selected 2026-12-21): FEATURE-004, 005, 007, 008, 015, 014 and 016, scored on two known-answer synthetic catalogs against the pass line (at least 85% right, at most 10% wrong, at most 15% unsure, half the fit-nothing saves caught, unsure at least twice as likely to be wrong). Early read before the build: the FU-003 dry run by hand on a small known-answer catalog written by Gemini (D-012) | Tuana, with Claude | Reduced: the MVP passed on the owner's verdict (D-017; usual model 88.0% and 84.0% right); still open for weaker models (Haiku about 49%, FU-021) and for Cursor and real links (FU-022); the week-01 runs used a skill whose frontmatter did not parse, so it had no description (LL-001, fixed in FEATURE-030), and the Haiku figure may understate the fixed skill; 2026-12-22 reruns with the fixed skill (4 runs per model on both catalogs): Sonnet 86.2% / 82.5% right (1 of 8 runs passes), Opus 78.7% / 84.8% (0 of 8), Haiku about 51%; 81% of wrong saves are list shape (splits, merges, subjects for fits-nothing saves), not tagging (FU-040); PRD Amendment 3 (method v4) is the mitigation for week 03; week-03 (method v4): FEATURE-036 stage 2 (12 runs, Sonnet and Opus) and FEATURE-039 (6 Sonnet runs) met the fair pass line, with no subject below the floor, no catch-all name and every count in band; misses: one fair-wrong run in FEATURE-036 (gone in FEATURE-039) and Sonnet's tokens on the developer catalog (accepted, D-041, FU-065); still open: a real catalog (MT-014, RA-19) and Opus after FEATURE-039's skill lines |
| R-002 | The approval sitting feels too heavy to keep the list alive (PRD RA-5) | Product / workflow | Medium | Medium | The owner judged it too heavy (21 Dec 2026) | Retired 2026-12-21: PRD Amendment 2 removes the sitting and every user step | Tuana | Retired |
| R-003 | Upgrading an existing catalog loses or damages data (PRD NFR-2) | Data | Low | High | Migration pattern exists for the search index | Backup before any structure change; smoke runs on catalog copies only (FEATURE-004 AC-001); later upgrade steps reuse it | Builder | Mitigated in code: the backup-first upgrade was proven on catalog copies (FEATURE-004, week-01 audit); the owner's first real upgrade is MT-006 |
| R-004 | Renamed kind values break existing users' and agents' filters (PRD RA-7) | Compatibility | Medium | Low | None yet | Old names as filter aliases for one release (FEATURE-001 AC-005) | Builder | Open |

## Active Feature Risks

| Feature | Risk | Trigger | Escape hatch | Status |
| --- | --- | --- | --- | --- |
| FEATURE-005 | A list built from a 50-save build sample misses themes, so many saves get "no subject fits" and the MVP fails for the wrong reason | High no-fit share in the trial or the scores | One fix round (FEATURE-007); a larger build sample (the D-005 setting) before judging | Open |
| FEATURE-007 | Both trial runs make the same mistake, which the trial cannot see (RA-10) | Scores fall below the pass line while trial agreement is high | The known-answer scores decide, not agreement; unsure tags and undo | Open |
| FEATURE-014 | A weaker model skips steps the skill names | The Haiku run stops early or skips the fresh second run | Fix the skill and rerun; if the weaker model still fails, the skill names a minimum model | Open |
| FEATURE-016 | AI-written catalogs are cleaner than real saves and flatter the method (RA-13) | Scores pass easily while the dry run on real saves looked weak | Gemini writes the catalogs, not Claude; messiness is planted on purpose; the silver check and, if feasible, the real-links catalog sit beside them | Open |
| FEATURE-016 | The runs cost more tokens than a person will accept (RA-17) | Tokens per 100 saves far above the Q12 target | Report the cost; cheaper steps or a weaker default model before release | Open |

## Quality Signals

| Signal | Status | Evidence | Last checked |
| --- | --- | --- | --- |
| Feature verification | Passing | Week 03: nine Features closed on builder smoke; three week reviewers and FEATURE-039's reviewer pass with findings, none blocking; auditor Ready with accepted risks | 2026-12-24 |
| GitNexus/repository impact | Index refreshed at 3a2d1e3 (QUIRK-001) | Auditor `detect_changes` main..afaaca8: 519 symbols, 47 files, 133 processes, critical by reach, all in the subject commands and the harness | 2026-12-24 |
| Manual test | Pending | MT-001, MT-002, MT-006 to MT-015 pending (MT-014 needs her go); MT-003 and MT-004 dropped; MT-005 passed | 2026-12-24 |
| Security/no-secrets | Clean | Week-03 diff: no .env, .db, test-fixtures, keys or personal paths in tracked code or docs; no dependency changed (auditor); the owner's name in .project records is FU-025 | 2026-12-24 |
| CI | None configured | The repository has no CI; type-check and smoke runs per quality-policy.md, with the reviewer and impact check weekly (D-011) | 2026-12-21 |

## Blockers

| ID | Blocker | Feature | Owner | Since | Next action | Status |
| --- | --- | --- | --- | --- | --- | --- |

## Latest Health Update

Date: 2026-12-24 18:29
Changed: week-03 close: R-001's evidence updated with method v4's measured runs (FEATURE-036, FEATURE-039); the developer-catalog Sonnet token miss accepted (D-041); quality signals refreshed; new follow-ups FU-057 to FU-067, QUIRK-005, LL-003
Source: .project/week-close.md, .project/features/FEATURE-036.md, FEATURE-039.md

Earlier: 2026-12-22 (late) /breakdown and /mvp-slice for Amendment 3; 2026-12-22 week-02 close; 2026-12-21 R-001 to R-004 recorded
