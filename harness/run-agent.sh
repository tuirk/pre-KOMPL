#!/bin/sh
# One known-answer agent run in folders of its own (FEATURE-031; FEATURE-036 runs these).
# The run's catalog, PRE_KOMPL_HOME, command wrapper, transcript and score sit under
# <out>/<label>/ inside test-fixtures/; its working folder sits outside any repository,
# so the agent loads neither this repository's CLAUDE.md or AGENTS.md (QUIRK-003) nor
# another run's files (rerun2 shared one folder, and parallel runs overwrote each other).
# A real run costs tokens (D-033); --dry-run sets everything up and starts no agent.
# Usage: RUN_CONCURRENCY=<n> sh harness/run-agent.sh <dev|nondev> <opus|sonnet> <label> <out-dir>
#          [--from <run folder holding catalog.db>] [--prompt <text>] [--work-root <dir>] [--dry-run]
set -u
die() { echo "run-agent: $*" >&2; exit 1; }
# Git Bash: node and claude get D:/... paths; PATH needs the /d/... form.
win() { (cd "$1" && (pwd -W 2>/dev/null || pwd)); }
quote() { for a in "$@"; do printf "'%s' " "$(printf '%s' "$a" | sed "s/'/'\\\\''/g")"; done; }

[ $# -ge 4 ] || die "usage: RUN_CONCURRENCY=<n> sh harness/run-agent.sh <dev|nondev> <opus|sonnet> <label> <out-dir> [--from <dir>] [--prompt <text>] [--work-root <dir>] [--dry-run]"
CAT=$1 MODEL=$2 LABEL=$3 OUT=$4
shift 4
REPO=$(win "$(dirname "$0")/..")
FROM='' DRY='' WORK_ROOT="$REPO/../pre-kompl-agent-runs"
PROMPT="I keep my saved links in pre-KOMPL; the \`pre-kompl\` command works in this shell. Please build a subject list for my catalog and tag all my saves with it. Do the whole run now. I'm not available to answer questions, so make the calls yourself and tell me at the end what you did."
while [ $# -gt 0 ]; do
  case $1 in
    --dry-run) DRY=1; shift; continue ;;
    --from|--prompt|--work-root) [ $# -ge 2 ] || die "$1 needs a value" ;;
    *) die "unknown option $1" ;;
  esac
  case $1 in --from) FROM=$2 ;; --prompt) PROMPT=$2 ;; --work-root) WORK_ROOT=$2 ;; esac
  shift 2
done
# The score records the concurrency, and a run's time means little without it.
case ${RUN_CONCURRENCY:-} in ''|*[!0-9]*|0) die "set RUN_CONCURRENCY to how many runs go at once (a whole number of at least 1)" ;; esac
case $CAT in dev|nondev) ;; *) die "unknown catalog $CAT (dev or nondev)" ;; esac
# rerun2's flags (QUIRK-003), with the exact model ids the aliases gave on Claude Code
# 2.1.281 (D-040): an alias can move to a newer model, and the runs must stay comparable.
case $MODEL in
  opus) set -- --model "claude-opus-5-5[1m]" --effort xhigh --max-budget-usd 20 ;;
  sonnet) set -- --model claude-sonnet-5 --max-budget-usd 12 ;;
  *) die "unknown model $MODEL (opus or sonnet)" ;;
esac
set -- "$@" --setting-sources project --strict-mcp-config --no-session-persistence --tools "Bash,Read,Write,Edit,Skill,Task" \
  --allowedTools "Bash(pre-kompl *)" "Skill" "Task" --permission-mode acceptEdits --permission-prompts none \
  --output-format stream-json --verbose --forward-subagent-text
