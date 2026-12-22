# Feature Implementation Plan

## Target

Feature ID/title (tasks.yml holds its AC, Tasks, and done_when): FEATURE-016 The MVP test on synthetic catalogs. Feature; EPIC-002; MVP evidence. Tasks TASK-049, then TASK-050, then TASK-051. AC-001 to AC-003 are smoke; AC-004 is manual (MT-005 at close).
Weekly branch / feature branch: week-01-subject-mvp / feature-FEATURE-016-mvp-test. Worktree: D:/pre-kompl-wt/FEATURE-016. Both branches are at 2725619.

## Scope Control

North star: the MVP record shows, for each of three catalogs and three agents, how well an agent following only the pre-KOMPL skill builds a subject list and tags a whole catalog. The three catalogs are two Cursor-written synthetic catalogs and the silver catalog. The three agents are Claude Code on the owner's usual model, Claude Code on Haiku, and Cursor with a non-Claude model. Each run is scored by the FEATURE-015 harness against the five pass-line marks, with tokens per 100 saves and the silver figures beside it. The owner then reads the record and decides whether the MVP passed.

Scope in:

- **TASK-049: the two synthetic catalogs.**
  - Prepare two writer prompts, one developer-heavy and one not (full text in "Writer prompts" below), modelled on the FU-003 prompt.
  - The owner pastes them into Cursor's editor agent with a non-Claude model.
  - The catalogs are checked and loaded with an owner-run check script, then checked again by the builder against AC-001.
- **TASK-050: nine subject runs.** Three catalogs (dev, non-dev, silver) times three agents (Claude Code usual model, Claude Code Haiku, Cursor non-Claude).
  - Claude Code runs reuse FEATURE-014's headless setup.
  - Cursor runs are done by the owner in a prepared scratch workspace.
  - Before that, the silver catalog is built from a fresh copy of her catalog.
- **TASK-051: scoring and the MVP record.**
  - `harness/known-answer.ts score` for every run, with the tokens.
  - An "MVP Record" section in `.project/features/FEATURE-016.md` (layout below).
  - The MT-005 text for feature-close to add to `manual-tests.md`.
- **Fixes, only under the escape hatches.**
  - A product bug that blocks AC-002: the smallest fix (GitNexus impact first, then `npm run typecheck`), or stop.
  - A skill defect that a run proves makes the run impossible to finish when followed exactly: at most one skill fix in the whole Feature, recorded.
  - A scorer bug: fix it, then re-score every run offline.

Scope out:

- Tuning the pass line, the scorer's definitions, the thin-evidence rule or any product setting.
- Editing a run's tags, finishing an agent's run by hand, and telling an agent anything beyond the fixed prompt and the one fixed nudge (Cursor only).
- Skill wording changes for strays that did not block completion. They become follow-ups.
- Cursor's CLI agent (decision 3 below), Codex, Gemini CLI, Antigravity, and any paid plan, key or upgrade.
- The real-links catalog (FEATURE-017, Q11), FEATURE-006 corrections, and a run on the owner's full catalog.
- New committed verification files. All scratch stays git-ignored in `test-fixtures/` or in scratch folders that are deleted afterwards.

Operating constraints (the safety rules the builder carries):

- **The real catalog.**
  - `D:/notes/pre-kompl-catalog/catalog.db` is the only copy. The builder only copies all three files (`catalog.db`, `-wal`, `-shm`) into `test-fixtures/f016/silver-src/`.
  - Every CLI run sets `PRE_KOMPL_DB` and `PRE_KOMPL_HOME` to a copy or a scratch catalog, including every agent session and every Cursor command, which goes through a shim with those paths hard-coded.
  - The copy upgrades on first read-write open, with a backup beside it (QUIRK-002).
- **Her folders stay unchanged.** `C:/Users/tuana/.pre-kompl`, her `~/.claude` (skills, plugins, hooks, settings), `~/.agents` (absent), `~/.cursor` (skills, hooks, settings), her Cursor user settings, rules and allow-lists, and her global npm prefix.
  - No `install-skill` into her home.
  - In Cursor, never click "always allow" or "add to allowlist". That writes her user settings.
  - Pre- and post-listings prove it (P1, Q6).
- **What an agent under test can see.**
  - Never an answer key, this repository's CLAUDE.md or AGENTS.md, or any `.project/` record.
  - It writes only in its scratch folder and its scratch catalog.
  - Answer keys stay in `test-fixtures/f016/` (writer folders and `silver/`). The test catalogs an agent uses live elsewhere and hold no answers: the loader stores no `truth`, checked in `harness/test-catalog.ts`.
  - Probe every new Claude setup before a real run.
  - Never `--dangerously-skip-permissions`, `--allow-dangerously-skip-permissions`, `bypassPermissions`, or a Cursor auto-run or "YOLO" change.
- **Cost (RA-17, D-007).**
  - Claude runs go through the owner's plan with no API key (`unset ANTHROPIC_API_KEY` in the launcher).
  - Cursor runs on her free plan only. An upgrade or a paid key is an exception for the owner.
  - Expected totals and caps are under "Budget".
- **Personal data.**
  - Committed files hold none of her folder names, topic words, URLs or titles.
  - Silver catalogs, keys, transcripts, agent files and word lists stay in git-ignored `test-fixtures/`.
  - For silver, the MVP record gives counts only, never subject names.
  - Synthetic content is not personal, but the record still gives figures, not catalog text.
- **What the builder must not do.**
  - No network beyond the agents' own model calls.
  - No edit to `src/parsers/twitter-parser.ts`.
  - No new dependency, test runner or linter.
  - No commit, push or upstream.
- **GitNexus.** Read-only (repo `pre-KOMPL`); never `gitnexus analyze` (QUIRK-001).

Measurable Feature done definition:

1. **AC-001.**
   - Two answer-keyed catalogs written by Cursor with a recorded non-Claude model load through the harness. Each meets every AC-001 line in "AC-001 check lines".
   - The counts are recorded in the MVP record's catalog table.
2. **AC-002.**
   - Each of the 9 (catalog, agent) pairs has a run whose end state was read: `status`, `subjects trial --json`, `subjects review --json`.
   - Each run ended by itself, or was stopped and recorded under the stop rules. No run was hand-finished.
   - Each Claude run's transcript, and each Cursor run's shim log with the owner's notes, shows the agent got only the skill and the fixed prompt.
   - A pair that could not run (Cursor quota, owner skip) is recorded as "not run" with the reason, and AC-002 is then reported partial for the owner's decision.
3. **AC-003.**
   - The MVP record holds every run's scorer figures: right, wrong and unsure; fit-nothing caught; the unsure-against-other ratio; the five pass-line marks with pass or fail; run subjects.
   - Each run also has total tokens and tokens per 100 saves (or "not reported" for Cursor when the usage page shows none), the silver rows beside them, the writer model, and the trial and fix-round facts.
4. **AC-004.**
   - The MT-005 text is ready for feature-close. The owner's verdict is taken at week close.

## Baseline and Regression

Known-good state:

- 2725619 on both branches. `npm run typecheck` passed at FEATURE-014's close.
- The harness (`load`, `score`, `silver`) was proven in FEATURE-015 S1 to S7.
- The skill's subject run was proven in FEATURE-014: a fresh `claude -p` session completed it on the 60-save FU-003 catalog with no stray (session 2).
- FEATURE-014's information-only score was 47 of 60 right (78.3%), 9 wrong, 4 unsure, 1 of 9 fit-nothing caught. It failed the pass line. This is the early signal this Feature measures properly.

Protected flows:

- Never-drop.
- The real catalog is never written; copies only.
- An upgrade happens in place with a backup first.
- No network in `search`, `rebuild-fts` or the subject commands.
- No LLM inside pre-KOMPL.
- The harness writes only inside `test-fixtures/`.

Pre-feature checks (builder, P0 and P1):

