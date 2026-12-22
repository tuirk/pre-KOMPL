# Quality Policy

## Command Matrix

| Scope | Command | Expected result | Owner | Status |
| --- | --- | --- | --- | --- |
| Format/lint | None configured | Not applicable | builder / feature-close | Not used on purpose: AGENTS.md says no linter or formatter without asking |
| Typecheck | `npm run typecheck` | Pass, exit 0 | builder (while building) / week-close (D-011) | Verified 2026-12-21 (pass) |
| Unit tests | None configured | Not applicable | feature-close / week-close | Not used on purpose: AGENTS.md says no test runner without asking; behaviour is proven by smoke runs |
| Integration tests | None configured | Not applicable | feature-close / week-close | Same as unit tests |
| E2E/system | Smoke run of the CLI on a fresh catalog copy (see Smoke Runs) | The changed behaviour is seen and written down | feature-close / week-close | Verified 2026-12-21 (`status` on a copy) |
| Build | None (tsx runs the source; no `dist/`) | Not applicable | builder / feature-close / week-close | Not used on purpose (AGENTS.md) |
| Security/no-secrets | `git diff --cached --name-only` and a read of the staged diff before each commit; no `.env`, `*.db` or `test-fixtures/` files staged | Nothing secret or personal staged | feature-close / week-close | Manual check |
| Dependency check | Monthly repository pass (Dependabot alerts and updates), not per Feature | Recorded when run | week-close | Monthly, the owner's rule |
| GitNexus freshness | `gitnexus status`; rebuild with `gitnexus analyze --index-only` | Current or fallback recorded | implementation-plan-creator | Indexed 2026-12-21 |
| GitNexus diff impact | `gitnexus` MCP `detect_changes` on the week's diff | Recorded | week-close (D-011) | Available |
| Independent review | The reviewer agent over the week's diff | A close decision with findings | week-close (D-011) | Moved from per Feature on 2026-12-21 |

## Smoke Runs

The owner's real catalog, `D:\notes\pre-kompl-catalog\catalog.db`, is the only copy. Never point the CLI at it, never write to it and never move it.

1. Make a fresh copy before each smoke run, because `reclassify` and migrations change the file. Copy all three files, since recent rows live in the WAL file:

   ```bash
   mkdir -p test-fixtures
   cp /d/notes/pre-kompl-catalog/catalog.db /d/notes/pre-kompl-catalog/catalog.db-wal /d/notes/pre-kompl-catalog/catalog.db-shm test-fixtures/
   ```

2. Run the CLI against the copy:

   ```bash
   PRE_KOMPL_DB="D:/pre-kompl/test-fixtures/catalog.db" npx tsx --no-warnings src/cli.ts <subcommand>
   ```

3. Write down what was seen (counts, search results) in the Feature record.

`test-fixtures/` and `*.db` are git-ignored. For behaviour the real catalog can't show, build a tiny synthetic export in `test-fixtures/`, as AGENTS.md describes.

Baseline on 2026-12-21 (`status` on a copy): 395 items, 394 instances, 153 authorities; kind `other` 216, `github-repo` 74, `video` 70, `article` 22, `creator-page` 6, `github-creator-page` 2, `paywalled` 2, `tweet` 1, `video-playlist` 1.

## Feature Proof Policy

- The builder runs only the plan's Test Plan checks and smoke runs, never a full suite.
- Checks run weekly, not per Feature (D-011, 2026-12-21). The builder proves each Feature's acceptance criteria with its smoke runs and runs `npm run typecheck` while it builds. The independent reviewer, the GitNexus impact check and the close type-check run once over the week's changes at week close. The no-secrets read still runs before every commit.
- Features without a shared dependency may be built in parallel, each in its own worktree and feature branch; feature-close merges them into the weekly branch one at a time, and the next merge runs the type-check after resolving any conflict (D-011).
- The factory's agents run one effort level lower than their settings: xhigh becomes high (D-011).
- A smoke run is a real run of the product by hand, with what was seen written down. It is not a new script.
- Verification code is tests, end-to-end scripts, graders, fixtures, smoke scripts, and check tools, in any folder. New verification lines stay well under half of new product lines, with none for small fixes, and reuse existing files and harnesses. A new harness or grader file needs the plan to name it and why, and adding a test runner needs the owner's yes (AGENTS.md).
- What a person checks faster or better than code (how it reads, a click-through flow, whether a subject list makes sense) is a manual check in `.project/manual-tests.md`. The user runs the week's checks at week close and a full manual test at project close.

## Protected Flows

- Never-drop: every input becomes a row; nothing is silently dropped (AGENTS.md).
- The owner's real catalog is never written to; smoke runs use copies only.
- Existing catalogs must upgrade in place without data loss, with a backup before any structure change (PRD NFR-2).
- No network calls in `search` and `rebuild-fts` (AGENTS.md).
- No LLM, embedding or new API key inside pre-KOMPL (PRD NFR-1).

## Skipped-Check Policy

A skipped check must name:

- command or category;
- reason;
- risk;
- follow-up owner/action;
- whether it blocks Feature close or week close.

## Security Baseline

- Never commit secrets, real .env files, tokens, private keys, or credentials.
- Never commit catalog files or real exports: they hold personal data (`*.db`, `test-fixtures/`, `run-input/` are git-ignored).
- Use .env.example for placeholders.
- Check generated artifacts and .gitignore before Feature close.
- `origin` is the public repository `tuirk/pre-KOMPL`. Never push without the owner's explicit go.
