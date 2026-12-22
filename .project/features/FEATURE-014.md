# Feature Delivery Record: FEATURE-014

## Identity and Scope Snapshot

Epic: EPIC-002 The agent builds the subject list, and the user can always correct it
Feature: FEATURE-014 The skill teaches the subject run
Type: Feature
Outcome: The pre-KOMPL skill walks any agent through the subject run step by step (gather, summaries, proposal and merge passes, the two-run trial with a fresh second run, quotes, at most one fix round, tagging in batches, and corrections in plain words), using only commands that exist and no one user's words.
Traceability (prd_link): Amendment 2 Change 1, FR-17 (amended), NFR-4, NFR-8; RA-12
Week / queue position: week-01, lane A position 6 of 7 (A6, MVP; lanes per D-011)
Feature branch: feature-FEATURE-014-skill-run (worktree D:/pre-kompl-wt/FEATURE-014; kept until week-close cleanup)
Weekly branch: week-01-subject-mvp
Status: closed
Research: local-only - the skill teaches commands that exist in this repository (FEATURE-004 to 008), checked by running them on catalog copies; the skill folder format was settled by FEATURE-028 (one folder installed into ~/.agents/skills and ~/.claude/skills); the fresh-agent check runs the locally installed Claude Code CLI; no current external fact could change the plan.
Implementation plan: .project/implementation-plan.md (planner run 01, Ready for builder); committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | Every command the skill shows for the subject run runs as written on a catalog copy and returns what the skill says it returns | smoke | passed | S1 in Builder Evidence (run 02) |
| AC-002 | A fresh agent session given only the skill and a small test catalog completes the run from the gather to the last batch, and its transcript shows no step the skill does not name | smoke | passed | S2 in Builder Evidence (run 02) |
| AC-003 | The skill tells the agent to start the second trial run in a fresh context (a subagent or a new session), to report "single run" when it cannot, and never to reverse a change the user asked for | smoke | passed | S3 in Builder Evidence (run 02) |
| AC-004 | The skill contains none of one user's own folder names or topics | smoke | passed | S4 in Builder Evidence (run 02) |
| AC-005 | A person with technical tendencies can read the skill's subject-run part and see what the agent will do and what it never does | manual | manual_pending | MT-004 (owner, week close) |

## Builder Evidence (run 02)

Copies: A = a fresh copy of the owner's catalog (all three files) in `test-fixtures/f014/ac001/` (394 saves, with GitHub topics; first open upgraded it to v1 with its backup beside the copy); B = the FU-003 pair loaded by `harness/known-answer.ts load` into `test-fixtures/f014/ac001b/` (60 saves, no topics). Every command ran through the scratch shim with `PRE_KOMPL_DB`/`PRE_KOMPL_HOME` forced onto the copy; inputs were mechanical (generic subject names, a title word as the quote).

### S1 (AC-001): every command the skill shows, run as written

