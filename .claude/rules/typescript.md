---
paths: ["**/*.{ts,tsx}"]
---

# TypeScript

## First Rule

Match existing patterns in this repo before applying generic advice. AGENTS.md's Conventions and Gotchas sections are the repo-specific rules.

Use GitNexus to inspect nearby modules, imports, and callers before large edits.

## Style

- Keep changes scoped to the active Feature and its current Task in `.project/tasks.yml`
- Strict mode stays on; prefer explicit types at module boundaries and avoid `any` unless already common here
- ESM only: import local files with `.js` extensions (`./db.js` for `db.ts`)
- SQLite goes through `better-sqlite3`'s synchronous API; no other driver and no async query layer
- Comments explain the why (the codebase's `// because X happened, we Y` style); no JSDoc on internal helpers and no comments for obvious code

## Error Handling

Handle expected failures explicitly and keep the never-drop rule: a URL that can't be fetched becomes a `partial` row with a `partial_reason`, never a skipped row. Let unexpected failures surface; record ingest failures in `ingestion_errors` as the existing pipelines do.

## Tests

- There is no test runner on purpose (AGENTS.md). Don't add Jest, Vitest or any other framework without the owner's yes
- Prove behaviour with `npm run typecheck` and the smoke runs in `.project/quality-policy.md`, on a fresh catalog copy or a tiny synthetic export in `test-fixtures/`
- Never point the CLI at the owner's real catalog

## Do Not

- duplicate workflow rules from `AGENTS.md`
- invent npm commands; use `.project/quality-policy.md`
- refactor unrelated files while completing the active Feature
- edit `src/parsers/twitter-parser.ts`, which is vendor-copied from KOMPL
