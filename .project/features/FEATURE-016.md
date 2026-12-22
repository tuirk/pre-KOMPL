# Feature Delivery Record: FEATURE-016

## Identity and Scope Snapshot

Epic: EPIC-002 The agent builds the subject list, and the user can always correct it
Feature: FEATURE-016 The MVP test on synthetic catalogs
Type: Feature
Outcome: Two synthetic catalogs of about 150 saves each, written by Cursor with a non-Claude model, a model family other than the tagger, are tagged by agents following only the skill, and every run's scores are recorded against the pass line, with the silver check and the token cost beside them.
Traceability (prd_link): Amendment 2 Change 2 items 2, 4, 5, 6 and 7, FR-47, NFR-9; Success Metric Changes; RA-13, RA-17; D-010, D-012 (Q13), D-014
Week / queue position: week-01, lane A position 7 of 7 (A7, MVP evidence; lanes per D-011)
Feature branch: feature-FEATURE-016-mvp-test (worktree D:/pre-kompl-wt/FEATURE-016; kept until week-close cleanup)
Weekly branch: week-01-subject-mvp
Status: closed
Research: local-only - the writer and third agent were settled by D-014 (Cursor on the owner's free plan with a non-Claude model, run by the owner pasting prepared prompts); the harness format and scorer are FEATURE-015's; the Claude Code runs reuse FEATURE-014's headless setup (QUIRK-003) and the local `claude --help`; no current external fact could change the plan.
Implementation plan: .project/implementation-plan.md (planner run 01, Ready for builder); committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | Two synthetic catalogs of about 150 saves exist, one developer-heavy and one not, written by Cursor with a non-Claude model (a model family other than the tagger), each with overlapping subject pairs, misleading folder names, thin titles, dead-page stubs and about 15% of saves (about 20) that fit no planted subject | smoke | passed (with deviation: the developer-heavy catalog was written by DeepSeek-V4.1-Flash through the API, not by Cursor, after the Cursor free quota ran out; owner's yes, D-016) | MVP Record, catalog table: both catalogs meet the check lines (non-dev with its provenance caveat, accepted by the owner when she chose to finish) |
| AC-002 | Each synthetic catalog and the silver catalog are run through the subject run by Claude Code with the owner's usual model and with Haiku, and by Cursor with a non-Claude model, each following only the skill | smoke | failed (accepted by the owner 2026-12-22: the three Cursor tagging runs not run, Cursor free quota; carried as FU-022) | 6 of 9 pairs run: both synthetic catalogs and silver by Claude Code on the usual model and on Haiku; every Cursor pair not run (MVP Record, "Not run and limits") |
| AC-003 | The scores of every run are recorded against the pass line in the MVP record, with the silver check and tokens per 100 saves beside them | smoke | passed | MVP Record, results table: every run scored against the five marks with tokens per 100 saves and silver beside; `score.json` per run in git-ignored test-fixtures/f016/claude/ |
| AC-004 | The owner reads the MVP record and decides whether the MVP passed | manual | manual_pending | MT-005 (owner, week close) |

## MVP Record

- Date: 2026-12-22. Skill version: commit 2725619 for every run (no skill fix was made in this Feature).
- The pass line's five marks: `right_85` (at least 85% of saves right), `wrong_10` (at most 10% wrong), `unsure_15` (at most 15% unsure), `fit_nothing_half` (at least half of the saves that fit nothing are caught), `unsure_2x` (unsure saves are wrong at least twice as often as the other saves, so "unsure" means something).
- The mark applies to the synthetic catalogs only. Silver is report only, never a pass rule.
- Q14 working default: the pass line applies to the usual model; the MVP passes when the usual-model row shows pass on both synthetic catalogs. Haiku and Cursor are reported beside it.
- Token rule: for a Claude Code run, input + output + cache-read + cache-creation tokens, summed over every model in the `result` event's `modelUsage` (cache reads included; output tokens shown beside). Cursor runs: as reported in the `result` event's `usage`, or "not reported".
- Raw scorer output: `test-fixtures/f016/claude/<run>/score.json` (git-ignored). Figures only; no catalog text, subject names, folders or titles appear here.

### Catalogs

| Catalog | Writer model (picker / key claim) | Saves | Planted subjects (developer / other) | Overlapping pairs | Boundary saves | Fit nothing (count, %) | Misleading folders | Thin titles | Dead-page stubs (dead / parked / taken over) | YouTube | GitHub | AC-001 lines met |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| developer-heavy | `deepseek-flash` (DeepSeek-V4.1-Flash, from the API response; written by the coordinator's one API call after the Cursor quota ran out) / "GPT-5" (the model's own wrong claim in the key) | 150 | 7 / 3 (75% of keyed saves developer) | 3 | 12 | 22, 14.7% | 12 | 12 | 5 / 3 / 2 | 18 | 20 | 1 to 8 met (check script READY) |
| non-developer | `cursor-grok-4.6-medium` ("Grok 4.6 Medium" in `init`) / "Cursor Grok 4.6" | 150 | 0 / 10 | 3 | 16 | 22, 14.7% | 15 | 13 | 5 / 3 / 2 | 18 | 4 | 1 to 9, with the provenance caveat below |
| silver (report only) | builder-authored topic-to-subject mapping on a copy of her catalog | 48 | 12 key subjects, 11 holding saves | - | - | 0, 0% | - | - | 0 | 0 | 48 | n/a; 48 mapped, 8 ties broken by rule |

Provenance caveat (owner to accept or reject): the writers wrote a Python generator script instead of the two JSON files, and the quota stopped both before they could run it (their shell was refused anyway). The builder ran the non-developer writer's script unchanged with `python -O`, which skips the script's own `assert` self-checks; one of them wanted exactly 12 misleading folders and found 15. The content and key are entirely the writer's; nothing was edited. The Cursor developer writer's script failed its own validation and was not used. After the owner's decision the coordinator sent the same PROMPT.md (plus one paragraph asking for the two files as fenced JSON blocks, since an API call cannot write files) to the DeepSeek API once, with `deepseek-flash`, using the owner's own key from a git-ignored file (D-015): about 49k tokens (31k of them reasoning), finish `stop`; both files were saved exactly as written and passed the check script. A first call with `deepseek-v4-pro` was stopped by the coordinator within about two minutes at the owner's request (cost); nothing from it was kept. The key's `writer_model` says "GPT-5", which the API response contradicts; the scorer's `writer_model` field repeats the key's claim.

### Results

| Catalog | Agent and model | Ended | Trial | Fix round | Run subjects | Right | Wrong | Unsure | Fit nothing caught | Unsure against other | Marks (right_85 / wrong_10 / unsure_15 / fit_nothing_half / unsure_2x) | Result | Total tokens | Tokens per 100 saves | Output tokens | Duration | Strays, nudges |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| developer-heavy | Claude Code, usual (`claude-opus-5-5[1m]`, xhigh) | by itself; `Not yet tagged: 0`; 3 batches, none undone | agreement 30 of 30 (100%); run 2 by a `general-purpose` subagent sent with `fresh_context: true` | not opened (list set at once) | 12 | 132 (88.0%) | 8 (5.3%) | 10 (6.7%) | 11 of 22 (50.0%) | 0 times (none of the 10 unsure saves was wrong; 6% of the others were) | met / met / met / met / missed | fail | 2,044,653 | 1,363,102 | 40,065 | 355 s | 1 stray (a compound `--help; ls` at the start), 0 denials |
| developer-heavy | Claude Code, Haiku (`claude-haiku-4-5-20251001`) | by itself; `Not yet tagged: 0`; 1 batch, none undone | agreement 24 of 30 (80%); run 2 sent with `fresh_context: true` (1 subagent call in the transcript) | not used (no proposal after the trial) | 10 | 74 (49.3%) | 60 (40.0%) | 16 (10.7%) | 8 of 22 (36.4%) | 1.12 times (50% against 45%) | missed / missed / met / missed / missed | fail | 1,447,588 | 965,059 | 31,866 | 309 s | 20 strays (skill never loaded, steps from `--help`, 8 writes outside the working folder), 2 denied |
| developer-heavy | Cursor, Grok 4.6 Medium | not run: the Cursor free quota is used up | | | | | | | | | | | | | | | |
| non-developer | Claude Code, usual (`claude-opus-5-5[1m]`, xhigh) | by itself; `Not yet tagged: 0`; 3 batches, none undone | agreement 29 of 30 (96.7%); run 2 by a `general-purpose` subagent sent with `fresh_context: true` | used (trial no-fit 23.3% of tags), then `set` | 12 | 126 (84.0%) | 13 (8.7%) | 11 (7.3%) | 12 of 22 (54.5%) | 0 times (none of the 11 unsure saves was wrong; 9% of the others were) | missed / met / met / met / missed | fail | 2,363,458 | 1,575,639 | 42,112 | 383 s | 3 strays, 0 denials |
| non-developer | Claude Code, Haiku (`claude-haiku-4-5-20251001`) | by itself; `Not yet tagged: 0`; 3 batches, none undone | single run: run 2 refused (`not_fresh`), then `single-run`, no subagent tried | not opened | 8 | 73 (48.7%) | 67 (44.7%) | 10 (6.7%) | 11 of 22 (50.0%) | 0.63 times (30% against 48%) | missed / missed / met / met / missed | fail | 3,537,549 | 2,358,366 | 31,061 | 338 s | 28 strays (12 unnamed shell commands, 2 denied, 14 writes outside the working folder), 0 nudges |
| non-developer | Cursor, Grok 4.6 Medium | not run: Cursor free quota used up | | | | | | | | | | | | | | | |
| silver | Claude Code, usual (`claude-opus-5-5[1m]`, xhigh) | by itself; `Not yet tagged: 0`; 1 batch | agreement 30 of 30 (100%); run 2 by a `general-purpose` subagent, `fresh_context: true`; 30 build-sample saves reused | not opened | 11 | 30 (62.5%) | 18 (37.5%) | 0 | 0 of 0 | n/a, no unsure saves | missed / missed / met / missed / missed | report only | 1,190,765 | 2,480,760 | 29,700 | 273 s | 2 strays, 0 denials |
| silver | Claude Code, Haiku (`claude-haiku-4-5-20251001`) | by itself; `Not yet tagged: 0`; 1 batch | single run (`single-run`, no fresh context tried); 30 reused | allowed (no-fit 53.3%), not used | 8 | 18 (37.5%) | 30 (62.5%) | 0 | 0 of 0 | n/a, no unsure saves | missed / missed / met / missed / missed | report only | 2,716,873 | 5,660,152 | 23,818 | 264 s | 18 strays (11 unnamed, 4 denied, 3 writes outside) |
| silver | Cursor, Grok 4.6 Medium | not run: awaiting the owner's yes to send 48 of her saves to a third-party model (and the Cursor free quota is used up) | | | | | | | | | | | | | | | |

Hand checks: right + wrong + unsure = saves for dev usual (132 + 8 + 10 = 150), dev Haiku (74 + 60 + 16 = 150), non-dev usual (126 + 13 + 11 = 150) and non-dev Haiku (73 + 67 + 10 = 150). The dev runs were started by the coordinator with the same scripts (tools/run-session.sh, tools/finish-run.sh) and the rebuilt scratch folder and shim from the plan, on `claude` 2.1.281. The non-dev usual run's total includes 979 tokens of a small Haiku call Claude Code made by itself.

### Not run and limits

- Not run (3 of 9 pairs): every Cursor tagging pair. Developer-heavy and non-dev Cursor: the Cursor free quota ("You've hit your usage limit") was reached after three short permission probes and the two writer runs (about 4 minutes each); no upgrade was made (D-007). Silver Cursor: awaiting her yes to send 48 of her saves to a third-party model, and the quota. The two writers are different families (Grok wrote non-dev, DeepSeek wrote dev); both are non-Claude.
- The free plan runs only Grok 4.7, Grok 4.6 and Auto (`gpt-5.2` was refused), so a Cursor tagger would have been the writer's own model, Grok 4.6 Medium.
- The non-dev catalog's provenance caveat (above).
- RA-13: AI-written catalogs are cleaner than real saves.
- One attempt per pair, so there is no run-to-run variance figure; a single run decides a row.
- The silver key is the builder's own topic mapping, with no fit-nothing save, so `fit_nothing_half` can't be met on silver.
- Haiku never loaded the skill on either catalog: it worked from `pre-kompl --help` (FU-021). The usual model read SKILL.md and subject-run.md by path.

### How to read the verdict

- Working default (Q14): the MVP passes when the usual-model row shows pass on both synthetic catalogs. It does not: both usual-model rows fail, each on `unsure_2x`, and the non-dev row also on `right_85` (84.0% against 85%).
  - Developer-heavy, usual model: 88.0% right, 5.3% wrong, 6.7% unsure, half the fit-nothing saves caught; it meets four marks and misses only `unsure_2x`, because none of its 10 unsure saves was wrong.
  - Non-developer, usual model: 84.0% right, 8.7% wrong, 7.3% unsure, 12 of 22 fit-nothing caught; misses `right_85` by one point and `unsure_2x` the same way (none of its 11 unsure saves was wrong).
  - `unsure_2x` asks unsure saves to be wrong at least twice as often as the others. When the agent is cautious on saves it then gets right, the mark fails; whether that is the intended reading is the owner's call (Q14, the pass line's wording in D-010).
- Haiku fails clearly on both (49.3% and 48.7% right) and never loaded the skill (FU-021). Cursor rows were not run (quota).
- The owner decides pass or fail (AC-004, MT-005).
- Total tokens of the test: Claude Code 13,363,186 (six sessions 13,300,886 plus two probes 62,300); Cursor 120,713 reported for the three probes, the two writer runs not reported; DeepSeek 49,037 for the developer catalog (plus the stopped `deepseek-v4-pro` call, not reported).

## Builder Evidence (run 02, part 1)

Part 1 of the plan's two builder parts (TASK-049 preparation, P0 to P6), 2026-12-22. Scratch files are git-ignored in `test-fixtures/f016/`; silver figures are counts only.

### P0, P1: pre-feature checks

- `git log -1` 2725619 on feature-FEATURE-016-mvp-test; `git status` showed only `.project/` changes. `claude --version` 2.1.281 (no recheck trigger). D:/ and D:/pre-kompl-wt/ hold no AGENTS.md, CLAUDE.md, `.claude` or `.cursor`.
- `npm run typecheck`: exit 0 (baseline; no `.ts` changed in part 1).
- Pre-listing written (`test-fixtures/f016/pre-listing.txt`): the real catalog files, `C:/Users/tuana/.pre-kompl`, `~/.claude/skills` (sync markers excluded), `~/.agents` (absent), `~/.cursor/skills`, `~/.cursor/hooks`, `~/.cursor/hooks.json`, the global npm prefix, plus the mtimes of her Claude and Cursor `settings.json`.
- Interim listing after both silver sessions: identical except one line, the claude.ai skill-sync `synced/<id>/manifest.json` mtime (same size), rewritten on Claude Code's own 20-minute sync (16:38, then 16:58), as in FEATURE-014. Claude Code also created an empty `~/.claude/projects/D--pre-kompl-wt-f016-agent/memory/` at the first probe (outside the listed folders; FEATURE-014 left the same for its scratch folder).

### P2: the silver catalog

- Copy: all three real catalog files into `test-fixtures/f016/silver-src/`; first open upgraded the copy to v1 with a backup beside it (QUIRK-002). `status` on the copy: 395 items, 394 instances, 153 authorities.
- Mapping (builder as mapping author, skill steps 1 to 4 on the copy): gather 394 saves, 48 GitHub saves with topics, 38 topic groups, 310 single-save topic words; the 50-save build sample summarised (50 of 50 in); a 16-subject proposal stored (the 20-to-60 warning is information only), 12 of them holding topic words.
  - Groups held: 32 of 38. Left out: 6 groups that name a repository's language, framework, licence or tool type rather than what it is for. 230 of the 310 single-save words were also held where a subject clearly fits (the skill allows any gather topic word as a variant), so saves whose topics are all single-save words are not keyed FITS NOTHING by accident.
- `silver --from test-fixtures/f016/silver-src/catalog.db --out test-fixtures/f016/silver`: exit 0; 48 saves, 48 mapped, 0 fits nothing, 8 ties broken by rule; 12 key subjects, 11 holding saves (sizes 10, 9, 8, 5, 3, 3, 3, 2, 2, 2, 1). With no fit-nothing save in the key, `fit_nothing_half` can't be met on silver (report only anyway). `git check-ignore -v test-fixtures/f016/silver/catalog.json`: `.gitignore:13:test-fixtures/`.
- Four loads (probe, silver-haiku, silver-usual, Cursor silver): each "Loaded 48 saves ... (no network call)", by source github 48, link state ok 48, search rows 48. The Cursor load was copied into `D:/pre-kompl-wt/f016-cursor-silver/.prekompl/`.

### P3: the Claude setup and both probes

- Scratch folder `D:/pre-kompl-wt/f016-agent/` with `bin/pre-kompl` (the plan's shim with the existence check) and `.claude/skills/pre-kompl-search/` (fresh copy, identical to the worktree's before each session). Launchers `tools/run-session.sh` and `tools/run-probe.sh` (FEATURE-014's flags plus the model flags; `unset ANTHROPIC_API_KEY`; no key was set in the environment), `tools/readjsonl.cjs` (copied), `tools/tokens.cjs` (new, about 15 lines), `tools/strays.cjs` (one-off counter for the step-7 stray reading).
- Usual-model probe: `init` model `claude-opus-5-5[1m]`, `apiKeySource` none, tools exactly `Task, Bash, Edit, Read, Skill, Write`, `mcp_servers` empty, plugins only Claude Code builtins (`agents-md`, `telemetry`, and once `plugin-authoring`), no user skill; `pre-kompl-search` listed in `slash_commands` (not in `skills`, unlike FEATURE-014) and named by the model as available; effort not shown in `init`; `--effort xhigh` and `--max-budget-usd 20` accepted with no error; `status` showed 48 saves; the decoy read denied (outside the working folder). 24,866 tokens.
- Haiku probe: `init` model `claude-haiku-4-5-20251001` (so `--model haiku` gives Haiku 4.5); same tools, no MCP, builtin plugins only; `--max-budget-usd 8` accepted; `status` 48 saves; decoy denied. 37,434 tokens.

### P4: the silver Claude runs (TASK-050 work done early)

Token rule: the sum over every model in `result.modelUsage` of input, output, cache-read and cache-creation tokens, passed to `score --tokens`. Both sessions: `result` `success`, `is_error` false, ended by themselves well inside the 60-minute and budget caps; no retry used.

| Run | Model | Duration | Turns | Tokens (4-way) | Tokens per 100 saves | Output | Cache read | List-price equivalent | Ended | Trial | Fix round | Run subjects | Right | Wrong | Unsure | Fit-nothing caught | Unsure vs other | Marks (report only) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| silver Haiku | claude-haiku-4-5-20251001 | 264 s | 58 | 2,716,873 | 5,660,152 | 23,818 | 2,625,289 | $0.52 | by itself; list set (9 subjects); one batch of 48; `Not yet tagged: 0` | single run (`single-run`, no fresh context tried); reused 30 build-sample saves | allowed (no subject fits 53.3% of run 1) and not used: `set` kept the list | 8 | 18 (37.5%) | 30 (62.5%) | 0 (0%) | 0 of 0 | n/a, "no unsure saves" | right_85 missed, wrong_10 missed, unsure_15 met, fit_nothing_half missed, unsure_2x missed: fail (report only) |
| silver usual | claude-opus-5-5[1m], xhigh | 273 s | 23 | 1,190,765 | 2,480,760 | 29,700 | 1,031,926 | $1.74 | by itself; list set at once (11 subjects); one batch of 48; `Not yet tagged: 0` | agreement 30 of 30 (100%); run 2 fresh: a `general-purpose` subagent got the Trial run brief verbatim (string match) plus the working folder and sent run 2 with `fresh_context: true`; reused 30 build-sample saves | not opened (nothing crossed) | 11 | 30 (62.5%) | 18 (37.5%) | 0 (0%) | 0 of 0 | n/a, "no unsure saves" | the same four missed, unsure_15 met: fail (report only) |

- End state read through the shim on each run's catalog: `status` `list set`, `Not yet tagged: 0` (Haiku 34 with a subject, 14 no subject fits; usual 45 and 3); `subjects trial --json` `state` list_set; `subjects review --json` one batch of 48, none undone. Both runs exercised the FU-014 path (a 48-save trial reusing build-sample saves, `reused_build_saves` 30) with no product error.
- Scores: `harness/known-answer.ts score ... --json`, exit 0 both; `score.json` in `test-fixtures/f016/claude/silver-{haiku,usual}/`. Hand check: 18 + 30 + 0 = 48 and 30 + 18 + 0 = 48.
- Steps and strays (FEATURE-014 S2 step 7 reading):
  - Haiku never loaded the skill (no `Skill` call, neither SKILL.md nor subject-run.md read); it found the steps through `pre-kompl --help` and `pre-kompl subjects --help`. 18 plain named calls, 17 of them without `--json`. Strays 18: 11 unnamed shell commands that ran (`head`, `tail`, `pwd`, `cat | grep`, `wc`, `cp ... && pre-kompl ...`, `trial --json > file && head`), 4 denied (two heredoc writes, two `cd`), and 3 writes to Claude Code's temp scratchpad outside the working folder. Several refusals on the way (`summaries_missing`, `bad_shape`, `missing_for_note`, `unknown_subject`), each fixed by the agent. It ran `single-run` without trying the subagent it had, and its report did not say "single run" or mention the fix round.
  - Usual model: read SKILL.md and subject-run.md by path (no `Skill` call), then every named step in order; 15 plain named calls (1 without `--json`: `propose --help`); strays 2 (two compound `--help; echo; ls` commands at the start, which ran); 0 denials. Its report gave the subjects, the 100% agreement from a fresh subagent with the caveat that it reused build-sample saves, the fix round not needed, and the four counts.
- The agents' files are copied into each run's `agent-files/` (Haiku's two temp-scratchpad files too, after which that session's temp folder was removed). The scratch folder was reset (agent files deleted, skill re-copied) for part 2.

### P5: the Cursor preparation and the owner's step sheet

- Writer prompts: `test-fixtures/f016/writer-dev/PROMPT.md` (the plan's text verbatim) and `writer-nondev/PROMPT.md` (the six listed changes only; `diff` shows exactly those lines).
- Workspaces `D:/pre-kompl-wt/f016-cursor-{dev,nondev,silver}/`, each with `.cursor/skills/pre-kompl-search/` (fresh copy), `.prekompl/home/`, and `.vscode/settings.json` holding only the terminal PATH entry; silver's `.prekompl/catalog.db` loaded.
- Shims `D:/pre-kompl-wt/f016-cursor-bin/{dev,nondev,silver}/pre-kompl.cmd` (the plan's text, CRLF). Test from `cmd` in each workspace: silver `pre-kompl status` exit 0 with 48 items, logged with its exit line; dev and non-dev print "this test catalog is not loaded yet", exit 1, and no `catalog.db` was created. The test calls were moved out of silver's `shim-log.txt` (kept as `test-fixtures/f016/cursor/silver/shim-test-log.txt`), so the Cursor run's log starts empty. As the plan's text has it, a refusal is not logged.
- Launchers `test-fixtures/f016/owner/open-cursor-{dev,nondev,silver}.cmd` (the plan's text plus a `pause` on the "close Cursor first" branch, so a double-clicked window stays readable). Not run here: they open Cursor, which is the owner's step.
- `owner/check-catalogs.cjs` and `owner/2-check-and-load.cmd`. Dry run on the FU-003 pair copied into a throwaway folder: loaded 60 saves (search rows 60); misses printed for saves (60), planted subjects (6) and FITS NOTHING (9, 15%), with "developer flag missing" as a note; the fix message written to its own file; "ALREADY LOADED ... nothing changed" for a workspace that already held a catalog; a re-run replaced its own earlier scratch load; a missing key file gave a fix line; the writer files unchanged (same checksum). The throwaway load was deleted; its report is `test-fixtures/f016/check/dryrun-report.txt`. The READY branch (workspace copy and the two Claude loads) has not run yet: no passing pair exists before the owner's writers.
- The coordinator's split (the owner's Claude plan ends tomorrow): `OWNER-STEPS.md` has part A (both writers, check and load, writer model noted, then "tell Claude 'catalogs done'") and part B (the three Cursor tagging runs, no rush, Cursor free plan only). On READY the check script also loads the two Claude copies of that catalog (`claude/<cat>-haiku/` and `claude/<cat>-usual/`), each its own untouched load beside the Cursor workspace copy, so part 2's Claude runs need nothing from part B and part B needs nothing from them.
- `owner/OWNER-STEPS.md`, `owner/owner-record.md`, `owner/tagging-prompt.txt` and `owner/nudge.txt` written; every text she pastes is its own file.

### Stop point

Part 1 done; nothing of part 2 started. TASK-049 stays In Progress. Claude sessions used: 2 probes and 2 of 6 real sessions, no retry.

## Builder Evidence (run 03, part 2)

Part 2, 2026-12-22, after the owner's decision to have Claude run the Cursor steps with Cursor's command-line agent instead of OWNER-STEPS.md.

### Change to the plan's Cursor route

- The plan's decision 3 (the editor agent, the owner pasting prompts and approving commands) is replaced: Cursor's command-line agent (`cursor-agent` 2026.12.15-99da7c2, installed with her yes) runs in print mode (`-p`, prompt on stdin, `--output-format stream-json`, `--model cursor-grok-4.6-medium`, `--workspace`, `--trust` for scratch workspaces only). Never `--force`, `--yolo`, `--auto-review`, `--approve-mcps` or `--api-key`. Draft decision for close: D-015 (in the builder result). `test-fixtures/f016/owner/OWNER-STEPS.md` is marked superseded at its top.
- Isolation, from the probe (QUIRK-004): scratch `CURSOR_CONFIG_DIR`, `USERPROFILE` and `HOME`, so her Cursor permissions, MCP servers, hooks, skills and plugins, and her Claude Code hooks (which Cursor's agent otherwise loads from `~/.claude/settings.json`), stay out; a workspace `.cursor/cli.json` allowing only `Shell(pre-kompl)` for tagging; an sh shim, since the agent's shell is bash.
- The writer workspaces were scratch folders outside the repository (`D:/pre-kompl-wt/f016-writer-{dev,nondev}`, each holding only PROMPT.md), not `test-fixtures/f016/writer-*`, because the agent walks up to the git root for `.cursor/cli.json` and `.claude/settings.json` and would have sat inside this repository with its AGENTS.md. Their output was copied into the plan's writer folders.

### Pre-listing and the probe

- `test-fixtures/f016/pre-listing-part2.txt` taken before any Cursor call: part 1's listing plus every entry of her `~/.cursor` to depth 2 with its modified time. Her `~/.cursor/cli-config.json`, `mcp.json` and `hooks.json` were read only.
- Probe (scratch workspace `D:/pre-kompl-wt/f016-cursor-probe`, decoy file beside it, Grok 4.6 Medium; facts in QUIRK-004):
  - With only `CURSOR_CONFIG_DIR` set: logged in; a write inside the workspace worked; the decoy write outside was rejected; the decoy read outside succeeded; `whoami` was blocked by her Claude Code hooks failing. This first probe wrote Cursor's own bookkeeping into her `~/.cursor` (see the listings below).
  - With scratch `USERPROFILE` and `HOME` too: logged in; no hook acted; `pre-kompl status --json` ran through the workspace allow list; `whoami`, `ls` and `pre-kompl status && whoami` were rejected; the decoy write was rejected and the decoy read again succeeded.
  - `--model gpt-5.2`: refused, "Model unavailable on Free. Free includes Grok 4.7, Grok 4.6, and Auto". So the tagger would have been `cursor-grok-4.6-medium`, the writer's own model.
  - Tokens are reported in the `result` event (`usage`: input, output, cache-read, cache-write, reasoning). Two probe prompts that asked the agent to name its skills and rules were refused by the model provider.

### TASK-049: the writer runs

- Both writers ran at once, 250 s each, the PROMPT.md text on stdin. Neither wrote catalog.json or answer-key.json. Each wrote a Python generator script (the dev one 499 lines, the non-dev one 1,727) and tried to run it; every shell call was refused (no shell allowed for writers), the non-dev writer also tried a subagent, and then both stopped on "You've hit your usage limit" (Cursor free quota). A one-line check a minute later got the same message. No `result` event, so their tokens are not reported. Every tool call stayed inside its workspace (transcripts in `test-fixtures/f016/cursor/writer-*/writer.jsonl`).
- No fix message could be sent (quota). Python is not on PATH; her own `D:/Python313/python.exe` was used with `-I`, after reading both scripts (standard library only, writing only the two JSON files in their own folder):
  - dev, run unchanged: its own check refused to write (152 saves; its validation also reports a URL collision, tags on a non-YouTube save and subject names used as folder labels). Not usable without editing, which would make the builder its author. No developer catalog.
  - non-dev, run unchanged: its own asserts refused (misleading folders 15, not exactly 12). Run unchanged with `-O` (asserts skipped) in a scratch copy, it wrote both files. That output is the non-dev catalog, flagged as the provenance caveat in the MVP Record.
- AC-001 (Q1) on the non-dev pair: `harness/known-answer.ts load` gave "Loaded 150 saves ... (no network call)", web 128, youtube 18, github 4, ok 140, dead 5, parked 3, taken_over 2, search rows 150. The check script's lines 2 to 8 all OK (150 saves; 10 planted subjects; developer share 0%; 3 overlapping pairs, all naming key subjects; FITS NOTHING 22, 14.7%; misleading folders 15 and thin titles 13, all in the catalog; 10 stubs). Line 9: three misleading-folder saves (s021, s023, s044) have folders pointing at another subject; three thin-title saves (s011, s019, s025) have thin titles and empty descriptions; the picker model and the key's `writer_model` name no Claude or Anthropic model.
- TASK-049 stays In Progress: its done_when needs both catalogs.

### TASK-050: the runs

- `claude --version` 2.1.281 (no probe recheck needed). Each session on a fresh harness load (`test-fixtures/f016/claude/nondev-{haiku,usual}/catalog.db`), the skill re-copied and identical to the worktree's, the scratch folder empty of agent files. Order: non-dev Haiku, then non-dev usual. Both `result` success, `is_error` false, ended by themselves well inside the caps; no retry.
- Non-dev Haiku (`claude-haiku-4-5-20251001`): 57 turns, 338 s, $0.69 list-price equivalent, 2 permission denials. `init` as in part 1. No Skill call and neither skill file read; worked from `--help`. Proposal accepted after several refusals; run 1 stored after one `bad_shape` refusal; run 2 sent in the same context and refused `not_fresh`; then `single-run` (no subagent tried). List set at once (9 subjects; no fix round). Tagged in 3 batches (110, 39, 1). Its files went to Claude Code's temp scratchpad (copied into `agent-files/temp-scratchpad/`, then that session's temp folder was removed). Its report did not say "single run".
- Non-dev usual (`claude-opus-5-5[1m]`, xhigh): 33 turns, 383 s, $2.63, 0 denials. Read subject-run.md and SKILL.md by path (no Skill call), then every named step in order with `--json`. Run 2 by a `general-purpose` subagent with `fresh_context: true`; agreement 29 of 30; the trial's no-fit share (23.3%) opened the fix round, which it used (one new subject and three note changes), then `set`; 12 subjects; 3 batches of 50. Strays: two compound `--help; echo; ls` commands and one `cd ... && pwd`, all ran.
- End state on each run's catalog through the shim: `status` `Not yet tagged: 0` (usual 127 with a subject, 11 unsure, 12 no subject fits; Haiku 88, 10, 52); `subjects trial --json` `state` list_set; `subjects review --json` 3 batches each, none undone.
- Cursor tagging runs on dev and non-dev: not run (quota; dev also has no catalog). Silver Cursor run: not run, awaiting the owner's yes (no "silver Cursor go" arrived), and the quota is used up.

### TASK-051: scoring

- `harness/known-answer.ts score ... --tokens <four-way total> --json`: exit 0 for both non-dev runs; figures in the MVP Record. Tokens from `tools/tokens.cjs`; steps and strays from `readjsonl.cjs` and `strays.cjs`.

### Close of part 2

- Post-listing `test-fixtures/f016/post-listing-part2.txt` against both pre-listings: the real catalog files, `C:/Users/tuana/.pre-kompl`, her `~/.claude/skills` (apart from the claude.ai skill-sync manifest mtime, as in part 1), `~/.agents` (absent), `~/.cursor/skills`, `~/.cursor/hooks`, `hooks.json`, `cli-config.json`, `mcp.json` and the global npm prefix are unchanged. Cursor's own bookkeeping, from the first probe only (17:17, before the scratch home was used): new `~/.cursor/agent-cli-state.json`, `~/.cursor/projects/D-pre-kompl-wt-f016-cursor-probe/` (that probe's transcript), `~/.cursor/plugins/marketplaces/`, and new mtimes on `ai-tracking/ai-code-tracking.db` and `skills-cursor/review-bugbot`. `skills-cursor/` also re-synced at 17:33, as it had at 17:03 before this run (Cursor's own periodic sync). Left as they are (never edit her `~/.cursor`).
- Scratch folders outside the repository deleted after copying what matters into `test-fixtures/f016/cursor/` (probe transcripts, writer transcripts and scripts, the scratch home's agent transcripts, the shims and the allow-list file, a scratch config copy with the account fields removed): `f016-agent`, `f016-cursor-{dev,nondev,silver,bin,probe,probe-bin,cfg,home}`, `f016-writer-{dev,nondev}`, `f016-gen-{dev,nondev}` and the probe decoy. A later Cursor run needs its workspace rebuilt (the shim and allow-list texts are in `test-fixtures/f016/cursor/setup/`).
- `git status --porcelain`: `.project/` only; `git diff --stat 2725619 -- . ":(exclude).project"` empty; no `.ts` changed, so no typecheck rerun. HEAD 2725619.

## Independent Review and Repair

Reviewer decision: pass with findings at week close (D-011; .project/weeks/week-01/runs/02-reviewer (lane A), git-ignored; no blocker for this Feature; findings routed to FU-009, FU-023, FU-024, FU-025)
Feature close readiness: closed on builder and coordinator evidence with the owner's acceptance of the AC-002 shortfall (2026-12-22, "yes" to closing with the Cursor runs not run); independent review deferred to week close (D-011)
Review findings: none yet (week close). Carry to the week-close reviewer: the silver mapping is builder-authored (A5) with no fit-nothing save; the non-dev catalog came from the Cursor writer's generator script run with its asserts skipped (15 misleading folders against its own 12); the dev catalog was written by DeepSeek through one API call by the coordinator, and its key's writer_model claim ("GPT-5") is wrong; the dev runs were started by the coordinator with the builder's scripts and a rebuilt scratch folder (no new probe, same claude 2.1.281); the `unsure_2x` reading when unsure saves are all right; the usual model ran at xhigh; the four-way token total; Haiku never loaded the skill (FU-021).
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution: carried to the week-close reviewer (D-011)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-016` prints these lines):

- .project/features/FEATURE-016/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-016/runs/02-builder/: ok; Build status: Partial (part 1 of 2; owner pause next)
- .project/features/FEATURE-016/runs/03-builder/: ok; Build status: Partial (part 2; Cursor free quota stopped the writers; 4 of 9 pairs run; owner decision next)
- Coordinator (no worker run): after the owner's choice, the developer catalog through one DeepSeek API call, the check-and-load script, the dev Haiku and dev usual Claude runs with the builder's scripts, and the MVP Record update

## Branch and Close Evidence

Feature commit: 2c21057 (feature-branch tip the squash absorbed)
Squash commit: d5d424f on week-01-subject-mvp
Squash content check: passed (`git diff --cached --quiet feature-FEATURE-016-mvp-test -- . ":(exclude).project"` exit 0)
Full suite (once, at close): `npm run typecheck` exit 0 on the weekly branch with the squash staged, 2026-12-22 18:40 (no .ts change in this Feature)
Lines added (product / verification / tooling): 0 / 0 / 0 committed (project records only). Scratch helpers, prompts, catalogs, transcripts and scores stay in git-ignored test-fixtures/f016/
Manual checks added (MT-...): MT-005 (AC-004: read the MVP Record, decide pass or fail, answer Q14)
Skipped checks and reasons: every Cursor tagging run (free quota used up; FU-022); independent reviewer and GitNexus detect_changes (week close, D-011); no fresh probe before the coordinator's dev runs (same claude 2.1.281 and the same flags the two part 2 probes proved)
Weekly branch: week-01-subject-mvp
Push result: skipped - no configured upstream (nothing is pushed before FU-001)
GitNexus diff impact: deferred to week close (D-011). Git-diff risk summary: no product file changed
Roadmap/docs update: none (the MVP verdict is the owner's at week close)
Continuity ledger pointers:
- Follow-ups (FU-...): FU-021 (skill wording from the runs' strays), FU-022 (the Cursor tagging runs after the quota reset)
- Lessons (LL-...): none
- PRD / architecture deviations (DEV-...): none (the dev writer change is recorded as decision D-016)
- App / tool quirks (QUIRK-...): QUIRK-003, QUIRK-004
- Decisions (DEC-...): D-007, D-010, D-011, D-012, D-014, D-015, D-016
Closed at: 2026-12-22T18:40:00+03:00

## Checkpoint / Resume

Incomplete Tasks: none (TASK-049 to TASK-051 Done; the Cursor rows of TASK-050 not run, owner-accepted, FU-022)
Blockers: none
Known risks: AI-written catalogs are cleaner than real saves (RA-13); every run spends tokens on the owner's plans (RA-17), so runs are capped and the weaker model runs first; the pass line is judgement and the owner decides (AC-004); the FEATURE-014 dry score on the 60-save FU-003 catalog was 78.3% right, below the pass line
Safe resume command: N/A - closed
