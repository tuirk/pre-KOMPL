# Feature Delivery Record: FEATURE-033

## Identity and Scope Snapshot

Epic: EPIC-008 Subject lists keep their shape
Feature: FEATURE-033 The easy ways out are closed
Type: Feature
Outcome: Catch-all subject names, placeholder wishes and weak quotes are refused when the agent or a run writes them, a failed quote is resent once and stored as unsure on the second failure, and dead pages no longer make a tag unsure.
Traceability (prd_link): Amendment 3 Change 3; FR-50; FR-26, FR-27 (amended); D-025 to D-028
Week / queue position: week-03, A2 (lane A: 032 -> 033)
Feature branch: feature-FEATURE-033-no-easy-ways-out (worktree D:/pre-kompl-wt/FEATURE-033)
Weekly branch: week-03-method-v4
Status: closed
Research: local-only - every fact the plan needs is in this repository, the PRD's Amendment 3, `.project/method-v4-plan.md` (written from fresh research on 2026-12-22) and the git-ignored run data; no current external API, library, vendor or price can change the plan
Implementation plan: committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | `propose`, `add-wished` and corrections asked by the agent or a run refuse a name made of catch-all words (`generic_name`), such as "Misc", "Other links" or "Personal admin", and accept "Household budgeting"; the same rename asked by the user is applied. | smoke | passed | Builder run 02 S1 and repair run 03 S1, S1c (catch-all names refused for agent and run, real names such as "General relativity" pass, the user rename applied) |
| AC-002 | A batch with a quote not found in the save's own text, or a quote of only stopwords and address parts, is refused with the save's fields and the longest matching words, and nothing is stored; when the same save fails again it is stored as unsure (`quote_failed`) under the named subject and shown apart in `search --subject`. | smoke | passed | Builder run 02 S2 (refused batch stores nothing; second failure stored unsure `quote_failed` under the subject; `search --subject` lists it under unsure) |
| AC-003 | A no-fit tag with a placeholder wish (unknown, none, n/a, other, general, misc, the save's own site, fewer than 3 letters) is refused once, then stored with no wish. | smoke | passed | Builder run 02 S3 ("Unknown", the save's own site and "ab" refused once, then stored with no wish) |
| AC-004 | A dead-link save with a found quote is stored with its subject, not unsure; thin text is still unsure; existing dead-page unsure tags are offered for retry by upkeep. | smoke | passed | Builder run 02 S4, S5 (dead-link save with a found quote stored with its subject; thin text still unsure; upkeep offers the 10 old dead-page tags for retry) |

## Independent Review and Repair