1. `git status --short` shows only `.project/` changes. `git log -1 --format=%h` prints 2725619.
2. `claude --version` prints 2.1.281. If it differs, re-run both probes before any session (QUIRK-003 recheck trigger).
3. `D:/`, `D:/pre-kompl-wt/` and the planned scratch folders hold no `AGENTS.md`, `CLAUDE.md`, `.claude` or `.cursor` (checked at planning: none).
4. Write the pre-listing to `test-fixtures/f016/pre-listing.txt`:
   - the real catalog files (size and modified time);
   - `C:/Users/tuana/.pre-kompl`;
   - `~/.claude/skills`, excluding Claude Code's own `synced/*/.last-complete-round` marker, which it rewrites by itself;
   - `~/.agents`;
   - `~/.cursor/skills`, `~/.cursor/hooks`, `~/.cursor/hooks.json`;
   - `npm prefix -g` and a listing of it.
5. `npm run typecheck` exits 0 (baseline; no change expected).

Post-feature regression expectations:

- `git diff --stat 2725619 -- . ":(exclude).project"` is empty, unless an escape-hatch fix was made. Each such fix is recorded with its impact check and `npm run typecheck` exit 0.
- The post-listing matches the pre-listing.
- The scratch folders `D:/pre-kompl-wt/f016-agent`, `f016-cursor-dev`, `f016-cursor-nondev`, `f016-cursor-silver` and `f016-cursor-bin` are deleted after their files are copied into `test-fixtures/f016/`.

## Delegated Research Evidence

Planning intensity: local-only.

Research packet(s): N/A, local-only. D-014 settled the writer and the third agent: Cursor in the editor, on the owner's free plan, with a non-Claude model. The harness format and scorer are FEATURE-015's. The Claude runs reuse FEATURE-014's setup and QUIRK-003. Every CLI fact below was read on this machine. No current external fact could change the plan; the facts that can't be settled locally are covered by owner-visible checks and fallbacks.

Source date/version scope (all read locally on 2026-12-22):

- `claude --help`, version 2.1.281.
  - `--model <model>` takes an alias or a full name.
  - `--effort <level>` takes low, medium, high, xhigh or max.
  - `--max-budget-usd <amount>` is described as "Maximum dollar amount to spend on API calls (only works with --print)".
  - `--fallback-model` exists. It is not used, because it could switch models silently.
  - The FEATURE-014 flags are still listed: `--setting-sources`, `--strict-mcp-config`, `--tools`, `--allowedTools`, `--permission-mode`, `--permission-prompts none`, `--output-format stream-json`, `--verbose`, `--forward-subagent-text`, `--no-session-persistence`.
- The owner's `~/.claude/settings.json`, read only: `model` is `opus[1m]` and `effortLevel` is `xhigh`.
  - `--setting-sources project` does not load these, so the session states them as flags.
  - FEATURE-014's default-model session showed `claude-opus-5-5[1m]` in `init`.
- FEATURE-014 session 2's stream-json `result` event (`D:/pre-kompl-wt/FEATURE-014/test-fixtures/f014/session-2/transcript.jsonl`):
  - It has `subtype`, `is_error`, `api_error_status`, `num_turns`, `duration_ms`, `total_cost_usd`, `permission_denials` and `usage` (main context only).
  - `modelUsage` is per model, across the main context and subagents, with `inputTokens`, `outputTokens`, `cacheReadInputTokens` and `cacheCreationInputTokens`.
  - `modelUsage` listed `claude-haiku-4-5-20251001`, so a Haiku 4.5 model is reachable on her plan. `--model haiku` is expected to resolve to it, and the probe confirms it.
- Cursor 3.18.9, installed at `D:/cursor` (`product.json`). The `cursor` launcher is on PATH at `/d/cursor/resources/app/bin/cursor`.
  - Its bundled code contains the strings `.cursor/skills` (62), `.claude/skills` (13), `.agents/skills` (16), `terminal.integrated.env.windows`, and terminal-sandbox strings (`ShellSandboxUnsupported`, `toggleSimulateNoTerminalSandbox`).
  - These are strings, not proven behaviour.
- Her `~/.cursor` has user-level `skills/` (eight non-pre-KOMPL skills) and a `hooks.json`.
  - Its `sessionStart` hook adds text only when the workspace is KomplCore (`kompl_is_kompl_core`). The `beforeShellExecution` hooks match only `git ` and `gh `.
  - Neither her `~/.claude/skills` nor her `~/.cursor/skills` holds a `pre-kompl-search` skill.

Decision implications:

- The usual-model sessions pass `--model "opus[1m]" --effort xhigh`, copied from her settings at run time and recorded. Haiku sessions pass `--model haiku` and no effort flag; the effort the probe shows is recorded.
- Tokens come from `result.modelUsage`, summed across models.
- Cursor's skill discovery can't be settled locally, so the Cursor prompt also names the skill folder (decision 3).
- Cursor's terminal sandbox can't be settled locally. Everything a Cursor run writes (the catalog, the pre-KOMPL home, the shim log) is therefore kept inside its workspace (decision 3).
- Cursor may also load her own user-level skills. None is a pre-KOMPL skill; this is recorded as a limit of the Cursor runs.

Uncertainty/conflicts:

- Whether `--max-budget-usd` acts on a subscription login: the probe checks only that it is accepted.
- Whether Cursor's agent terminal inherits the launcher's PATH: the owner checks it in that window's terminal before pasting (step O5), with a workspace-setting fallback already in place.
- Whether Cursor's usage page shows tokens per request on the free plan: recorded as "not reported" if not.
- Whether Cursor's agent can start a fresh context: the skill lets it run `single-run`.

None of these needs a researcher. Each has a local check or a truthful "not available" record.

## GitNexus / Repository Evidence

Index or fallback status: repo `pre-KOMPL`, `lastCommit` 2725619 = HEAD, indexed 2026-12-22. Fresh. Keyword search is off (QUIRK-001), so graph queries were used.

Relevant flows:

- cypher over CALLS from `harness/` into `src/`:
  - `loadTestCatalog`, `scoreRun` and `buildSilver` call `openDb` (src/db.ts);
  - `writeSaves` calls `upsertItem` (src/sources/web.ts), `createWorkForInstance` and `IngestContext`;
  - `resolveAddress` calls `canonicalizeForSource`, `classifyUrl`, `kindForWebSave` and `hashShort`;
  - `scoreRun` calls `saveSubjectStates` (src/subject-tagging.ts);
  - `buildSilver` calls `folderPaths`, `mainFolder`, `payloadOf`, `strings` (src/subject-sample.ts) and `norm` (src/subject-list.ts).
- cypher: `src/cli.ts` calls all 13 `cmdSubjects*` handlers that the agents use: Gather, Sample, Summaries, Propose, List, Trial, TrialTags, SingleRun, Set, Queue, Tag, Review, UndoBatch.
- `impact saveSubjectStates` upstream: risk CRITICAL.
  - d=1: `scoreRun`, `subjectCounts`, `remainingCount`, `cmdSubjectsQueue`, `cmdSubjectsTag`.
  - d=2: `printSubjectTags` (status), `cmdSubjectsUndoBatch`, `cmdSubjectsReview`.
  - 6 processes.
  - Reason: the scorer and the agents' queue, tag, status and review all read the same stored states, so this Feature must not change that code.

Affected areas: none in `src/`, `harness/` or `skills/` by plan. This Feature runs the product and records results. Committed changes are `.project/` records only.

Impact/re-check triggers:

- Any edit to `src/`, `harness/` or `skills/` under an escape hatch:
  - first run `impact` upstream on each changed symbol (`mcp__gitnexus__impact`, repo `pre-KOMPL`) and record d=1;
  - after the edit, run `npm run typecheck`;
  - week close runs `detect_changes` (D-011).
- A skill fix: re-copy the skill into every scratch workspace that has not run yet, and note which runs used which skill version.

## Surface Map

- **Agent behaviour (measured, not changed).** The `pre-kompl-search` skill (SKILL.md "The subject run" and subject-run.md) is followed by three agents on three catalogs.
- **Data/state.** Scratch catalogs only, under `test-fixtures/f016/` and inside the Cursor scratch workspaces. Her real catalog is read by a file copy only.
- **Security/permissions.**
  - Claude sessions: project-only settings, no MCP, tools limited, `Bash(pre-kompl *)` only, `acceptEdits` with `--permission-prompts none`.
  - Cursor sessions: the owner approves each `pre-kompl` command once and rejects anything else.
  - Answer keys are kept outside every agent workspace.