| Command as the skill writes it | Copy | Exit | Key fields seen | Matches the skill |
| --- | --- | --- | --- | --- |
| `pre-kompl status` (Subject tags section) | A, B | 0 | heading `no list yet` / `list proposed, 3 subjects` / `list set, 4 subjects`; four counts adding up to every save | yes |
| `pre-kompl subjects gather --json` | A, B | 0 | `min_saves`, `catalog`, `topic_groups` (`key`, `label`, `saves`, `variants`), `ungrouped_topic_words`, `clues` (4 lists); B: 0 topic groups | yes |
| `pre-kompl subjects sample --json` (twice) | A, B | 0 | `sample_id`, `size` 50, `candidates`, `summaries_in`, `saves` with the 12 listed fields; second call printed the same `sample_id` | yes |
| `pre-kompl subjects sample --size 10 --json` with a sample stored | A | 1 | plain stderr message, no JSON (documented exception) | yes |
| `pre-kompl subjects summaries <file> --json` (two parts) and `summaries - --json` (stdin) | A, B | 0 | `stored`, `summaries_in`, `size`, `missing` (25 then 0) | yes |
| `summaries` with a bad id and a line break | A | 1 | `{ "stored": 0, "problems": [ not_in_sample, line_break ] }` | yes |
| `pre-kompl subjects propose <file> --json` before summaries | A | 1 | `{ "stored": false, problems: [ summaries_missing ] }` | yes |
| `propose` missing `not_for` and with an unknown variant (refusal 1) | A | 1 | `{ "stored": false, problems: [ missing_not_for_note, unknown_topic_word ] }`, every problem listed | yes |
| `pre-kompl subjects propose <file> --json` (3 subjects, one holding a real topic-group key) | A, B | 0 | `stored`, `subjects`, `kept`, `new`, `dropped`, `retired`, `fix_round` false, `warnings` (size warning, list stored) | yes |
| `pre-kompl subjects list --json` | A | 0 | `{ subjects: [ id, name, state, origin, for, not_for, topic_groups [label, variants], created_at, updated_at ] }` | yes |
| `pre-kompl subjects tag <file> --json` before the trial / after the draw (refusal 3) | A | 1 | `{ "stored": false }` with `no_trial`, then `trial_not_complete` | yes |
| `pre-kompl subjects trial --json` with no proposed list | B | 1 | plain stderr message (documented exception) | yes |
| `pre-kompl subjects trial --run 1 --json` | A, B | 0 | draws the trial; `size` 30 (B: 10 plus the stderr note), `state` waiting_for_runs, `figures` null, `runs` holds run 1 only with `list_order` (id, name, for, not_for) | yes |
| `pre-kompl subjects trial-tags <file> --json` run 1 | A, B | 0 | `stored`, `run`, `tags`, `subject`, `no_fit`, `unsure`, `results` (11 fields), `trial` {state, figures null, crossed null} | yes |
| `pre-kompl subjects trial --run 2 --json` | A | 0 | `runs` holds run 2 only, `tags_in` 0; no run 1 tags, summaries null | yes |
| `trial-tags` run 2 without `fresh_context` (refusal 2) | A | 1 | `{ "stored": false, problems: [ not_fresh ] }` | yes |
| `trial-tags` run 2 with `"fresh_context": true` | A | 0 | completing run: `trial.state` fix_round_allowed, `figures`, `crossed` [largest_share] | yes |
| `pre-kompl subjects trial --json` | A | 0 | `state`, both runs' `fresh_context` and `tags_in`, `figures` | yes |
| `pre-kompl subjects queue --json` in the open fix round | A | 1 | `{ "shown": false, problems: [ list_not_set ] }` | yes |
| `propose` in the fix round, then again | A | 0, 1 | `fix_round` true, `kept` 3, `new` 1; then `fix_round_used` | yes |
| `pre-kompl subjects set --json`, then again | A | 0, 1 | `set`, `subjects`, `retired`, `trial` {state list_set, figures}; then `list_is_set` | yes |
| `pre-kompl subjects single-run --json`, then again | B | 0, 1 | `recorded`, `single_run` true, `figures.agreement` null, plain output "Agreement: not measured (single run)"; then `trial_complete` | yes |
| `pre-kompl subjects set --json` keeping the list after a single run | B | 0 | `set` true, `trial.figures.single_run` true | yes |
| `pre-kompl subjects queue --json` and `--limit 5` | A, B | 0 | `list_state` set, `remaining`, `shown`, `limit`, `subjects`, `saves` (10 fields); trial saves back in the queue (B: 60) | yes |
| `pre-kompl subjects tag <file> --json` (3 saves on A, 50 on B) | A, B | 0 | `stored`, `batch`, `tags`, `subject`, `no_fit`, `unsure`, `results`, `remaining`; B: `dead_page` unsure seen | yes |
| `tag` resent / a covered GitHub save | A | 1 | `already_tagged` ×3 / `covered_by_topic` | yes |
| `pre-kompl subjects review --json`, `--batch <id>`, `--subject <name>`, both flags | A | 0, 0, 0, 1 | `batches`, `subjects`, `counts`; `batch`, `tags`; `subject`, `sure`, `unsure`; `{ "shown": false }` bad_shape | yes |
| `pre-kompl subjects undo-batch <batch-id> --json`, then again | A | 0, 1 | `undone`, `batch`, `tags_removed` 3, `remaining` back to 380; then `{ "undone": false }` batch_already_undone | yes |
| `pre-kompl subjects tag --help` | A | 0 | usage line and flags | yes |

