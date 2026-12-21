@AGENTS.md

## Claude Code

- Run lifecycle commands as `/solo-factory:<command>`, for example `/solo-factory:feature-orchestrator`. `.project/state.json` stores them without the prefix.
- When the user's reply to a `Next: /solo-factory:<command>` offer means go ("go", "yes", "continue" or similar), invoke that skill with the Skill tool instead of asking them to type it; any other reply starts nothing, and one go starts one step.
- Workers run as `solo-factory:<role>` subagents of this session, each bracketed by `sf-run begin` and `sf-run finish` in a git-ignored run folder.

## Operating rules

- Do not reconstruct scope from chat history alone.
- One Feature is work in progress at a time.
- Passing Feature review closes automatically; pause only for documented product, scope, safety, or verification exceptions.
- Keep the active Feature delivery record truthful; do not overwrite a prior Feature record.
- Point handoff and week-plan to continuity IDs instead of copying their narrative; review relevant entries before resuming or starting a Feature.
- A DEV entry cannot approve a material scope, architecture, safety, or public-contract change by itself.
- /feature-close squash-merges Feature -> weekly, one commit with its close records, only after reviewer evidence.
- Keep state.json and handoff.md truthful.
- Never push to `origin` (public) without the owner's explicit go.