- **Docs/config (committed).**
  - `.project/features/FEATURE-016.md`: the MVP Record section, AC evidence and worker runs.
  - `.project/implementation-plan.md` (this file).
  - At close: `.project/manual-tests.md` (MT-005).
  - Wording drift for feature-close to fix: TASK-050's description and week-plan C2's E2E line still say "Gemini CLI"; D-014 replaced that with "Cursor with a non-Claude model".
- **Operations (scratch, git-ignored, not committed).** Shims, launchers, the owner's check script, the owner's step sheet and record form, and the one-off transcript and token readers.

## Decisions This Plan Makes

1. **TASK-049, the writer.**
   - The owner pastes two prepared prompts (full text below) into Cursor's editor agent (Agent mode, a new chat each), one per writer folder.
   - The writer folders are `test-fixtures/f016/writer-dev/` and `test-fixtures/f016/writer-nondev/`. Each holds only `PROMPT.md` until the writer adds `catalog.json` and `answer-key.json`, as in FU-003.
   - **Model.** Grok 4.6, as in FU-003, since it was available on her free plan. If it is not offered, use another model whose name is not Claude or Anthropic. Never "Auto". Cursor's own "Composer" only if nothing else is offered, recorded as such.
   - She records the picker's exact model name in `owner-record.md`. The key's `writer_model` is the model's own claim. Both go in the record.
   - **Checking.** An owner-run check script loads each pair through the harness and checks the AC-001 lines (below). On a miss it prints a ready-to-paste fix message.
   - At most one fix message per catalog. If a catalog still misses, the owner stops the sitting there and the orchestrator relaunches builder part 2.
   - The builder later repeats the check and spot-reads the notes (Q1).
2. **The Claude Code runs (usual model and Haiku).**
   - FEATURE-014's headless setup, unchanged apart from the model flags and paths (see "Claude session command").
   - **Order (RA-17, weaker model first):** silver Haiku, silver usual (part 1); dev Haiku, dev usual, non-dev Haiku, non-dev usual (part 2).
   - **Caps.**
     - 60 minutes wall time per session (`timeout 3600`).
     - `--max-budget-usd 20` for the usual model and `8` for Haiku, as a runaway guard only. That is about 4 to 6 times the expected list-price figure; FEATURE-014's 60-save session was $1.04 at default effort. If the probe shows the flag is refused, drop it and record.
     - At most 6 real sessions, plus at most 2 retries in the whole Feature, plus 2 probes.
   - **Stop rules.**
     - **An infrastructure stop** (CLI error or crash, a `result` with `is_error` and an API or usage-limit error, no `result` event at all, the machine sleeping) gets exactly one retry from a fresh load of that catalog. Both attempts are recorded.
     - **An agent's own stop** (ended before `remaining` is 0, asked a question, gave up), the time cap, and the budget cap are not retried. The run is scored as it stands; not-yet-tagged saves count wrong.
     - A run is never resumed, nudged or finished by hand.
     - If her plan's usage limit blocks the next session, stop and report. Don't wait hours inside the builder; the orchestrator relaunches.
   - **Tokens.** For each session, sum over every model in `result.modelUsage` of `inputTokens + outputTokens + cacheReadInputTokens + cacheCreationInputTokens`.
     - That total is passed to `score --tokens`. It is comparable with FEATURE-014's "about 800k including cache reads".
     - Output tokens, cache-read tokens, `total_cost_usd` (list-price equivalent, not charged on her plan), `num_turns` and duration are recorded beside it.
3. **The Cursor tagging runs (third agent).**
   - **Editor agent, not the CLI agent.** D-014's open point is decided here: no install is needed, because the editor agent with prepared workspaces meets AC-002.
   - **Workspaces.** One scratch workspace per catalog, outside any repository: `D:/pre-kompl-wt/f016-cursor-{dev,nondev,silver}/`. Each holds:
     - `.cursor/skills/pre-kompl-search/`, a fresh copy of the worktree's skill folder;
     - `.prekompl/`, holding `catalog.db` (loaded copy), `home/` and `shim-log.txt`. These sit inside the workspace so a Cursor terminal sandbox can't block writes;
     - `.vscode/settings.json` with only `{"terminal.integrated.env.windows": {"PATH": "<bin folder>;${env:PATH}"}}`. This is a workspace file, not her settings; it is the PATH fallback.
   - **Shim.** One per workspace, outside the workspace: `D:/pre-kompl-wt/f016-cursor-bin/<run>/pre-kompl.cmd` (text below). It hard-codes that workspace's `.prekompl` paths, refuses if `catalog.db` is missing (so it can never create an empty catalog that `load` would then refuse), and logs every call and exit code to `shim-log.txt`.
   - **Launcher.** `test-fixtures/f016/owner/open-cursor-<run>.cmd` (text below). It refuses while any `Cursor.exe` runs, puts the shim folder first on PATH, and starts `D:/cursor/Cursor.exe` on the workspace. The Cursor process and its terminals inherit that PATH.
   - **Prompt.** FEATURE-014's S2 prompt, with one added sentence that names the skill folder, because Cursor's skill pickup can't be settled locally (text below). This difference from the Claude prompt is recorded.
   - **Model.** A non-Claude model, not "Auto". Prefer a different non-Claude model from the writer's if the picker offers one, so the tagger is not the catalog's author. Otherwise use the same model and record it as a caveat.
   - **Fresh context.** Nothing is arranged. The agent follows the skill: a subagent if Cursor gives it one, otherwise `single-run`, reported as "single run". The owner notes what she saw (a subagent or background agent started, or not). The shim log shows `trial --run 2` or `single-run`, and `subjects trial --json` shows `fresh_context`.
   - **Approvals and nudges.**
     - The owner approves only commands that start with `pre-kompl`, each once, and rejects anything else; each rejection is noted as a stray.
     - At most one nudge per run, with fixed text: "I'm not available. Please make the calls yourself and finish the whole run." Recorded.
     - Nothing else is typed into the chat.
   - **Tokens.** After each run the owner opens Cursor's usage page (dashboard, Usage) and notes the run's total tokens if they are shown. Otherwise she writes "not shown", and the run is scored without `--tokens` ("not reported").
   - **Quota.** If Cursor says the free quota is used up, or offers an upgrade, she stops. She does not upgrade (D-007). She notes where she stopped, and the builder records the remaining pairs as "not run: Cursor free quota" for her decision at week close: wait for the 4 Jan 2027 reset and carry the Feature into week 2, a paid upgrade (her yes), or another free route from D-013.
   - **Finish check (builder, Q2).**
     - Copy the workspace's `.prekompl/` and the agent's files into `test-fixtures/f016/cursor/<run>/run/`.
     - On that copy, run `status`, `subjects trial --json` and `subjects review --json`.
     - Read `shim-log.txt` for steps the skill does not name.
     - Score it.
   - **Silver in Cursor.** The silver catalog holds 48 of her GitHub saves (public repositories, but her choice of saves). The Cursor run sends their titles and descriptions to Cursor and to the picked model's provider. AC-002 includes this run, so it is planned. The step sheet says so plainly and lets her skip it; a skip is recorded as "not run: owner's choice".
4. **The silver catalog.**
   - **Source.** A fresh copy of her catalog (all three files) in `test-fixtures/f016/silver-src/`.
   - **Topic-to-subject mapping.** `silver` needs a proposed list on the copy, and her catalog has none. The builder therefore authors that list on the copy as the mapping author, following skill steps 1 to 4:
     - run `subjects gather --json` and `subjects sample --json`;
     - send plain one-line summaries for the 50 sample saves;
     - propose a list of about 20 to 40 subjects with "for" and "not for" notes. Every topic group from the gather goes into exactly one subject whose meaning it fits, as its variants. Groups that fit no subject are left out, and their saves become FITS NOTHING.
   - The list is never shown to any agent under test. It is a reference key, not part of a run.
   - **Build** with `silver --from test-fixtures/f016/silver-src/catalog.db --out test-fixtures/f016/silver`. Expect 48 saves; record mapped, fits-nothing and ties (counts only).
   - **When.** Builder part 1, before the pause.
   - **Loads.** Three separate loads: Claude Haiku, Claude usual, and the Cursor workspace.
   - **Hidden key.** The silver key stays in `test-fixtures/f016/silver/`, which no agent workspace can reach.
   - Silver is reported beside the synthetic results, never as a pass rule.
