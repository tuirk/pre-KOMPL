# Feature Delivery Record: FEATURE-028

## Identity and Scope Snapshot

Epic: EPIC-004 Any agent can use it, for free
Feature: FEATURE-028 Install from npm and one skill folder for any agent
Type: Feature
Outcome: A person installs pre-KOMPL with one npm command, and one command installs its skill folder into ~/.agents/skills and ~/.claude/skills; the catalog stays in ~/.pre-kompl, and the package is ready to publish on the owner's go.
Traceability (prd_link): Amendment 2 Change 7, FR-43, NFR-6, NFR-8, UJ-9; RA-16; D-007
Week / queue position: week-01, lane D position 1 of 1 (D1; lanes per D-011)
Feature branch: feature-FEATURE-028-npm-install (worktree D:/pre-kompl-wt/FEATURE-028; kept until week-close cleanup)
Weekly branch: week-01-subject-mvp
Status: closed
Research: local-only - the install folders are fixed by the approved AC, and npm packing, global install from a file and the native SQLite module are proven directly by the smoke runs on this machine (Node 22.23.4, npm 11.4.2) and in a Linux container; no outside fact could change the plan that the smoke cannot show. Publishing is out of scope (owner's go after FU-001).
Implementation plan: committed in the Feature's squash commit

Acceptance criteria and proof method:

| AC | Requirement | Planned proof | Final status (passed / failed / manual_pending) | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | Package file installs globally on Windows and Linux; installed command runs status, SQLite included | smoke | passed | Windows (S2, 2026-12-21, final package shasum e2bafd29): `npm install -g --prefix test-fixtures/f028/prefix test-fixtures/f028/pkg/pre-kompl-0.1.0.tgz` -> "added 92 packages in 8s", no compiler; better-sqlite3 prebuilt at `prefix/node_modules/pre-kompl/node_modules/better-sqlite3/build/Release/better_sqlite3.node`. From `test-fixtures/f028/cwd` with USERPROFILE=HOME=`test-fixtures/f028/home`: `prefix/pre-kompl status` (shim -> `node_modules/pre-kompl/bin/pre-kompl.js`) -> exit 0, `Database: D:\pre-kompl-wt\FEATURE-028\test-fixtures\f028\home\.pre-kompl\catalog.db`, Items 0, Instances 0, Authorities 0; `--help` lists `install-skill`. tsx loaded the .ts source from node_modules with no `tsconfig.json` in `files`. Linux (S5, run 03, 2026-12-21; Docker 29.10.1 started by the owner; the kept package re-packed into scratch first: same shasum e2bafd29, same 29 files, `diff -r` of the extracted trees identical). Run from PowerShell: `docker run --rm -v "D:/pre-kompl-wt/FEATURE-028/test-fixtures/f028/pkg:/pkg:ro" <image> sh -c "npm install -g /pkg/pre-kompl-0.1.0.tgz && export HOME=/tmp/h && pre-kompl status && ..."`. (1) `node:22-bookworm-slim` (Node v22.24.0, better-sqlite3 12.11.1): FAILED at install - "prebuild-install warn install aborted" (the error text from prebuild-install's download callback, so the prebuilt download was cut off), then fallback `node-gyp rebuild` -> "gyp ERR! find Python ... Could not find any Python installation to use", npm error code 1. (2) The plan's one retry on `node:22-bookworm`: PASS - "added 66 packages in 25s"; `build/Release/` holds only `better_sqlite3.node` (2118144 bytes, dated Jun 15 2026, so a downloaded prebuilt, not compiled); `pre-kompl status` -> `Database: /tmp/h/.pre-kompl/catalog.db`, Items 0, Instances 0, Authorities 0, Unresolved errors 0. (3) One install-only diagnostic rerun on `node:22-bookworm-slim` with `--foreground-scripts`: PASS - "added 66 packages in 20s", the same prebuilt `better_sqlite3.node` (Jun 15 2026, 2118144 bytes), status -> `Database: /tmp/h/.pre-kompl/catalog.db`. Conclusion: no compiler is needed on Linux when the prebuilt download succeeds; the slim failure was a dropped download, so no README prerequisite sentence was added. TASK-041 done. Safety around S5 (S0 before, S6 after, run 03): `C:/Users/tuana/.claude/skills` has the same 19 entries and no pre-kompl-search; `C:/Users/tuana/.agents` is still absent; `C:/Users/tuana/.pre-kompl` still holds only an empty `logs/` dated 16:56; `npm ls -g --depth=0` is identical (9 entries, no pre-kompl); `env | grep PRE_KOMPL` is empty; no node-image containers are left (`--rm`). The only difference is the mtime of `C:/Users/tuana` itself (22:10 -> 22:24), from Claude Code writing `.claude.json` at 22:24:27. |
| AC-002 | One command copies the skill folder into ~/.agents/skills and ~/.claude/skills; a second run leaves one up-to-date copy each | smoke | passed | Windows (S4, installed final package, scratch HOME): run 1 and run 2 of `prefix/pre-kompl install-skill` each exit 0 and print `Installed skill: ...\home\.agents\skills\pre-kompl-search` and `...\home\.claude\skills\pre-kompl-search`; after each run `find` shows exactly one `pre-kompl-search/SKILL.md` in each root and `cmp` against `prefix/node_modules/pre-kompl/skills/pre-kompl-search/SKILL.md` -> identical. Up-to-date run: added stray `.claude/skills/pre-kompl-search/old.md`, edited line 1 of the copied SKILL.md (cmp: "differ: char 1, line 1"), added neighbour `.claude/skills/other-skill/SKILL.md`; third run -> `old.md` gone, both SKILL.md identical again, `other-skill/SKILL.md` kept. Linux (S5 on `node:22-bookworm`, HOME=/tmp/h): run 1 and run 2 of `pre-kompl install-skill` each print `Installed skill: /tmp/h/.agents/skills/pre-kompl-search` and `Installed skill: /tmp/h/.claude/skills/pre-kompl-search`; after each run `find /tmp/h/.agents /tmp/h/.claude -type f` -> exactly `/tmp/h/.agents/skills/pre-kompl-search/SKILL.md` and `/tmp/h/.claude/skills/pre-kompl-search/SKILL.md`; `cmp` of both against `/usr/local/lib/node_modules/pre-kompl/skills/pre-kompl-search/SKILL.md` -> identical (CMP-IDENTICAL). |
| AC-003 | Catalog stays in ~/.pre-kompl (or the folder the setting names) wherever the command is installed | smoke | passed | Windows (S3): after S2, `ls test-fixtures/f028/home/.pre-kompl` -> `catalog.db` (139264 bytes), `logs`; `find test-fixtures/f028/prefix -name '*.db*'` -> nothing (checked again after S4). With `PRE_KOMPL_HOME=test-fixtures/f028/home2/custom` (same scratch HOME): status -> `Database: D:\pre-kompl-wt\FEATURE-028\test-fixtures\f028\home2\custom\catalog.db`, file present there. Linux (S5 on `node:22-bookworm`): `ls -la /tmp/h/.pre-kompl` -> `catalog.db` (139264 bytes), `logs/`; `find /usr/local/lib/node_modules/pre-kompl -name '*.db*'` -> nothing; from `/tmp/other` with `PRE_KOMPL_HOME=/tmp/h2/custom`: status -> `Database: /tmp/h2/custom/catalog.db`, and `ls /tmp/h2/custom` -> `catalog.db`, `logs`. |
| AC-004 | No catalog file, test fixture, project record or secret in the package | security | passed | S1 on the final package (`npm pack --pack-destination test-fixtures/f028/pkg`, 29 files, 65.8 kB): `tar -tzf` lists only package/LICENSE, README.md, package.json, bin/pre-kompl.js, skills/pre-kompl-search/SKILL.md and 24 src/**/*.ts files (every tracked source file plus the new src/skill-install.ts). Forbidden-name grep (`\.db|test-fixtures|\.project|\.claude|\.env|\.pem|\.key|id_rsa|AGENTS|CLAUDE`) -> no output (exit 1); secret grep over the extracted package (`ghp_|github_pat_|AIza|sk-...|fc-...`) -> no output (exit 1). Baseline without `files` was 48 files incl. .project/, .claude/, AGENTS.md, CLAUDE.md, .env.example. |

## Independent Review and Repair

Reviewer decision: pass with findings at week close (D-011; .project/weeks/week-01/runs/01-reviewer (lanes B and D), git-ignored; no blocker for this Feature; findings routed to FU-009, FU-023, FU-024, FU-025)
Feature close readiness: Ready on builder evidence; independent review deferred to week close (D-011)
Review findings: none yet (week close). Builder reviewer focus to carry: the slim-image install failure in S5 attempt 1 and the decision not to add a README prerequisite sentence (FU-009); the `files` list in package.json; the rmSync scope in src/skill-install.ts (only its own pre-kompl-search folder); `.env` loading from an installed package; the install-skill command name; the src/cli.ts import-line merge with FEATURE-001 (resolved at close by keeping both imports).
Automatic repair attempts: 0
Repair history: none
Reviewer-attention resolution: carried to the week-close reviewer (D-011)

## Worker Runs

One line per worker run, in launch order (the folders are git-ignored; `sf-run runs --scope FEATURE-028` prints these lines):
- .project/features/FEATURE-028/runs/01-implementation-plan-creator/: ok; Plan status: Ready for builder
- .project/features/FEATURE-028/runs/02-builder/: ok; Build status: Partial (TASK-039, TASK-040 complete; TASK-041 Linux smoke waits for the owner to decide on starting Docker)
- .project/features/FEATURE-028/runs/03-builder/: ok; Build status: Complete (TASK-041 Linux smoke passed on node:22-bookworm; slim image passed on an install-only rerun after one dropped prebuilt download)

## Branch and Close Evidence

Feature commit: e1f1ce6 (feature-branch tip the squash absorbed; the branch also holds 529d2cb, the product changes, and 8baa683, the merge of week-01-subject-mvp at 0ce858a, which hit only the expected src/cli.ts import-line conflict, resolved by keeping both imports)
Squash commit: 905a4e6 on week-01-subject-mvp (post-commit note)
Squash content check: passed (`git diff --cached --quiet feature-FEATURE-028-npm-install -- . ":(exclude).project"` exit 0)
Full suite (once, at close): `npm run typecheck` exit 0 on the feature branch after the weekly-branch merge, 2026-12-22 (no automated suite exists; the week-close type-check still runs per D-011). Post-merge re-checks: `npm pack --dry-run --json` lists 30 files (the 29 of S1 plus FEATURE-001's src/kinds.ts), only package.json, README.md, LICENSE, bin/pre-kompl.js, skills/pre-kompl-search/SKILL.md and src/**/*.ts; the forbidden-name grep (`\.db|test-fixtures|\.project|\.claude|\.env|\.pem|\.key|id_rsa|AGENTS|CLAUDE`) has no hits; `--help` lists both `kinds` and `install-skill`
Lines added (product / verification / tooling): 44 / 0 / 0 (package.json +5, src/cli.ts +8, README.md +2 -1, src/skill-install.ts +29 new), from `git diff --numstat 0ce858a HEAD` excluding .project
Manual checks added (MT-...): none (every AC has smoke or security proof)
Skipped checks and reasons: independent reviewer and GitNexus detect_changes (week close, D-011); macOS (no machine; RA-16, FU-009); install from the npm registry (not published; owner's go after FU-001, FU-009); the pre-kompl.cmd and pre-kompl.ps1 shims (run 02 used the Git Bash shim, as the plan allows); the Linux smoke was not rerun after the weekly-branch merge (the merge changed no install, skill-install or package-config line; the pack list was re-checked)
Weekly branch: week-01-subject-mvp
Push result: skipped - no configured upstream (nothing is pushed before FU-001)
GitNexus diff impact: deferred to week close (D-011). Git-diff risk summary: package.json gains a `files` list (what npm packs; no dependency or script change); src/cli.ts gains one import and the `install-skill` command; the new src/skill-install.ts writes only `~/.agents/skills/pre-kompl-search` and `~/.claude/skills/pre-kompl-search`; README install lines. No schema, FTS, canonicalization, ingest or search path touched
Roadmap/docs update: roadmap not needed (M6 install advances; no milestone, direction or question changed); README updated by the Feature
Continuity ledger pointers:
- Follow-ups (FU-...): FU-001 (publishing path), FU-009 (npm publish-time steps; restored to the ledger at close)
- Lessons (LL-...): none
- PRD / architecture deviations (DEV-...): none
- App / tool quirks (QUIRK-...): none
- Decisions (DEC-...): D-007, D-011
Closed at: 2026-12-22T11:38:19+03:00

## Checkpoint / Resume

Incomplete Tasks: none (TASK-039 and TASK-040 Complete in builder run 02, TASK-041 in run 03)
Blockers: none (week-01-subject-mvp merged into this branch at close)
Known risks: RA-16 native module; tsx carried as a runtime dependency; never write the owner's real skill folders, npm global prefix or catalog
Safe resume command: N/A - closed