Reviewer decision: pass with findings - week-03 close reviewer run 02 (.project/weeks/week-03/runs/02-reviewer/, git-ignored); no required fix; week audit run 04 Ready with accepted risks
Feature close readiness: Ready by builder evidence (run 02 and repair run 03); independent review at week close (D-011)
Review findings: (1) should-fix: a short real wish such as "AI" was dropped as a placeholder - fixed by FEATURE-039 (D-039: kept on its save as a tag word); (2) nit: a thin save's placeholder wish cost a refused batch - fixed by FEATURE-039 note 3; (3) nit: quote strikes never expired - fixed by FEATURE-039 note 4 (60 minutes)
Automatic repair attempts: 1
Repair history: attempt 1 (run 03, orchestrator request): the name rule refused any name holding a catch-all word ("General relativity", "Random forests"); now refused only when every word is catch-all or weak or the last word is catch-all; review text prints "(no wish)" for a dropped wish
Reviewer-attention resolution: each focus item checked by reviewer run 02 (a refused batch stores only the strike key; never-drop; generic_name never for the user, retire or merge; dead pages leave unsure), with its own smoke on a copy of rerun2 dev-sonnet-3

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-033` prints these lines):
- .project/features/FEATURE-033/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-033/runs/02-builder/: ok; Build status: Complete
- .project/features/FEATURE-033/runs/03-builder-repair/: ok; Build status: Complete

## Build Evidence (builder run 02, 2026-12-23)

Fresh copies of the dev test catalogs in git-ignored test-fixtures/f033/ (seeds: week02-archive f012/a and rerun2 dev-sonnet-3), keys empty.
- S1 (AC-001): propose with "Misc reading", "Personal admin", "Other links", "Household budgeting" refused with exactly 3 `generic_name` problems; "Household budgeting" alone stored. Agent rename to "Misc" and agent split naming "Various tools" refused, nothing written; the same rename asked by the user applied. add-wished named "Other" refused; "Local news and weather" added.
- S2 (AC-002): a batch with a missing quote and a quote of only "com" refused with the save's fields and the longest matching words; tags and changes unchanged, only the strike key written. Resend stored both as unsure `quote_failed` under the named subject; `search --subject` lists them under unsure_items; strike key cleared.
- S3 (AC-003): wishes "Unknown", the save's own site and "ab" refused with `placeholder_wish`; resend stored them as no-fit with no wish (`dropped_wish` kept in the result); a real wish in the same batch passed.
- S4, S5 (AC-004): a dead-link save with a found quote stored with its subject (`unsure_reason` null); a thin dead-link save stays unsure (`thin_text`); upkeep reports `retag_offer: 11`, 10 of them old `dead_page` tags offered for retry.
- S6: typecheck exit 0. Product lines 259 / 37 removed (about 20 over the plan's 200 to 230, mostly comments and refusal text).
- Run 02 found the name rule too wide ("General relativity" refused); repair run 03 fixed it.

## Repair run 03

Request: AC-001 refused real interests ("General relativity") because any catch-all word anywhere refused a name.
Fix: `genericNameProblem` (src/subject-list.ts) now refuses a name only when every word is catch-all or weak, or when its last word is catch-all. The reason still names the word(s). The user exemption and every call site are unchanged. The `generic_name` sentence in docs/decisions/subject-design.md now states the rule. Optional fix done: `subjects review --batch` prints `no subject fits (no wish)` for a no-fit without a wish (one expression in `cmdSubjectsReview`).
Proof (fresh copies in test-fixtures/f033/r03, same seeds as run 02, keys empty):
- S1 on s1f: "Misc reading", "Personal admin", "Other links" refused with `generic_name` (reason `every word is catch-all or weak: ...`); "Household budgeting" has no problem. Exit 1, nothing stored.
- S1c on s1f: a list with "General relativity", "Random forests", "Generic programming", "Household stuff", "Machine learning misc", "Household budgeting" got exactly two `generic_name` problems: "Household stuff" (`"stuff"`) and "Machine learning misc" (`"misc"`). The same list without those two stored (`stored:true`, `reproposal:true`, 4 subjects, size warning only).
- S1 on s1r: agent rename to "Misc" refused with `generic_name` (`"misc"`), changes stayed at 4; the user rename was applied as #5.
- Review text on a copy of the run-02 s2 catalog: the dropped placeholder wishes print `no subject fits (no wish)`; "Board games" still prints `wish "Board games"`.
- `npm run typecheck` exit 0.

## Branch and Close Evidence

Feature commit: bb2f3d4 (feature-FEATURE-033-no-easy-ways-out tip: run 02 and repair run 03 work, then the weekly tip 8738897 merged in keeping this Feature's plan; S1c re-run on the merged code)
Squash commit: 394c753 on week-03-method-v4 (post-commit note)
Squash content check: passed
Full suite (once, at close): `npx tsc --noEmit` (npm run typecheck) exit 0 on the feature branch after the weekly merge
Lines added (product / verification / tooling): 262 / 3 / 0 (removed 38): subject-tagging 138, subject-checks 65, subject-list 42, subject-corrections 10, subject-trial 2, docs 6; harness/test-catalog.ts comment only
Manual checks added (MT-...): none
Skipped checks and reasons: the trial's dead-page change type-checked only (shared rule, information-only figure); "n/a" and "video unknown" share the tested list; add-wished and split not re-run after the repair (same function); reviewer and detect_changes at week close (D-011)
Weekly branch: week-03-method-v4
Push result: skipped - no configured upstream (no push without the owner's go, FU-001)
GitNexus diff impact: week level at the week-03 close: auditor run 04 detect_changes main..afaaca8 (519 symbols, 47 files, critical by reach; every affected process in the subject commands and the harness, none in ingest, search, openDb, rebuild-fts or the sources). Git-diff risk summary: cmdSubjectsTag (LOW upstream) gains the strike logic and new refusals; thinEvidence (shared with the trial) loses the dead-page rule (D-025); parseAndCheck, applyOne and addSubjects gain the name check for non-user requests only; no schema step
Roadmap/docs update: roadmap not needed (M7 unchanged); docs/decisions/subject-design.md updated; the skill's lists wait for FEATURE-011 (FU-060)
Continuity ledger pointers:
- Follow-ups (FU-...): FU-060 (skill lists, for FEATURE-011); FU-061 new (name rule edge cases); FU-051 stays open
- Lessons (LL-...): none
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-001 (keyword search off)
- Decisions (DEC-...): D-025 to D-028 built
Closed at: 2026-12-23T01:09:00+03:00

## Checkpoint / Resume

Incomplete Tasks: none
Blockers: none
Known risks: FU-061 (word lists); a resend doubles the cost of a refused batch; strikes are per save, not per subject
Safe resume command: N/A - closed