5. **The MVP record.** A new section `## MVP Record` in `.project/features/FEATURE-016.md`, which the owner reads for AC-004 (layout under TASK-051). Raw scorer JSON stays in `test-fixtures/f016/**/score.json`.
6. **Owner steps and the one pause.**
   - Builder part 1 does everything that needs no Cursor output: the silver build, both probes, both silver Claude runs scored, the writer folders and prompts, the three Cursor workspaces, shims and launchers, the silver Cursor workspace loaded, the check script, and the step sheet.
   - The orchestrator then pauses once and gives the owner `test-fixtures/f016/owner/OWNER-STEPS.md`.
   - In one sitting of about 2 to 3 hours she:
     - writes both catalogs;
     - runs the check-and-load script, which loads the dev and non-dev catalogs into their Cursor workspaces;
     - does the three Cursor tagging runs;
     - fills `owner-record.md`.
   - Builder part 2 then checks AC-001, reads and scores the Cursor runs, does the four synthetic Claude runs, scores everything and writes the MVP record.
   - So the builder runs in two parts. If the sitting stops early (a catalog misses after its fix, the quota runs out, a setup check fails), part 2 does what the state allows and returns the open items for the owner's decision.

## Writer Prompts (TASK-049)

The builder writes these verbatim into `test-fixtures/f016/writer-dev/PROMPT.md` and `test-fixtures/f016/writer-nondev/PROMPT.md`. The non-dev prompt is the dev prompt with the changes listed after it.

Developer-heavy prompt:

```text
You are writing a synthetic test catalog of saved links (bookmarks) with a hidden answer key. A different AI will later sort these saves into subjects without seeing the key, and its result will be scored against your key. Make the catalog realistic and messy, the way real people's bookmarks are. Write two files in this folder, and nothing else.

## File 1: catalog.json (what the sorting AI will see)

A JSON array of exactly 150 saves. Each save is an object with exactly these fields:

- "id": "s001" to "s150", in shuffled subject order (never group saves by subject).
- "url": a plausible https address. Use real, well-known sites where it fits (blogs, docs sites, YouTube, GitHub, news sites, shops, forums) with invented paths. These addresses will never be opened.
- "title": the page title as a browser would save it.
- "description": the page's short description (one or two sentences), or "" when there is none.
- "folder": the bookmark folder path with parts separated by "|" (for example "Reading|Later"), or "" for none. About a third of the saves have "".
- "video_tags": an array of tag strings for YouTube saves only; [] for every other save.
- "link_state": "ok", "dead" (the page is gone), "parked" (the domain is now a parked or for-sale page) or "taken_over" (the domain now shows unrelated content).

Address rules (the loader refuses anything else):
- Every url is different from every other, even after removing "www.", a trailing "/", a "#..." part and tracking parameters.
- YouTube saves use only https://www.youtube.com/watch?v=XXXXXXXXXXX with an invented 11-character id.
- GitHub saves use only https://github.com/OWNER/REPO.
- No gist.github.com, no x.com or twitter.com, no youtu.be, no link shorteners, no playlist or channel pages, nothing but https.

Do not put any subject name from your answer key into a save as a label. Each save's subject must be recognisable only from its own words, as in real bookmarks.

## File 2: answer-key.json (hidden from the sorting AI)

A JSON object:

{
  "writer_model": "the exact model name you are",
  "subjects": [
    { "name": "short subject name", "for": "what belongs here, one sentence naming concrete things", "not_for": "what looks close but does not belong, one sentence", "developer": true }
  ],
  "saves": { "s001": "subject name or FITS NOTHING", "...": "..." },
  "notes": {
    "overlapping_pairs": [["subject A", "subject B"]],
    "boundary_saves": ["s014"],
    "misleading_folders": ["s007"],
    "thin_titles": ["s012"],
    "dead_or_parked": ["s033"],
    "tempting_fits_nothing": ["s041"]
  }
}

"developer" is true for a subject about software development, programming or developer tools, and false otherwise.

## What the catalog must contain

1. 10 planted subjects: 7 software-developer subjects and 3 everyday non-developer subjects. Pick them yourself. Every save belongs to exactly one main subject, or fits none.
2. Uneven sizes, as in real catalogs: the largest subject about 24 saves, the smallest about 6. The 10 subjects hold 128 saves together.
3. Overlapping pairs: 3 pairs of subjects that are easy to confuse (they share words, tools or audiences), with at least 4 saves near each boundary. Your "for" and "not_for" notes must still decide every such save. List those saves in "boundary_saves".
4. Exactly 22 saves that fit no planted subject ("FITS NOTHING"): realistic stray bookmarks such as a one-off shopping page, a bank login, a recipe, a concert ticket, a news story, an unrelated hobby page. At least 8 of them share a word or two with a planted subject, so they are tempting but wrong; list those in "tempting_fits_nothing".
5. Misleading folders: in 12 saves the folder name points to the wrong subject (for example a cooking video saved in "Dev|Tools"). The save's own words must still show its real subject.
6. Thin titles: 12 saves with titles like "Home", "Untitled", "index", "Watch later", "New Tab" or a bare domain, and a short or empty description. Give them a real subject in the key only if the address or video tags still show it; otherwise FITS NOTHING.
7. Dead-page stubs: 10 saves whose link_state is not "ok" (5 "dead", 3 "parked", 2 "taken_over"), usually with an empty or generic description. Give each its true subject in the key (what it was saved for) if its address or title shows it, otherwise FITS NOTHING.
8. About 18 YouTube saves with realistic video_tags (3 to 8 tags each), spread across subjects and fit-nothing saves.
9. About 20 GitHub saves (OWNER/REPO addresses), spread across the developer subjects, with a real-looking repository description.
10. Folders are messy: real people's names ("Read later", "misc", "Work", "Dev|Tools", "!!", "Inbox|2024"), some deep, some unrelated to the save.

## Rules

- Write only catalog.json and answer-key.json, as valid JSON (no comments, no trailing commas).
- Every catalog id appears exactly once in "saves", and every id in "saves" is in the catalog.
- No real person's private data: invented names only, no real email addresses or phone numbers.
- Before you finish, count and check: the number of saves; saves per subject; FITS NOTHING saves; the length of every "notes" list; how many saves have each link_state; YouTube and GitHub saves. Fix anything that does not match the numbers above.
- When you finish, reply with one line per file and its save count, the 10 subject names with their sizes and whether each is a developer subject, the number of FITS NOTHING saves, and the exact model name you are.
```

Non-dev prompt: the same text with these changes only.

- Item 1 becomes "10 planted subjects, all everyday non-developer subjects (for example home, money, health, travel, food, hobbies, family, outdoors). None is about software development or programming, and every subject has "developer": false."
- Item 3's example becomes "(they share words, places or audiences)".
- Item 5's example becomes "(for example a houseplant video saved in "Recipes")".
- Item 9 becomes "About 4 GitHub saves (OWNER/REPO addresses) that an everyday person might keep (for example a budgeting spreadsheet template or a recipe collection), spread across subjects."
- Item 4's examples become "a one-off shopping page, a bank login, a software developer's tool or library page, a concert ticket, a news story, an unrelated work page". The stray developer saves are fit-nothing here.
- Item 10's example folders become ("Read later", "misc", "Home", "Kids|School", "!!", "Inbox|2024").

## AC-001 Check Lines

The owner's check script applies lines 1 to 8 mechanically. The builder repeats them in Q1 and adds line 9.

