# Decision: the `skills/` folder is the Claude Code plugin

**Status:** accepted (2026-12-22)

## What we did

`skills/` is the root of a Claude Code plugin named `pre-kompl`. Its manifest is `skills/.claude-plugin/plugin.json`, with `"skills": ["./"]` so Claude Code finds `pre-kompl-search/` one level down. Without that field Claude Code 2.1.281 lists no skills for the plugin. `"./pre-kompl-search"` also works if a later version stops accepting `"./"`.

## Why `skills/` and not the repository root or a copy

- The repository root can't be the plugin, because Claude Code puts a plugin's top-level `bin/` on the Bash PATH. The npm launcher `bin/pre-kompl.js` would land there, and the plugin would also carry `src/`, `node_modules`, AGENTS.md and CLAUDE.md.
- A separate plugin folder would need its own copy of the skill. Claude Code rejects `..` paths and symlinks pointing out of a locally loaded plugin, and keeping a copy in sync needs a sync step.
- With `skills/` as the root there is one skill copy for npm, `pre-kompl install-skill`, the plugin and pi. No existing path changes. `install-skill` copies only `skills/pre-kompl-search/`, so `.claude-plugin/` never reaches an agent's skills folder.

## pi

The repository folder is also the pi package. pi finds skills in a package's conventional `skills/` folder, so it needs no `"pi"` key in package.json. The `pi-package` keyword only labels it for pi's package listing and changes no load behaviour. `pi install <path>` references the folder in place instead of copying it, so pi reads the same single skill copy.

## The command is not in the plugin

The plugin carries only the skill. The `pre-kompl` command comes from the npm install, and SKILL.md tells the agent to send the user to the install steps if the command is missing.

## Rules that keep it working

- The SKILL.md frontmatter must parse as YAML. A second `: ` in the plain `description` value once made it fail, and a skill copied into `~/.claude/skills` then loaded with no description. After any frontmatter edit, validate a folder that holds the skill folder but no plugin manifest, for example the copy `install-skill` makes: `claude plugin validate ~/.claude/skills`. `claude plugin validate skills` checks only plugin.json once the manifest exists (Claude Code 2.1.281), so it misses a broken frontmatter.
- The `version` in plugin.json follows `version` in package.json.
