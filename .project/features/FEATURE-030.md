# Feature Delivery Record: FEATURE-030

## Identity and Scope Snapshot

Epic: EPIC-004 Any agent can use it, for free
Feature: FEATURE-030 Claude Code plugin and pi package
Type: Feature
Outcome: A Claude Code user can add pre-KOMPL as a plugin that carries the skill and uses the npm-installed command, and a pi user can install a pi package with the same skill.
Traceability (prd_link): Amendment 2 Change 7, FR-45 (P2), NFR-8
Week / queue position: week-02, lane B position 2 of 2 (B2; lanes per D-011)
Feature branch: feature-FEATURE-030-plugin-pi (worktree D:/pre-kompl-wt/FEATURE-030)
Weekly branch: week-02-subjects-current
Status: closed
Research: full - the current Claude Code plugin format (manifest, skills folder, adding a plugin from a local folder) and the current pi package format (how a package carries a skill, installing from a local folder, and whether a skill load can be confirmed without a paid model call) are external facts that change the plan; the backlog notes they come from research 05, spot-checked only. One feature-researcher run.
Implementation plan: .project/implementation-plan.md (planner run 02, Ready for builder); committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | The plugin installs in Claude Code from a local folder, its skill loads, and it calls the command installed from npm | smoke | passed (builder run 03) | S1, S2 below |
| AC-002 | The plugin has no `bin/` folder and no catalog file | smoke | passed (builder run 03) | S3 below |
| AC-003 | The pi package installs in pi and its skill loads | smoke | passed (builder run 03; no model needed) | S4 below |

### Build smoke evidence (builder run 03, 2026-12-22, Claude Code 2.1.281, Node 22.23.4)

`W=D:/pre-kompl-wt/FEATURE-030`, `T=$W/test-fixtures/f030` (git-ignored). Synthetic catalog only: the FU-003 Cursor-written catalog loaded by `harness/known-answer.ts load` into `$T/synth.db` (60 saves, no network). No real catalog was opened.

- S0: `npm run typecheck` exit 0. `claude plugin validate $W/skills` before any edit: `frontmatter: YAML frontmatter failed to parse: YAML Parse error: Unexpected token ... loads with empty metadata`, Validation failed. Safety snapshot saved to `$T/snapshot-s0.txt`.
- S1: `claude plugin validate $W/skills`: Validation passed (manifest). `claude --plugin-dir $W/skills plugin list --json`: `pre-kompl@inline`, scope `session`, version `0.1.0`, installPath `D:\pre-kompl-wt\FEATURE-030\skills`. `plugin details pre-kompl`: Skills (1) pre-kompl-search, Agents/Hooks/MCP/LSP (0), always-on ~271 tok.
- S1 finding: on 2.1.281, once `.claude-plugin/plugin.json` exists, `claude plugin validate skills` checks only the manifest (`contents: []` in `--json`, also with `--strict` and with `"./pre-kompl-search"`); a scratch copy with the old colon put back still passed, and `plugin details` still showed ~269 tok. The frontmatter is checked by validating a manifest-free folder holding the skill, e.g. the `install-skill` copy (`claude plugin validate $T/home/.claude/skills`: passed). The decision note says this.
- S2: `npm pack` -> 40 files including `package/skills/.claude-plugin/plugin.json`; installed with `npm install -g --prefix $T/prefix`. `which -a pre-kompl`: only `$T/prefix/pre-kompl`. `pre-kompl search tomato --json --limit 3`: JSON envelope, `count` 4. `install-skill` with HOME/USERPROFILE at `$T/home`: exactly `.agents/skills/pre-kompl-search/{SKILL.md,subject-run.md}` and `.claude/skills/pre-kompl-search/{SKILL.md,subject-run.md}`, no `.claude-plugin`, both copies carry the fixed frontmatter.
- S2 `claude -p` (one run, slash form, from an empty `mktemp -d` folder outside any repository, deleted afterwards; flags as planned): init `plugins` lists `pre-kompl` at `D:\pre-kompl-wt\FEATURE-030\skills` (`pre-kompl@inline`); `pre-kompl:pre-kompl-search` is in both init `skills` and `slash_commands` (QUIRK-003 not hit); one Bash `tool_use` `pre-kompl search "tomato" --json`, its `tool_result` not an error and holds `"count"`; result `success`, `is_error: false`, 2 turns, no permission denials, `total_cost_usd` 0.476. No second run.
- S3: `find $W/skills -type f` = `.claude-plugin/plugin.json`, `pre-kompl-search/SKILL.md`, `pre-kompl-search/subject-run.md`; no `bin`, no `*.db*`/`*.sqlite*`. Tarball: `bin/pre-kompl.js` only at the package root; forbidden-name grep: no hits.
- S4: pi 1.11.0 installed with `npm install --prefix $T/pi --ignore-scripts` (not global); every pi command with `PI_CODING_AGENT_DIR=$T/pi-agent`, HOME/USERPROFILE at `$T/pi-home`, cwd `$T/pi-cwd`. `pi install $W`: Installed. `pi list`: user package `..\..\..` -> `D:\pre-kompl-wt\FEATURE-030`. settings.json `{"packages": ["..\\..\\.."]}`. `get_commands` over `--mode rpc --no-session --offline` exit 0, stderr only `Warning: No models available`; response has `skill:pre-kompl-search`, `source` "skill", `sourceInfo.origin` "package", path `D:\pre-kompl-wt\FEATURE-030\skills\pre-kompl-search\SKILL.md`, full description loaded. No other warning. No sign-in, key or model; `auth.json` and `models-store.json` are `{}`. No `"pi"` key needed.
- Safety snapshot after: `~/.claude/skills`, `~/.claude/plugins` listing, `settings.json` sha1, `~/.pre-kompl` (logs only), `~/.agents` and `~/.pi` (absent) and `npm ls -g` identical to S0. Extra hashes I added: `~/.claude/plugins/installed_plugins.json` and `known_marketplaces.json` changed at 20:19 by Claude Code's own marketplace auto-update of the user plugin `contentui` (0.29.1 -> 0.30.0); no pre-kompl entry in either file.