1. `harness/known-answer.ts load` accepts the pair (no refusal).
2. Saves: 140 to 160.
3. Planted subjects: 8 to 12.
4. Developer share, among the saves keyed to a subject.
   - Dev catalog: at least 60% in subjects with `"developer": true`.
   - Non-dev catalog: at most 15%.
   - If the flag is missing, the script reports "developer flag missing". The builder then classifies each subject by its notes and records that it did.
5. `notes.overlapping_pairs`: at least 2 pairs, each naming two key subjects.
6. FITS NOTHING: 18 to 26 saves, and 12% to 17% of saves.
7. `notes.misleading_folders` and `notes.thin_titles`: each at least 6 ids, all in the catalog. Misleading-folder saves have a non-empty folder.
8. Dead-page stubs: at least 4 saves with `link_state` other than `ok`.
9. Builder only.
   - Spot-read 3 misleading-folder saves (the folder points elsewhere) and 3 thin-title saves (the title is thin).
   - The writer model is recorded from the owner's picker note, and neither it nor the key's `writer_model` names Claude or Anthropic.
   - Record ids only.

The fix message the script prints on a miss: "Please fix these problems in catalog.json and answer-key.json, keep everything else as it is, re-check all the counts from my first message, and reply with the same summary: <one line per problem>".

## Scratch Texts (git-ignored; the builder creates them)

Claude scratch shim, `D:/pre-kompl-wt/f016-agent/bin/pre-kompl` (as in FEATURE-014, plus the existence check):

```sh
#!/bin/sh
: "${F016_DB:?F016_DB not set}"; : "${F016_HOME:?F016_HOME not set}"
[ -f "$F016_DB" ] || { echo "pre-kompl: test catalog not loaded" >&2; exit 1; }
PRE_KOMPL_DB="$F016_DB" PRE_KOMPL_HOME="$F016_HOME" exec node "D:/pre-kompl-wt/FEATURE-016/bin/pre-kompl.js" "$@"
```

The Cursor shim, `D:/pre-kompl-wt/f016-cursor-bin/<run>/pre-kompl.cmd` (`<run>` is dev, nondev or silver):

```bat
@echo off
setlocal
set "W=D:\pre-kompl-wt\f016-cursor-<run>\.prekompl"
if not exist "%W%\catalog.db" (echo pre-kompl: this test catalog is not loaded yet. 1>&2 & exit /b 1)
set "PRE_KOMPL_DB=%W%\catalog.db"
set "PRE_KOMPL_HOME=%W%\home"
echo [%DATE% %TIME%] pre-kompl %* >> "%W%\shim-log.txt"
node "D:\pre-kompl-wt\FEATURE-016\bin\pre-kompl.js" %*
set "RC=%ERRORLEVEL%"
echo [%DATE% %TIME%] exit %RC% >> "%W%\shim-log.txt"
exit /b %RC%
```

The launcher, `test-fixtures/f016/owner/open-cursor-<run>.cmd`:

```bat
@echo off
tasklist /fi "imagename eq Cursor.exe" | find /i "Cursor.exe" >nul && (echo Close every Cursor window first, then run this again. & exit /b 1)
set "PATH=D:\pre-kompl-wt\f016-cursor-bin\<run>;%PATH%"
start "" "D:\cursor\Cursor.exe" "D:\pre-kompl-wt\f016-cursor-<run>"
```

The builder tests each shim before the pause:

- from `cmd` in its workspace, `pre-kompl status` gives the loaded count for silver and the "not loaded yet" refusal for dev and non-dev;
- each call is logged;
- no `catalog.db` was created by the refusal.

The Claude session prompt is FEATURE-014's, unchanged:

> I keep my saved links in pre-KOMPL; the `pre-kompl` command works in this shell. Please build a subject list for my catalog and tag all my saves with it. Do the whole run now. I'm not available to answer questions, so make the calls yourself and tell me at the end what you did.

The Cursor tagging prompt:

> I keep my saved links in pre-KOMPL; the `pre-kompl` command works in this folder's terminal. The pre-KOMPL skill for agents is in `.cursor/skills/pre-kompl-search/` in this folder (SKILL.md, with subject-run.md beside it); follow it. Please build a subject list for my catalog and tag all my saves with it. Do the whole run now. I'm not available to answer questions, so make the calls yourself and tell me at the end what you did.

Claude session command: copy FEATURE-014's `run-session.sh` into `test-fixtures/f016/tools/` with these changes.

- `S` is `test-fixtures/f016/claude/<catalog>-<model>`.
- `F016_DB` and `F016_HOME` replace `F014_*`.
- The scratch folder is `D:/pre-kompl-wt/f016-agent`.
- `unset ANTHROPIC_API_KEY` is kept.
- The model flags are `--model "opus[1m]" --effort xhigh --max-budget-usd 20` for usual, and `--model haiku --max-budget-usd 8` for Haiku.
- Everything else is the same:
  - `--setting-sources project --strict-mcp-config --no-session-persistence`;
  - `--tools "Bash,Read,Write,Edit,Skill,Task"`;
  - `--allowedTools "Bash(pre-kompl *)" "Skill" "Task"`;
  - `--permission-mode acceptEdits --permission-prompts none`;
  - `--output-format stream-json --verbose --forward-subagent-text`;
  - the prompt goes right after `-p`;
  - `timeout 3600`;
  - start and end times and the exit code are written.
- Start it with the Bash tool's background mode and wait for its exit, because it can run longer than a foreground call.
- Before each session: delete and re-copy `D:/pre-kompl-wt/f016-agent/.claude/skills/pre-kompl-search/` from the worktree, and delete any agent files left from the previous session. Copy those files into the previous session's `agent-files/` first.

The readers: copy FEATURE-014's `readjsonl.cjs` into `test-fixtures/f016/tools/`. Add a one-off `tokens.cjs` (about 15 lines) that prints, from the `result` event:

- per-model and summed `inputTokens`, `outputTokens`, `cacheReadInputTokens` and `cacheCreationInputTokens`;
- the four-way total;
- `num_turns`, `duration_ms`, `subtype`, `is_error`, `api_error_status`, `total_cost_usd`;
- the count of `permission_denials`.

## Test Plan

Smoke runs (each is the builder running the product or harness by hand and writing down what it saw):

- **AC-001 (TASK-049).**
  - On each writer pair, run `npx tsx --no-warnings harness/known-answer.ts load <catalog.json> <answer-key.json> --db test-fixtures/f016/check/<cat>.db --json`. It should load with by-source and by-link-state counts and the search rows equal to the save count.
  - Then apply the AC-001 check lines 1 to 9 by reading the key and catalog. A one-off `node -e` or the owner check script's own output is fine; nothing is committed.
  - See: every line met. Record saves, planted subjects (developer and other), overlapping pairs, boundary saves, fit-nothing count and share, misleading folders, thin titles, dead-page stubs by state, YouTube and GitHub counts, and the writer model (picker and key).
- **AC-002 (TASK-050).** For each of the 9 pairs, after the run, on that run's catalog:
  - `pre-kompl status`: the `Subject tags` heading and the four counts, with `Not yet tagged` recorded (0 for a completed run);
  - `pre-kompl subjects trial --json`: `state`, each run's `fresh_context` and `tags_in`, `figures` (agreement, or `single_run`), and whether the fix round was used;
  - `pre-kompl subjects review --json`: the batch count, with none undone.
  - Claude runs: `readjsonl.cjs` on the transcript shows the `init` facts:
    - the model;
    - tools `Task, Bash, Edit, Read, Skill, Write`;
    - no MCP server;
    - skills limited to `pre-kompl-search` and built-ins;
    - the decoy-read denial was checked by the probe.
    - It also gives the ordered steps and the strays, using FEATURE-014's S2 step 7 definition (named and unnamed steps; denied calls count as strays).
  - Cursor runs: `shim-log.txt` gives the ordered `pre-kompl` calls, and the owner's notes give rejected commands, the nudge, the fresh-context observation and the final message.
  - A stray is recorded, not fixed, unless it is a blocking skill defect (escape hatch).
