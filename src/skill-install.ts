// `pre-kompl install-skill`: copy the packaged skill folder into the folders
// agents load skills from (~/.agents/skills and ~/.claude/skills).
import { homedir } from "node:os";
import { join, dirname } from "node:path";
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SKILL_NAME = "pre-kompl-search";

export function installSkill(): void {
  // Package root is one level above src/, both in the repo clone and in an installed package.
  const source = join(dirname(fileURLToPath(import.meta.url)), "..", "skills", SKILL_NAME);
  if (!existsSync(join(source, "SKILL.md"))) {
    throw new Error(`Skill folder not found: ${source}`);
  }

  const targets = [
    join(homedir(), ".agents", "skills", SKILL_NAME),
    join(homedir(), ".claude", "skills", SKILL_NAME),
  ];
  for (const target of targets) {
    mkdirSync(dirname(target), { recursive: true });
    // Remove only this skill's own folder before copying, because a second run must leave
    // one up-to-date copy with no stale files; other skills in the folder are never touched.
    rmSync(target, { recursive: true, force: true });
    cpSync(source, target, { recursive: true });
    console.log(`Installed skill: ${target}`);
  }
}