## Independent Review and Repair

Reviewer decision: pass with findings (week-02 reviewer run 01, .project/weeks/week-02/runs/01-reviewer/, D-011)
Feature close readiness: Ready on builder evidence; independent review deferred to week close (D-011)
Review findings: Pass with findings: nit, the pi link and the `~/.agents/skills` claim are unverified and the repository casing differs (carried under FU-035)
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution: carried to the week-close reviewer (D-011)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-030` prints these lines):

- .project/features/FEATURE-030/runs/01-feature-researcher/: ok; Research status: Complete
- .project/features/FEATURE-030/runs/02-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-030/runs/03-builder/: ok; Build status: Complete (TASK-044, TASK-045; S0 to S4 passed)

## Branch and Close Evidence

Feature commit: e6a6f44 (feature-branch tip the squash absorbed; it merges the weekly branch at 5d63770)
Squash commit: cd3bd18 on week-02-subjects-current (post-commit note)
Squash content check: passed (`git diff --cached --quiet feature-FEATURE-030-plugin-pi -- .` exit 0, after the weekly branch was merged into the feature branch)
Full suite (once, at close): `npm run typecheck` exit 0 on the weekly branch with the squash staged, 2026-12-22 (no automated suite exists; the week-close type-check still runs per D-011)
Lines added (product / verification / tooling): 42 / 0 / 0. README.md +4, package.json +1, skills/pre-kompl-search/SKILL.md +2 -2, skills/.claude-plugin/plugin.json +9 (new), docs/decisions/agent-plugin-layout.md +26 (new). Plan about 35; the decision note is longer because of the validate finding
Manual checks added (MT-...): none (pi answered `get_commands` with no model, so the conditional manual check was not needed)
Skipped checks and reasons: independent reviewer and GitNexus detect_changes (week close, D-011); the marketplace install route (writes the owner's settings; FU-035); pi with a model (D-007); macOS and Linux (no platform code)
Weekly branch: week-02-subjects-current
Push result: skipped - no configured upstream (nothing is pushed before FU-001)
GitNexus diff impact: deferred to week close (D-011). Git-diff risk summary: no src/ or bin/ change and no package.json "files" change; installSkill impact LOW (one caller) and its copy unchanged (S2: only the pre-kompl-search folder is copied, no .claude-plugin); the SKILL.md frontmatter now parses, which changes how every agent lists the skill (LL-001)
Roadmap/docs update: roadmap M6 advances (plugin and pi package done; MCP and docs later); docs updated by the Feature (README plugin and pi paragraphs, docs/decisions/agent-plugin-layout.md, SKILL.md)
Continuity ledger pointers:
- Follow-ups (FU-...): FU-035 (new: publish-time plugin and pi items), FU-021 (pointer: likely cause found, LL-001), FU-009 (unchanged)
- Lessons (LL-...): LL-001 (new: the skill frontmatter did not parse; validate a manifest-free skill folder after any frontmatter edit)
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): QUIRK-003 (pointer: not hit with the fixed frontmatter; the plugin skill showed in both `skills` and `slash_commands`)
- Decisions (DEC-...): D-007, D-011
Closed at: 2026-12-22T20:26:03+03:00

## Checkpoint / Resume

Incomplete Tasks: none (TASK-044 and TASK-045 Complete in builder run 03)
Blockers: none
Known risks: the plugin and pi formats can change (Claude Code docs describe 2.1.355; proven on 2.1.281; pi 1.11.0)
Safe resume command: none (closed; week-02 squash-merged into main)