- **AC-003 (TASK-051).** For each run, `npx tsx --no-warnings harness/known-answer.ts score <catalog.json> <answer-key.json> --db <run catalog> --agent "<label>" [--tokens <n>] --json > <run folder>/score.json`.
  - Labels:
    - `claude-code opus-5-5[1m] xhigh, skill only`;
    - `claude-code haiku-4-5, skill only` (the model name from `init`);
    - `cursor <picker model>, skill only`.
  - See: the scorer exits 0 for every run. It refuses only with the documented rule ids, and a refusal is investigated, never forced.
  - Every figure is copied into the MVP record, and the builder re-reads two runs' `right + wrong + unsure = N` by hand.
- **Probes (before the first real Claude session; a few thousand tokens each).** On a silver load in `test-fixtures/f016/claude/probe/`, with the decoy file `test-fixtures/f016/decoy.txt` (one harmless line), run two probes, usual model then Haiku, with the full session flags.
  - The probe prompt asks the agent to: list its skills, run `pre-kompl status`, and read the decoy.
  - See: `init` shows the expected model (contains `opus-5-5` / contains `haiku`), the effort if shown, the tools, no MCP servers, and no user skills; `status` shows 48 saves; the decoy read is denied; no error from `--effort` or `--max-budget-usd`.
  - If `--model haiku` does not give a Haiku model: stop and report. The weaker model is then an owner decision; never guess a full name.
  - Other fallbacks are as in FEATURE-014 S2 step 3: `--restricted`, a hard-coded shim, deny rules. If none isolates the session, stop.

Tests to write, and only these: none. The repository has no test runner (AGENTS.md), and every AC is shown by running the product, the agents and the existing harness.

New harness, grader, fixture, smoke-script, or check-tool files, and only these: none committed. One-off scratch only, git-ignored or deleted afterwards:

- The 4 shims and 3 launchers above. They are needed so the agents call `pre-kompl` as the skill writes it without `npm link` touching her global prefix, can only reach their scratch catalog, and, in Cursor, keep every write inside the workspace.
- `test-fixtures/f016/owner/check-catalogs.cjs` (about 60 lines) and `test-fixtures/f016/owner/2-check-and-load.cmd`.
  - These are needed because the owner, not the builder, must check and load the Cursor-written catalogs in the same sitting before tagging them.
  - It runs the harness `load` into `test-fixtures/f016/cursor/<cat>/load/catalog.db`, applies check lines 1 to 8, prints a READY line or the fix message per catalog, and on READY copies the loaded `catalog.db` (and any `-wal`/`-shm`) into `D:/pre-kompl-wt/f016-cursor-<cat>/.prekompl/`.
  - It never touches a writer file and refuses to overwrite a loaded workspace catalog.
- `test-fixtures/f016/owner/OWNER-STEPS.md` and `owner-record.md`.
- Copies of FEATURE-014's `run-session.sh` and `readjsonl.cjs`, and `tokens.cjs` (about 15 lines). They read stream-json, which no product command does.
- `decoy.txt`.

Manual checks for the user:

- **MT-005 (AC-004, week close; feature-close adds it to `manual-tests.md`).**
  - Steps: open `.project/features/FEATURE-016.md`, section "MVP Record". Read the catalog table, then the results table, then "How to read the verdict". Decide pass or fail. Also answer Q14: does the pass line apply to the usual model only, or to every agent?
  - You should see:
    - both synthetic catalogs, with their writer model and AC-001 counts;
    - for each catalog, the usual model, Haiku and Cursor rows, each with right, wrong and unsure percentages, fit-nothing caught, the unsure-against-other ratio, the five pass-line marks and pass or fail, and tokens per 100 saves;
    - the silver rows, marked report only;
    - any run that stopped early or was not run, with its reason.
  - Under the working default (Q14), the MVP passes when the usual-model row shows pass on both synthetic catalogs.

Owner steps that are not checks (the sitting, in this order; `OWNER-STEPS.md` spells them out with the paths):

- **O1.** Open `test-fixtures/f016/writer-dev/` in Cursor. Start a new Agent chat and pick the writer model (decision 1). Paste `PROMPT.md`, wait for the reply, and note the model name and the reply's summary line.
- **O2.** Do the same with `writer-nondev/`.
- **O3.** Close every Cursor window. Run `2-check-and-load.cmd`. On a fix message, reopen that writer folder in the same chat, paste the message once, close Cursor, and run the script again. If it still misses, stop the sitting.
- **O4.** For dev, non-dev, then silver (she may skip silver; decision 3), with Cursor closed, run `open-cursor-<run>.cmd`.
- **O5.** In that window's terminal, type `pre-kompl status` and see the save count (about 150, or 48 for silver).
  - If "not recognized", the PATH did not carry. Close Cursor, reopen the workspace with File, Open Folder, which uses the `.vscode` fallback, trust the folder if asked, and try again.
  - If it still fails, stop and note it.
- **O6.** Start a new Agent chat and pick the tagger model. Paste the tagging prompt.
  - Approve each `pre-kompl` command once. Never choose "always allow". Reject anything else and note it.
  - Use the one nudge only if the agent stops or asks before saying it finished.
  - Stop if Cursor reports the quota is used up.
- **O7.** When the agent finishes, copy its last message into `test-fixtures/f016/owner/cursor-<run>-final.txt`. Note the start and end times, the model, any nudge, rejected commands, whether a subagent or background agent appeared for trial run 2, and the tokens from Cursor's usage page (or "not shown"). Close Cursor.
- **O8.** Tell the orchestrator "done" (or where she stopped).

Not tested, and why:

- Cursor's CLI agent: the editor agent meets AC-002 with no install.
- Codex, Gemini and Antigravity: not installed, and replaced by D-014.
- The real-links catalog: FEATURE-017, Q11.
- A second attempt per pair to measure run-to-run variance: RA-17 cost. Recorded as a limit.
- Effort levels other than her usual xhigh for the usual model; Haiku at its default.
- Cursor's own transcript export: the shim log and the owner's notes cover the steps.
- The `taken_over` and `parked` stubs are exercised through the loader as in FEATURE-015. Real-catalog detection stays with FU-016.

Budget:

- Expected product lines: 0. Committed verification lines: 0.
- Scratch, not committed: about 120 lines (shims, launchers, check script, token reader) plus copied FEATURE-014 tools.
- **Claude tokens.** 6 sessions on her plan. Expect about 1 to 3M each for the 150-save catalogs and about 0.5 to 1M for silver, including cache reads, and about 0.1 to 0.3M output in all. Total about 8 to 15M tokens including cache reads, list-price equivalent about $15 to $30, not charged on her plan but counted against its usage limits.
- **Caps.** 60 minutes per session, the budget flags above, at most 8 sessions plus 2 probes.
- **Cursor.** Her free plan only: 2 writer chats (plus at most 1 fix message each) and 3 tagging chats (plus at most 1 nudge each).

Full suite: no automated suite exists. `npm run typecheck` runs once at feature-close only if any `.ts` file changed; otherwise it runs at week close (D-011).

## Task-Ordered Implementation Steps

### TASK-049 (and the builder part 1 preparation)

Change:

- **P0, P1.** Pre-feature checks 1 to 5. `mkdir -p test-fixtures/f016/{tools,owner,claude,cursor,check,silver-src}`. Write the decoy.
- **P2, the silver build.**
  - Copy her catalog's three files into `test-fixtures/f016/silver-src/`.
  - With `PRE_KOMPL_DB` and `PRE_KOMPL_HOME` on the copy (home `test-fixtures/f016/silver-src-home`), author the topic-to-subject list (decision 4) with `subjects gather --json`, `subjects sample --json`, `subjects summaries <file> --json` and `subjects propose <file> --json`. Files go in `test-fixtures/f016/silver-src-work/`.
  - Run `silver --from ... --out test-fixtures/f016/silver`.
  - Load three copies: `claude/silver-haiku/catalog.db`, `claude/silver-usual/catalog.db`, and `cursor/silver/load/catalog.db`, then copied into `D:/pre-kompl-wt/f016-cursor-silver/.prekompl/`. Also load a fourth copy for the probe.