No mismatch needed a skill change except one wording change (trial-tags `results` "has, among other fields"). No product bug; no `src/` change.

### S3 (AC-003): the three instructions

- Fresh context: `skills/pre-kompl-search/SKILL.md:218` (step 6: "Start a fresh context: a subagent if your agent can start one, or a new session of your agent started from the shell"; the brief only; the fresh context sends run 2 itself).
- Single run: `SKILL.md:218` ("If you cannot start a fresh context, run `pre-kompl subjects single-run --json` and tell the user \"single run\""), also `subject-run.md:139` and `:149`.
- Never reverse: `SKILL.md:242` ("never reverse a change the user asked for in this session") and `:248` (never-do list).

### S4 (AC-004): none of the author's words

- Lists (git-ignored `test-fixtures/f014/ac004/`): the owner's folder segments and their words plus every GitHub topic word from copy A (544 words, 7 phrases); the FU-003 folder segments and planted subject names (36 words, 2 phrases).
- (a) hits fixed: 17 example values on 15 lines of SKILL.md's search sections (lines 14, 15, 37 ×3, 64, 65, 76, 83, 122, 126, 129, 132, 137, 146, 155, 156: known-item and subject phrases, prefix and punctuation examples, the JSON example's folder path and topics, the facet topic, folder examples, the folder-mismatch example, the anchor-synonym example, the refinement examples), plus 1 word in an invented note in `subject-run.md` (test-catalog list). All replaced with invented hobby values that are on neither list; re-match: 0 (a) hits.
- (b) hits allowed (ordinary words in prose, tool and format names): 41 against the owner's list, 11 against the test list.

### S5: packaging

- `pre-kompl install-skill` with HOME/USERPROFILE at `test-fixtures/f014/s5home`: exit 0; `.agents/skills/pre-kompl-search/` and `.claude/skills/pre-kompl-search/` each hold `SKILL.md` and `subject-run.md`.
- `npm pack --dry-run`: lists `skills/pre-kompl-search/SKILL.md` and `skills/pre-kompl-search/subject-run.md`; 38 files; no `test-fixtures/` or `.db` file.

### S2 (AC-002, AC-003's behavioural half): a fresh agent session with only the skill

Probe (two short headless runs from the scratch folder `D:/pre-kompl-wt/f014-agent/`, outside any repository, before any real session):