case $LABEL in ''|.*|*/*|*\\*) die "bad label '$LABEL'" ;; esac

# Path checks in node, the same rule as the harness's insideTestFolder.
OUT=$(node -e 'const p=require("path"),t=p.join(process.argv[1],"test-fixtures"),o=p.resolve(process.argv[2]),r=p.relative(t,o);if(!r||p.isAbsolute(r)||r===".."||r.startsWith(".."+p.sep))process.exit(1);console.log(o.split(p.sep).join("/"))' "$REPO" "$OUT") ||
  die "the out folder must be inside $REPO/test-fixtures/"
RUN=$OUT/$LABEL
[ -e "$RUN" ] && die "$RUN already exists; every run gets a new label"
PAIR=$REPO/test-fixtures/f016-scores/catalog-$CAT
[ -f "$PAIR/catalog.json" ] && [ -f "$PAIR/answer-key.json" ] || die "no test catalog pair in $PAIR; copy the catalog-$CAT folder there first"
[ -z "$FROM" ] || [ -f "$FROM/catalog.db" ] || die "--from $FROM holds no catalog.db"
WORK=$(node -e 'const p=require("path"),fs=require("fs"),w=p.resolve(process.argv[1],p.basename(process.argv[2]),process.argv[3],"work");for(let d=w;;d=p.dirname(d)){for(const f of ["AGENTS.md","CLAUDE.md"])if(fs.existsSync(p.join(d,f))){console.error(p.join(d,f));process.exit(1)}if(p.dirname(d)===d)break}if(fs.existsSync(w))process.exit(2);console.log(w.split(p.sep).join("/"))' "$WORK_ROOT" "$OUT" "$LABEL") ||
  die "the work folder must be new and have no AGENTS.md or CLAUDE.md in it or any parent (see above)"

mkdir -p "$RUN/home" "$RUN/bin" "$WORK/.claude/skills" || die "can't make the run folders"
cp -r "$REPO/skills/pre-kompl-search" "$WORK/.claude/skills/" || die "can't copy the skill"
# The repository's bin file is pre-kompl.js, and npm link may point at another checkout.
printf '#!/bin/sh\nexec node "%s/bin/pre-kompl.js" "$@"\n' "$REPO" > "$RUN/bin/pre-kompl" && chmod +x "$RUN/bin/pre-kompl"
if [ -n "$FROM" ]; then
  for f in catalog.db catalog.db-wal catalog.db-shm; do [ -f "$FROM/$f" ] && cp "$FROM/$f" "$RUN/$f"; done
else
  (cd "$REPO" && npx tsx --no-warnings harness/known-answer.ts load "$PAIR/catalog.json" "$PAIR/answer-key.json" --db "$RUN/catalog.db") || die "the load failed"
fi

# Empty, not unset: src/config.ts loads .env only for variables that are not set. HOME
# stays, because claude needs its own login.
export PRE_KOMPL_DB="$RUN/catalog.db" PRE_KOMPL_HOME="$RUN/home" YOUTUBE_API_KEY= GITHUB_TOKEN= FIRECRAWL_API_KEY= FIRECRAWL_BUDGET=
unset ANTHROPIC_API_KEY
PATH="$(cd "$RUN/bin" && pwd):$PATH"
export PATH
{
  for v in PRE_KOMPL_DB PRE_KOMPL_HOME YOUTUBE_API_KEY GITHUB_TOKEN FIRECRAWL_API_KEY FIRECRAWL_BUDGET; do eval "echo \"$v=\${$v}\""; done
  echo "ANTHROPIC_API_KEY ${ANTHROPIC_API_KEY+is set}${ANTHROPIC_API_KEY-unset}"
  echo "PATH first entry=${PATH%%:*}"
} > "$RUN/env.txt"
echo "$RUN_CONCURRENCY" > "$RUN/concurrency.txt"
SCORE="cd $(quote "$REPO") && npx tsx --no-warnings harness/known-answer.ts score $(quote "$PAIR/catalog.json" "$PAIR/answer-key.json") --db $(quote "$RUN/catalog.db") --agent $(quote "$LABEL") --started \"\$(cat $(quote "$RUN/start.txt"))\" --ended \"\$(cat $(quote "$RUN/end.txt"))\" --concurrency $RUN_CONCURRENCY --transcript $(quote "$RUN/transcript.jsonl")--json > $(quote "$RUN/score.json")"
echo "cd $(quote "$WORK") && timeout 3600 claude -p $(quote "$PROMPT" "$@")< /dev/null > $(quote "$RUN/transcript.jsonl")2> $(quote "$RUN/stderr.txt")" > "$RUN/command.txt"
echo "$SCORE" >> "$RUN/command.txt"
if [ -n "$DRY" ]; then
  echo "Dry run: $RUN and $WORK are ready; no agent was started. It would run:"
  cat "$RUN/command.txt"
  exit 0
fi

date +%s > "$RUN/start.txt"
(cd "$WORK" && timeout 3600 claude -p "$PROMPT" "$@" < /dev/null > "$RUN/transcript.jsonl" 2> "$RUN/stderr.txt")
echo "claude exit $?" > "$RUN/exit.txt"
date +%s > "$RUN/end.txt"
sh -c "$SCORE"