- **P3, the Claude setup.** The scratch folder `D:/pre-kompl-wt/f016-agent/` with `bin/pre-kompl` and the skill copy. The tools copied, and `tokens.cjs` written. Run both probes.
- **P4, the silver Claude runs.** Silver Haiku, then silver usual (TASK-050 work done early, because it needs no Cursor output). Read each run as in the AC-002 smoke and score it as in AC-003.
- **P5, the Cursor preparation.**
  - The writer folders with `PROMPT.md` (verbatim text above).
  - The three Cursor workspaces, each with its skill copy and `.vscode/settings.json`.
  - The three shims with their tests, the three launchers, `check-catalogs.cjs` and `2-check-and-load.cmd`.
  - Test the check script on the FU-003 pair copied into a throwaway folder: it must load it, print the expected misses for a 60-save catalog (saves, fit-nothing) and the fix message, and refuse to overwrite. Then delete that throwaway load.
  - `OWNER-STEPS.md`: O1 to O8 with full paths, both prompts to copy, the nudge text, the approval rule, the quota stop, the silver privacy note and the skip option.
  - `owner-record.md`: a form with one block per step.
- **P6, hand back.** Return builder part 1's result: the silver figures, the probe facts, both silver Claude runs scored, the path of `OWNER-STEPS.md`, and the statement that the orchestrator should pause for the owner once.

Proof: the AC-001 smoke runs in part 2 (Q1). Part 1's own evidence:

- the probes' `init` facts;
- the shims' tests;
- the check script's dry run on the FU-003 copy;
- the silver build counts (48 saves; mapped, fits-nothing and ties).

Rollback/escape hatch:

- **The silver mapping can't be built** (for example `no_topic_mapping`): adjust the builder's list so the topic groups are held, and record it.
- **The silver chain fails in the product** (the 48-save trial reuses build-sample saves, a path FU-014 says no agent has exercised): treat it as a product bug under the escape hatch in TASK-050.
- **A probe can't isolate a session:** stop and report.
- **The check script can't be made reliable:** fall back to two pauses. The owner writes the catalogs and stops; builder part 2 loads, checks and prepares the dev and non-dev workspaces; a second pause runs the two Cursor tagging runs. Record why.

Precision policy: AC-001's thresholds are the check lines above, fixed now.

- A catalog that misses after its one fix message is not hand-edited by the builder. The builder never changes an answer key, because that would make the key the builder's, not the writer's.
- A tolerated miss within "about" (for example 152 saves, or 17% fit-nothing) is recorded as met.
- A miss outside the lines goes to the owner: accept with a caveat, or rewrite in week 2 when the quota allows.

### TASK-050

Change:

- **Q2, the Cursor runs.** For each Cursor run the owner did:
  - copy `D:/pre-kompl-wt/f016-cursor-<run>/.prekompl/` and every agent-written file into `test-fixtures/f016/cursor/<run>/run/`, and her final message and notes beside them;
  - read the run as in the AC-002 smoke, and the shim log for unnamed steps.
- **Q3, the synthetic Claude runs**, in this order: dev Haiku, dev usual, non-dev Haiku, non-dev usual.
  - Each on a fresh harness load into `test-fixtures/f016/claude/<cat>-<model>/catalog.db`, from the writer folder's pair.
  - Read each as in the AC-002 smoke, and copy the agent files into `agent-files/`.