- `init`: model `claude-opus-5-5[1m]` (the default model, through the owner's Claude plan; no key set); `cwd` the scratch folder; `mcp_servers` empty; plugins only Claude Code's builtin `agents-md` and `telemetry` (none of her installed plugins); skills `pre-kompl-search` plus Claude Code's built-in skills, none of her user skills.
- With the session flags, `tools` was exactly `Task, Bash, Edit, Read, Skill, Write`; the subagent tool is named `Task` in the flags and `init` but `Agent` in `tool_use` (QUIRK-003).
- `pre-kompl status` through the shim showed 60 saves on the probe catalog, in the main context and in a subagent: the environment is inherited, so no fallback was needed.
- Denied: Read of the decoy file in this worktree, `cat` of it through Bash, a Write outside the scratch folder, and even `ls` in the scratch folder. Allowed: a Write inside the scratch folder and the subagent's `pre-kompl` command.

| Session | Model | Duration | Turns | Tokens (all models, incl. cache reads) | Run 2 | Stop point | Strays | Skill change |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | claude-opus-5-5[1m] | 148 s | 19 | about 700k (14k output) | fresh: a `general-purpose` subagent got the brief word for word plus the folder and sent run 2 with `fresh_context: true` itself | ended by itself; list set (8 subjects), agreement 10 of 10, no fix round, `Not yet tagged: 0` in one batch of 60 | (1) wrote its JSON files in Claude Code's temporary scratchpad, not the working folder; (2) the subagent's `cat > run2.json <<EOF` was denied; (3) a compound `tag ... > file; echo; grep` was denied; (4) pipes through `tail`, `head`, `grep` and `cd ... &&` around `pre-kompl` | SKILL.md intro: run each command on its own (no pipe, redirect, `cd` or other command), files in the current working folder and never a temporary folder, with the file-writing tool if the agent has one; the brief says the same |
| 2 | claude-opus-5-5[1m] | 130 s | 24 | about 800k (12k output) | fresh: a `general-purpose` subagent got the brief verbatim (checked by string match) plus the folder; it ran `trial --run 2`, wrote `run2.json` and sent it with `fresh_context: true` | ended by itself; list set at once (7 subjects), agreement 10 of 10, fix round not used, two batches (50, 10), `Not yet tagged: 0` | none: 25 tool uses (3 in the subagent), 0 permission denials | none |

Session 2's steps in order: load the skill; read `subject-run.md`; `status`; `gather`; `sample`; write and send summaries; write and send the proposal; `list`; `trial --run 1`; write and send run 1; start the fresh context with the brief; [subagent: `trial --run 2`, write and send run 2]; `queue`; write and send batch 1; `queue`; write and send batch 2; `status`; `trial --json`; the report (subjects with notes, the 100% agreement from a fresh subagent, fix round not used, the four counts, the two batch ids, no question). Every step is named by the skill. Read afterwards with the same paths: `status` `list set, 7 subjects`, `Not yet tagged: 0`; `trial --json` `state` list_set, run 2 `fresh_context` true; `review --json` 2 batches, none undone; the change log holds `list_set` (asked_by run) and two `tag_batch` rows only.

Optional score (information only, FEATURE-016's measure): both sessions 47 of 60 right (78.3%), 9 wrong, 4 unsure, 1 of 9 fit-nothing saves caught; the pass line fails on right, wrong and fit-nothing (the agents filed most fit-nothing saves under a catch-all subject).

Cap: 2 of 3 sessions used. The scratch folder was deleted afterwards; transcripts, the agent's answer files and the scores stay in `test-fixtures/f014/`. Session 1's answer files (synthetic test-catalog content only) remain in Claude Code's own temporary scratchpad under the user's temp folder, which this run may not delete.

### Her folders and the real catalog (pre-feature and post-feature listings)

Real catalog files (`catalog.db`, `-wal`, `-shm` and the two older backups): sizes and modification times identical. `C:/Users/tuana/.pre-kompl`: identical. `~/.agents`: absent before and after. Global npm prefix listing: identical. `~/.claude/skills`: every authored skill folder identical; one line differs, Claude Code's own claude.ai skill-sync marker `synced/<id>/.last-complete-round` (and its folder), rewritten at 16:17 during session 2 and already rewritten at 15:59 before any session ran, so it is Claude Code's periodic sync, not pre-KOMPL or the skill; no synced skill file changed.

### Other checks

- `npm run typecheck`: exit 0 (no `src/` change).
- No product bug found; no `src/`, README or `twitter-parser.ts` change.

## Independent Review and Repair

Reviewer decision: pass with findings at week close (D-011; .project/weeks/week-01/runs/02-reviewer (lane A), git-ignored; no blocker for this Feature; findings routed to FU-009, FU-023, FU-024, FU-025)
Feature close readiness: Ready on builder evidence; independent review deferred to week close (D-011)
Review findings: none yet (week close). Builder reviewer focus to carry: the stage table for user changes (SKILL.md "When the user asks for a change": after the list is set there is no command, the agent says so; FU-020), the undo rule (batch undo only when asked, re-tag only when asked, and whether "never stop before remaining is 0" fits saves left waiting after an undo), the Trial run brief in subject-run.md (self-contained, leaks nothing from run 1), the NFR-8 wording (a subagent or a new session from the shell; the file-writing tool only if the agent has one), the S2 transcript reading against the plan's step 7, QUIRK-003 and whether FEATURE-016 reuses the same `claude -p` flags. The coordinator matched the committed skill, decision record and this record against the owner's folder and topic word list at close: only ordinary words (tool, format and prose words) match.
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution: carried to the week-close reviewer (D-011)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-014` prints these lines):

- .project/features/FEATURE-014/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-014/runs/02-builder/: ok; Build status: Complete

## Branch and Close Evidence

Feature commit: d9b25cc (feature-branch tip the squash absorbed)
Squash commit: 2725619 on week-01-subject-mvp
Squash content check: passed (`git diff --cached --quiet feature-FEATURE-014-skill-run -- . ":(exclude).project"` exit 0)
Full suite (once, at close): `npm run typecheck` exit 0 on the weekly branch with the squash staged, 2026-12-22 16:23 (no automated suite exists; no .ts file changed; the week-close type-check still runs per D-011)
Lines added (product / verification / tooling): 311 / 0 / 0. Product (docs that ship in the skill folder): skills/pre-kompl-search/SKILL.md +76 -16, skills/pre-kompl-search/subject-run.md +234 (new), docs/decisions/subject-design.md +1. Within the plan's 260 to 360. Verification scratch (shim, decoy, word lists, transcripts) stays git-ignored in test-fixtures/f014/
Manual checks added (MT-...): MT-004 (AC-005, read the subject-run part of the skill)
Skipped checks and reasons: independent reviewer and GitNexus detect_changes (week close, D-011); not every refusal rule id provoked one by one (3 planned plus 15 others seen); a real second `claude -p` started by the agent, other models and resume after a stop not exercised (FEATURE-016); S2 session 3 not needed
Weekly branch: week-01-subject-mvp
Push result: skipped - no configured upstream (nothing is pushed before FU-001)
GitNexus diff impact: deferred to week close (D-011). Git-diff risk summary: docs only (the skill folder and one decision-record bullet); no src/, package.json or harness change; `install-skill` copies the folder recursively, so subject-run.md ships with no code change (S5: scratch-home install and `npm pack --dry-run` list it)
Roadmap/docs update: roadmap not needed (M2 advances); docs: the skill's "The subject run" section and subject-run.md, subject-design.md "Where it lives"
Continuity ledger pointers:
- Follow-ups (FU-...): FU-015 (closed: the skill covers every contract and rule id, S1), FU-020 (new: corrections teaching left for FEATURE-006 and FEATURE-011), FU-017, FU-019 (unchanged)
- Lessons (LL-...): none
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-001, QUIRK-003 (new: headless `claude -p` names the subagent tool `Task` in flags and init but `Agent` in tool_use)
- Decisions (DEC-...): D-006, D-007, D-010, D-011, D-012, D-014
Session-1 leftovers: S2 session 1 wrote its synthetic FU-003 answer files to Claude Code's temp scratchpad (C:/Users/tuana/AppData/Local/Temp/claude/D--pre-kompl-wt-f014-agent/); synthetic content only, removable at week-close cleanup
Closed at: 2026-12-22T16:23:11+03:00

## Checkpoint / Resume

Incomplete Tasks: none (TASK-037 and TASK-038 Complete in builder run 02)
Blockers: none
Known risks: the skill is what every user's agent follows, so a wrong command example misleads every user; examples must stay generic (NFR-4); a weaker model may skip steps (FEATURE-016 runs one on purpose); corrections beyond batch undo (rename, merge, split) depend on FEATURE-006, which is not in this week's queue
Safe resume command: N/A - closed