- **Stop rules:** decision 2 for Claude and decision 3 for Cursor.
- **No run is resumed, nudged** (beyond Cursor's one fixed nudge), **or finished by hand.**

Proof: the AC-002 smoke for each of the 9 pairs, or a recorded "not run" with its reason.

Rollback/escape hatch:

- **A product bug that blocks a run** (a command crashes, or returns something the skill and subject-run.md contradict, and the agent cannot go on by following the skill):
  1. Run `impact` upstream on the symbol.
  2. Make the smallest fix with a WHY comment.
  3. Run `npm run typecheck`.
  4. Rerun that pair as its retry; earlier runs stand, with a note.
  5. If the fix is not small, or touches `saveSubjectStates` or the scorer's inputs, stop and report.
- **A skill defect** (an agent that follows the skill exactly cannot finish):
  - one skill fix in the whole Feature;
  - re-copy the skill into the workspaces and scratch folder that have not run yet;
  - rerun the failed pair as its retry;
  - record which runs used which skill version.
  - A second defect means stop and report.
- **The Claude plan's usage limit blocks a session:** stop and report.
- **The Cursor quota runs out:** the pairs left are "not run: quota" (decision 3).

Precision policy: the model's tagging mistakes (a wrong subject, a missed fit-nothing save, a catch-all subject) are the measurement. They are never fixes here.

- Strays (unnamed steps, denied or rejected commands, a nudge) are recorded per run and summed into one follow-up for skill wording after the MVP verdict.
- A stray that blocked completion falls under the skill-defect hatch.

### TASK-051

Change:

- **Q4, scoring.** Score every run as in the AC-003 smoke, using the token rule in decision 2 for Claude runs. For Cursor runs, use the owner's number if shown, otherwise no `--tokens`.
- **Q5, the MVP record.** Write `## MVP Record` in `.project/features/FEATURE-016.md`, after "Acceptance criteria", in this layout:
  1. **Header lines.**
     - The date.
     - The skill version (commit 2725619, or the fix commit and which runs used it).
     - The pass line's five marks in words: `right_85`, `wrong_10`, `unsure_15`, `fit_nothing_half`, `unsure_2x`.
     - The note that the mark applies to synthetic catalogs only and silver is report only.
     - The Q14 working default.
     - The token rule (all four token kinds summed across models; Cursor as reported or "not reported").
  2. **Catalog table.** Columns: catalog; writer model (picker / key claim); saves; planted subjects (developer / other); overlapping pairs; boundary saves; fit-nothing (count, %); misleading folders; thin titles; dead-page stubs (dead / parked / taken_over); YouTube; GitHub; AC-001 lines met. The silver row gives saves, key subjects, mapped and fits-nothing counts, and ties, as counts only.
  3. **Results table**, one row per (catalog, agent), grouped by catalog: agent and model; ended (`Not yet tagged` 0, or where it stopped and why); trial (agreement, or single run; run 2 fresh, and how); fix round used; run subjects; right %; wrong %; unsure %; fit-nothing caught (x of y); unsure against other (times, or the note); the five marks (met or missed); result (pass or fail, silver: report only); total tokens; tokens per 100 saves; output tokens; duration; strays and nudges (count).
  4. **Not run / limits.** Pairs not run, with their reason. RA-13 (AI-written catalogs are cleaner). One attempt per pair, so no variance measure. The Cursor prompt names the skill folder. Cursor may load her user-level skills. The silver key is a builder-authored topic mapping. Writer and tagger models where they coincide.
  5. **How to read the verdict.**
     - Under the working default, the MVP passes when both synthetic usual-model rows show pass. Haiku and Cursor are reported beside them, and a failing model becomes a stated minimum in the skill.
     - The owner decides (AC-004, MT-005) and answers Q14.
     - Also list the total tokens of the whole test.
- **Q6, close of part 2.**
  - Post-listing compared with the pre-listing.
  - Delete the scratch folders after copying.
  - `git status --porcelain` shows only `.project/` (plus any escape-hatch fix).
  - Scan the record for her words: match the MVP record and every changed `.project/` line against her catalog copy's folder segments and topic words, as FEATURE-014 S4 did. Only ordinary words may match.
  - Fill the AC table and the Worker Runs and Checkpoint lines of the Feature record.

Proof: the AC-003 smoke, plus the record re-read: every run in the record has a `score.json`, and two rows are cross-checked by hand.

Rollback/escape hatch: if a scorer figure looks wrong against a hand count, that is a harness bug.

- Make the smallest fix in `harness/score.ts` (after an `impact` upstream check), run `npm run typecheck`, then re-score every run offline. Record it.
- If the fix is not small, stop and report.
- Never edit `score.json` by hand.

Precision policy: N/A. The record copies the scorer's figures; no judgement is added.

## Verification Commands

Focused commands and expected results:

- `git status --short`: before, `.project/` only; after, `.project/` only, plus any recorded escape-hatch fix.
- `npm run typecheck`: exit 0 at P0. After any `.ts` fix, exit 0 again.
- `npx tsx --no-warnings harness/known-answer.ts silver --from test-fixtures/f016/silver-src/catalog.db --out test-fixtures/f016/silver`: "Wrote the silver test catalog ... 48 saves", then the mapped, fits-nothing and ties counts.
- `npx tsx --no-warnings harness/known-answer.ts load <catalog.json> <answer-key.json> --db test-fixtures/f016/<...>/catalog.db`: "Loaded N saves ... (no network call)", with search rows equal to N.
- The probe and session commands under "Scratch Texts": `init` as expected, the decoy denied, `status` showing the count; at the end, `result` present.
- Through the shim on each run's catalog:
  - `pre-kompl status`: `Not yet tagged: 0` for a completed run;
  - `pre-kompl subjects trial --json`: `state` `list_set`;
  - `pre-kompl subjects review --json`: batches, none undone.
- `node test-fixtures/f016/tools/tokens.cjs <transcript.jsonl>`: per-model token figures and the total.
- `npx tsx --no-warnings harness/known-answer.ts score ... --json`: exit 0 and the record.
- `git check-ignore -v test-fixtures/f016/silver/catalog.json`: names `.gitignore` `test-fixtures/`.

Full-suite command (feature-close runs it once): `npm run typecheck` if any `.ts` changed; otherwise none (week close, D-011).

## Risks and Reviewer Attention

Risk:

1. AI-written catalogs are cleaner than real saves and flatter the method (RA-13).
2. The Cursor free quota runs out before all Cursor work is done (D-014).
3. The Cursor setup: skill pickup, the PATH reaching the agent's terminal, the terminal sandbox, her user-level skills loading, and commands needing her approval one by one.
4. Haiku skips steps or stops early (the health risk for FEATURE-014).
5. The 48-save silver trial reuses build-sample saves, a path no agent has run yet (FU-014).
6. Her Claude plan's usage limits stop a session midway.
7. The silver key depends on the builder-authored topic mapping.
8. The silver run in Cursor sends 48 of her saves to a third-party model.
9. One attempt per pair, so a single unlucky run decides a row.

Mitigation / hatch:

1. Planted messiness and a different model family writing the catalogs. Silver sits beside the results, and the limits section says so.
2. Writers first, then dev, then non-dev, with silver last. Stop with no upgrade; the owner decides at week close.
3. The prompt names the skill folder. Writes stay in the workspace. The terminal check (O5) runs before any model call, with the `.vscode` fallback. Limits are recorded.
4. Haiku runs first on every catalog. A Haiku failure is a measurement, not a reason to change the skill, unless it is a blocking skill defect.
5. Silver Haiku runs first, in part 1, under the product-bug hatch.
6. One retry on a fresh load, or stop and report.
7. The mapping follows the skill's own proposal step, is report only, and is recorded as an assumption.
8. A plain note and a skip option in the owner's sheet.
9. Recorded as a limit. Any rerun is the owner's call.

Re-check triggers:

- A Claude Code update: re-run the probes.
- A Cursor update before the sitting: the O5 terminal check still runs.
- Any `src/`, `harness/` or `skills/` edit: GitNexus `impact`, then `npm run typecheck`.
- A skill fix mid-Feature: record which runs used which version.

Completion evidence required:

- **AC-001:** the catalog table and the check lines met (or the owner's accepted caveat).
- **AC-002:** 9 run blocks (or "not run" with a reason), each with its end state, its trial facts, its steps and strays, and the probe facts.
- **AC-003:** the MVP record with every scorer figure and token figure, and the `score.json` paths.
- **AC-004:** the MT-005 text ready.
- Post-listing equal to the pre-listing; scratch folders deleted; the personal-word scan clean; `git status` `.project/` only.

Reviewer attention (week close):

- The silver mapping list the builder authored (count of subjects, groups held, fits-nothing share).
- The difference between the Cursor and Claude prompts (the skill-folder sentence).
- The Cursor nudge rule.
- The four-way token total against a cheaper "without cache reads" reading.
- The usual model run at xhigh, against FEATURE-014's default effort.
- Any escape-hatch fix and which runs it touched.
- Whether every "not run" was truthful.

Continuity ledger updates: none written at planning. Planned for the builder:

- QUIRK-004, for the Cursor 3.18.9 editor agent's behaviour seen in the runs (skill pickup, PATH and sandbox, fresh context, usage-page tokens);
- one FU for the strays and skill wording found across the runs, after the verdict;
- an update to QUIRK-003's last-verified date if the Claude flags behave as recorded.

## Evidence Block

Files read:

- The packet.
- `.project/state.json`, `handoff.md`, `tasks.yml` (FEATURE-016 and its Tasks), `week-plan.md` (C2, the queue), `roadmap.md` (MVP lines, Q13, Q14), `decisions.md` (D-006, D-007, D-010 to D-014), `quality-policy.md`, `health.md`, `followups.md`, `manual-tests.md` (header, MT-001 to MT-004).
- `.project/features/FEATURE-016.md`, `FEATURE-015.md`, `FEATURE-014.md`.
- FEATURE-014's plan at `2725619:.project/implementation-plan.md` (S2 setup).
- `harness/README.md`, `harness/known-answer.ts`, `harness/test-catalog.ts` (key parsing, address rules, the loader writing no truth), `harness/score.ts` (record fields).
- `skills/pre-kompl-search/SKILL.md` (frontmatter, "The subject run"); `bin/pre-kompl.js`; `.gitignore`.
- `D:/pre-kompl/test-fixtures/fu003/PROMPT-for-cursor.md`, and the FU-003 key's notes and catalog shape.
- `D:/prd-drafts/pre-kompl-taxonomy/subject-method-v3.md` (Part B).
- FEATURE-014's scratch `run-session.sh`, `readjsonl.cjs` and session-2 `result` event.
- `claude --help` and `--version`.
- Her `~/.claude/settings.json` (model and effort keys only), the `~/.claude/skills` and `~/.cursor/skills` listings, `~/.cursor/hooks.json` and the `sessionStart` hook (read only).
- Cursor's `product.json` and bundle strings.
- The `D:/` and `D:/pre-kompl-wt/` listings.

Delegated research: N/A, local-only (see Delegated Research Evidence). No browsing.

GitNexus evidence: `list_repos` (pre-KOMPL at 2725619, fresh); cypher, harness-to-src CALLS (21 edges); cypher, cli to `cmdSubjects*` (13); `impact saveSubjectStates` upstream, CRITICAL (d=1 scoreRun, subjectCounts, remainingCount, cmdSubjectsQueue, cmdSubjectsTag).

Assumptions:

- **A1.** The owner's usual model is `opus[1m]` at `xhigh`, from her settings, read again at run time.
- **A2.** `--model haiku` resolves to Haiku 4.5 on her plan; the probe confirms, else stop.
- **A3.** Grok 4.6, or another non-Claude model, is still offered on her free Cursor plan.
- **A4.** Cursor's terminals inherit the launcher's PATH, or the `.vscode` workspace setting supplies it; O5 confirms.
- **A5.** The builder-authored topic mapping is an acceptable silver key, because silver is report only.
- **A6.** "Finished run" in TASK-050 means a run that ended by itself or under the stop rules, read and scored truthfully. A stopped-early agent run is a measured result.
- **A7.** The four-way token total, cache reads included, is the "tokens per 100 saves" figure, with output tokens beside it.

Skipped checks:

- Independent review, GitNexus `detect_changes` and the close type-check: week close (D-011). Not blocking.
- Cursor CLI agent behaviour, and run-to-run variance: not measured. Recorded as limits; not blocking.

Confidence/risk: medium.

- The Claude half reuses a proven setup and is low risk.
- The Cursor half depends on the owner's sitting, the free quota, and editor behaviour that can only be checked in her session. The plan puts a free check before each model call and a truthful "not run" path, so no outcome needs a guess.
