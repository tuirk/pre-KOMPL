// The upkeep run after each sync (PRD Amendment 2 Change 1 step 11, FR-31; FEATURE-013;
// docs/decisions/subject-design.md). Once the list is set, the agent keeps it current
// without the user: it groups the wishes of no-fit saves by meaning and code adds a
// subject for each group on enough saves (through the list rules), it re-tags the saves
// a new subject affects and retries unsure saves (subject-tagging.ts), and each upkeep
// run retires a subject below the keep floor at this sync and the one before and opens a
// split review when one is due, by the same size rules as consolidation (FEATURE-035).
// Every list or tag change is logged and can be undone. No network, no LLM (NFR-1): the
// agent's grouping arrives as a file, and grouping by meaning is the agent's word.
//
// Writes: `add` rows and their subjects through `addSubjects`, `retire` rows through
// FEATURE-006's `applyChanges` (asked_by `run`), the upkeep runs in `meta`, and a split
// review through subject-shape.ts. The runs live in `meta` for FEATURE-012's reason: a
// run record is not an undoable change, and `subjects undo` reverses "the last change".
import type { DB } from "./db.js";
import { openDb } from "./db.js";
import { loadConfig } from "./config.js";
import { DEFAULT_MIN_SAVES } from "./subject-gather.js";
import { readInput } from "./subject-sample.js";
import { norm } from "./subject-list.js";
import { shortWish } from "./subject-checks.js";
import { retagOffer, subjectCounts, tagGate } from "./subject-tagging.js";
import { addSubjects, applyChanges, subjectProtection, type NewSubject } from "./subject-corrections.js";
import { catalogCounts, reproposalFlag } from "./subject-digest.js";
import { lastImportAt, reviewList } from "./subject-import.js";
import { openReproposal } from "./subject-reproposal.js";
import type { Problem } from "./subject-trial.js";
import { catalogSaves, sizePolicy, subjectSizes } from "./subject-size.js";
import { newestListSet, openReview, openSplitReviewIfDue } from "./subject-shape.js";

const RUNS_KEY = "subject_upkeep_runs";
const RUNS_KEPT = 20;

// `empty` is the record's shape before FEATURE-035, read as `small`. A record without
// `import_at` has no known sync, so the next call counts as a new run, as it did then.
interface UpkeepRun {
  run: number; at: string; import_at?: number; small: string[]; empty?: string[]; retired: string[]; kept: Array<{ id: string; rule: string }>;
}

// ---- shared reads -------------------------------------------------------------------

function readRuns(db: DB): UpkeepRun[] {
  const raw = (db.prepare("SELECT value FROM meta WHERE key = ?").get(RUNS_KEY) as { value: string } | undefined)?.value;
  if (!raw) return [];
  try {
    const v = JSON.parse(raw) as { runs?: UpkeepRun[] };
    return Array.isArray(v.runs) ? v.runs.map((r) => ({ ...r, small: r.small ?? r.empty ?? [] })) : [];
  } catch {
    // A hand-edited value that is not JSON reads as no runs; the next run writes a clean one.
    return [];
  }
}

interface WishTag { save: string; title: string | null; wish: string; tag: string; batch: string }

// Live no-fit tags with a wish. A wish a live `add` row already used is left out, so
// one wish makes one subject; undoing the add gives it back. A short wish (D-039) stays
// on its save but is never offered as a subject: this is the one place it leaves the
// wish flow, so `wishes`, `add-wished` and upkeep's count agree.
function liveWishes(db: DB): { open: Map<string, WishTag>; used: Map<string, WishTag>; short: Map<string, WishTag> } {
  const usedTags = new Set<string>();
  for (const r of db.prepare("SELECT new_json FROM subject_changes WHERE action = 'add' AND undone_at IS NULL").all() as Array<{ new_json: string }>) {
    for (const w of (JSON.parse(r.new_json).from_wishes ?? []) as Array<{ tag: string }>) usedTags.add(w.tag);
  }
  const rows = db
    .prepare(
      `SELECT t.id, t.instance_id, t.wish, t.batch_id, i.title FROM subject_tags t JOIN instances i ON i.id = t.instance_id
       WHERE t.batch_id IS NOT NULL AND t.outcome = 'no_fit' AND t.wish IS NOT NULL AND trim(t.wish) != '' ORDER BY t.instance_id`
    )
    .all() as Array<{ id: string; instance_id: string; wish: string; batch_id: string; title: string | null }>;
  const open = new Map<string, WishTag>();
  const used = new Map<string, WishTag>();
  const short = new Map<string, WishTag>();
  for (const r of rows) {
    const w = { save: r.instance_id, title: r.title, wish: r.wish, tag: r.id, batch: r.batch_id };
    (shortWish(r.wish) ? short : usedTags.has(r.id) ? used : open).set(r.instance_id, w);
  }
  return { open, used, short };
}

function refuse(problems: Problem[], json: boolean | undefined, what: string, key: "shown" | "changed" | "run"): never {
  if (json) console.log(JSON.stringify({ [key]: false, problems }, null, 2));
  else {
    console.error(`Refused; ${what} (${problems.length} problem${problems.length === 1 ? "" : "s"}):`);
    for (const p of problems) console.error(`  ${p.rule}: ${p.message}`);
  }
  process.exit(1);
}

// The list is not changed under an open re-proposal: the replacement diffs against the
// set list, and a subject added now would be dropped by it.
function reproposalOpen(db: DB): Problem | null {
  return openReproposal(db)
    ? {
        rule: "reproposal_open",
        message: "A new proposed list is waiting to be set (with or without its trial); add subjects after it replaces the list (or put them in its fix round).",
      }
    : null;
}

// ---- `pre-kompl subjects wishes` ----------------------------------------------------

// `pre-kompl subjects wishes [--json]`: reads only. The tally is by `norm` spelling;
// grouping by meaning is the agent's job.
export function cmdSubjectsWishes(opts: { json?: boolean } = {}): void {
  const db = openDb(loadConfig().dbPath);
  let gate: Problem | null = null;
  let out: { saves: WishTag[]; wishes: Array<{ wish: string; saves: number }>; used: number } | null = null;
  let floor = 0;
  try {
    floor = sizePolicy(catalogSaves(db)).floor;
    gate = tagGate(db);
    if (!gate) {
      const { open, used } = liveWishes(db);
      const tally = new Map<string, { wish: string; saves: number }>();
      for (const w of open.values()) {
        const t = tally.get(norm(w.wish)) ?? { wish: w.wish, saves: 0 };
        t.saves++;
        tally.set(norm(w.wish), t);
      }
      out = {
        saves: [...open.values()],
        wishes: [...tally.values()].sort((a, b) => b.saves - a.saves || (norm(a.wish) < norm(b.wish) ? -1 : 1)),
        used: used.size,
      };
    }
  } finally {
    db.close();
  }
  if (gate || !out) return refuse(gate ? [gate] : [], opts.json, "nothing was shown", "shown");
  const o = out as { saves: WishTag[]; wishes: Array<{ wish: string; saves: number }>; used: number };
  if (opts.json) {
    console.log(JSON.stringify(o, null, 2));
    return;
  }
  console.log(`${o.saves.length} no-fit saves with a wish (${o.used} more already made a subject):`);
  for (const s of o.saves) console.log(`  ${s.save}  wish "${s.wish}"  ${s.title ?? "(no title)"}`);
  console.log(`Wishes by spelling: ${o.wishes.map((w) => `${w.wish} (${w.saves})`).join(", ") || "none"}`);
  console.log(
    "\nGroup them by meaning and send the groups with `pre-kompl subjects add-wished <file|->`; " +
      `a group on at least ${floor} saves (the floor for this catalog) becomes a subject.`
  );
}

// ---- `pre-kompl subjects add-wished` ------------------------------------------------

interface RawGroup { name: unknown; for: unknown; not_for: unknown; variants: unknown; saves: string[] }

function parseGroups(text: string): { groups: RawGroup[]; problems: Problem[] } {
  const shape = 'The file must be JSON of the shape { "subjects": [ { "name", "for", "not_for", "variants"?: [..], "saves": [save ids] } ] }.';
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return { groups: [], problems: [{ rule: "bad_shape", message: `The file is not valid JSON: ${(e as Error).message}` }] };
  }
  const raw = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>).subjects : undefined;
  if (!Array.isArray(raw) || raw.length === 0) return { groups: [], problems: [{ rule: "bad_shape", message: shape }] };
  const problems: Problem[] = [];
  const groups: RawGroup[] = [];
  raw.forEach((g, i) => {
    const pos = `group ${i + 1}`;
    if (!g || typeof g !== "object" || Array.isArray(g)) {
      problems.push({ rule: "bad_shape", message: `${pos} is not an object.` });
      return;
    }
    const r = g as Record<string, unknown>;
    if (!Array.isArray(r.saves) || r.saves.length === 0 || r.saves.some((s) => typeof s !== "string" || s.trim() === "")) {
      problems.push({ rule: "bad_shape", message: `${pos}: "saves" must be a non-empty array of save ids.` });
      return;
    }
    const saves = (r.saves as string[]).map((s) => s.trim());
    if (new Set(saves).size !== saves.length) {
      problems.push({ rule: "bad_shape", message: `${pos}: a save is listed twice.` });
      return;
    }
    groups.push({ name: r.name, for: r.for, not_for: r.not_for, variants: r.variants, saves });
  });
  return { groups, problems };
}

// `pre-kompl subjects add-wished <file|-> [--json]`
// The save checks run on every group first, then the floor split, then the list
// rules on the whole set list plus the new subjects. A group under the threshold is
// returned, not refused: it waits for more saves with that wish.
export function cmdSubjectsAddWished(file: string, opts: { json?: boolean } = {}): void {
  const input = parseGroups(readInput(file));
  if (input.problems.length) refuse(input.problems, opts.json, "nothing was added", "changed");

  const db = openDb(loadConfig().dbPath);
  // A new subject meets the same floor as every other (FR-48): no flag lowers it.
  const minSaves = sizePolicy(catalogSaves(db)).floor;
  let problems: Problem[] = [];
  let out: {
    changed: boolean; batch: string | null; added: Array<{ id: string; name: string; change_id: number; saves: string[] }>;
    below_threshold: Array<{ name: string; saves: string[] }>; retag_offer: number;
  } | null = null;
  try {
    const gate = tagGate(db) ?? reproposalOpen(db);
    if (gate) {
      problems = [gate];
    } else {
      const { open, used, short } = liveWishes(db);
      const inGroup = new Map<string, number>();
      input.groups.forEach((g, i) => {
        const pos = `group ${i + 1}${typeof g.name === "string" ? ` "${g.name}"` : ""}`;
        for (const s of g.saves) {
          if (inGroup.has(s)) {
            problems.push({ rule: "save_in_two_groups", message: `${s} is in group ${inGroup.get(s)! + 1} and ${pos}; a wish makes one subject.` });
            continue;
          }
          inGroup.set(s, i);
          if (open.has(s)) continue;
          if (used.has(s)) {
            problems.push({ rule: "wish_already_used", message: `${pos}: the wish of ${s} ("${used.get(s)!.wish}") already made a subject; see \`pre-kompl subjects log\`.` });
          } else {
            problems.push({
              rule: "not_a_wish",
              message:
                `${pos}: ${s} is not a no-fit save with a wish; \`pre-kompl subjects wishes --json\` lists them.` +
                (short.has(s) ? ` Its wish "${short.get(s)!.wish}" is under 3 letters: it stays on its save as a tag word and makes no subject.` : ""),
            });
          }
        }
      });
      if (problems.length === 0) {
        const str = (v: unknown) => (typeof v === "string" ? v : "");
        const passing = input.groups.filter((g) => g.saves.length >= minSaves);
        const below = input.groups.filter((g) => g.saves.length < minSaves).map((g) => ({ name: str(g.name), saves: g.saves }));
        let added: Array<{ id: string; name: string; change_id: number; saves: string[] }> = [];
        let batch: string | null = null;
        if (passing.length) {
          const entries: NewSubject[] = passing.map((g) => ({
            name: str(g.name),
            for: str(g.for),
            not_for: str(g.not_for),
            variants: Array.isArray(g.variants) ? (g.variants as unknown[]).map((v) => (typeof v === "string" ? v : "")) : [],
            from_wishes: g.saves.map((s) => ({ save: s, tag: open.get(s)!.tag, wish: open.get(s)!.wish })),
            min_saves: minSaves,
          }));
          const res = addSubjects(db, entries, "run");
          if (!res.changed) problems = res.problems;
          else {
            batch = res.batch;
            added = res.added.map((a, i) => ({ ...a, saves: passing[i].saves }));
          }
        }
        if (problems.length === 0) {
          out = { changed: added.length > 0, batch, added, below_threshold: below, retag_offer: retagOffer(db).offer.size };
        }
      }
    }
  } finally {
    db.close();
  }
  if (!out) return refuse(problems, opts.json, "nothing was added", "changed");
  const o = out as NonNullable<typeof out>;
  if (opts.json) {
    console.log(JSON.stringify(o, null, 2));
    return;
  }
  if (o.added.length === 0) console.log(`No group reached ${minSaves} saves; nothing was added.`);
  for (const a of o.added) console.log(`Added "${a.name}" (${a.id}) from ${a.saves.length} wishes, change #${a.change_id}.`);
  for (const b of o.below_threshold) console.log(`Not added: "${b.name}" has ${b.saves.length} of ${minSaves} saves; it waits for more.`);
  if (o.added.length) {
    console.log(
      `\n${o.retag_offer} saves are offered for re-tagging: \`pre-kompl subjects queue --retag --json\`. ` +
        "Undo the newest addition with `pre-kompl subjects undo --asked-by <user|agent>`."
    );
  }
}

// ---- `pre-kompl subjects upkeep` ----------------------------------------------------

interface Checklist {
  not_yet_tagged: number; wishes: number; retag_offer: number; retry_limit: number; review_words: number; reproposal_flag: boolean;
  split_review: { name: string; saves: number } | null;
}

// `pre-kompl subjects upkeep [--json]`: opens an upkeep run. A set subject below the
// keep floor (`sizePolicy`: half the floor, at least 3) at this run and at the previous
// one is retired; its size counts sure tags, topic-word saves and unsure tags, as
// consolidation does. A subject added after the previous run was not in its list, so it
// has this run and the next to gather saves first. A subject whose retirement was undone
// is never retired by upkeep again: undoing counts as the review. A run is one sync: a
// second call with no import since the last run retires nothing and records no run, so
// two calls in one session can't stand for two syncs (FU-055). Then, as consolidation,
// one split review opens for a subject past the split size.
interface UpkeepOut {
  run: number; at: string; same_sync: boolean; keep_floor: number;
  retired: Array<{ id: string; name: string; change_id: number }>; kept: Array<{ id: string; name: string; rule: string }>;
  small: Array<{ id: string; name: string; size: number }>; retire_skipped: string | null; checklist: Checklist;
}

export function cmdSubjectsUpkeep(opts: { json?: boolean } = {}): void {
  const db = openDb(loadConfig().dbPath);
  let gate: Problem | null = null;
  let out: UpkeepOut | null = null;
  try {
    gate = tagGate(db);
    if (!gate) {
      db.transaction(() => {
        const runs = readRuns(db);
        const previous = runs[runs.length - 1] ?? null;
        const now = Date.now();
        const mark = lastImportAt(db);
        const sameSync = previous !== null && previous.import_at === mark;
        const counts = catalogCounts(db);
        const policy = sizePolicy(counts.saves);
        // Smallest first, so `last_subject` keeps the largest of the small ones, as
        // consolidation does.
        const small = subjectSizes(db, counts).filter((s) => s.size < policy.keep_floor);
        const retired: Array<{ id: string; name: string; change_id: number }> = [];
        const kept: Array<{ id: string; name: string; rule: string }> = [];
        let skipped: string | null = null;
        const proposing = openReproposal(db) !== null;
        if (proposing) {
          skipped = "a new list is being proposed";
        } else if (previous && !sameSync) {
          const wasSmall = new Set(previous.small);
          const undoneRetire = db.prepare("SELECT 1 FROM subject_changes WHERE action = 'retire' AND subject_id = ? AND undone_at IS NOT NULL LIMIT 1");
          let setLeft = counts.per_subject.length;
          // AC-004: a subject new on the list (from wishes, a split or a re-proposal)
          // whose offered saves were not re-tagged yet is small only because its saves
          // were never tried, so it is kept until they are.
          const pending = new Set<string>();
          for (const e of retagOffer(db).offer.values()) for (const s of e.new_subjects) pending.add(s.id);
          for (const { id, name } of small) {
            if (!wasSmall.has(id)) continue;
            if (undoneRetire.get(id)) {
              kept.push({ id, name, rule: "kept_after_undo" });
              continue;
            }
            // FEATURE-038: a subject whose name, notes, state or groups the user set or
            // restored is not retired. `applyChanges` would refuse it anyway; the call is
            // here so FEATURE-035's retirement rule keeps it.
            if (subjectProtection(db, id)) {
              kept.push({ id, name, rule: "protected_user_change" });
              continue;
            }
            if (pending.has(id)) {
              kept.push({ id, name, rule: "retag_pending" });
              continue;
            }
            if (setLeft <= 1) {
              kept.push({ id, name, rule: "last_subject" });
              continue;
            }
            const res = applyChanges(db, [{ action: "retire", subject: id }], "run");
            if (res.changed) {
              retired.push({ id, name, change_id: res.changes[0].change_id });
              setLeft--;
            } else {
              kept.push({ id, name, rule: res.problems[0]?.rule ?? "refused" });
            }
          }
        }
        let run: number;
        let at: string;
        if (sameSync) {
          run = previous!.run;
          at = previous!.at;
        } else {
          run = (previous?.run ?? 0) + 1;
          at = new Date(now).toISOString();
          // `small` is as found at the start, retired ones included, so a retirement
          // undone later is still seen as small next run and meets `kept_after_undo`.
          const record: UpkeepRun = {
            run, at, import_at: mark, small: small.map((s) => s.id), retired: retired.map((r) => r.id), kept: kept.map((k) => ({ id: k.id, rule: k.rule })),
          };
          db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)").run(RUNS_KEY, JSON.stringify({ runs: [...runs, record].slice(-RUNS_KEPT) }));
        }
        // Sizes after this run's retirements. No review opens under an open re-proposal,
        // for the same reason no subject retires: the new list replaces this one. One
        // already open is still shown, since it holds the digest.
        const review = proposing
          ? openReview(db)
          : openSplitReviewIfDue(db, policy, subjectSizes(db), newestListSet(db)?.id ?? null, now) ?? openReview(db);
        const offer = retagOffer(db);
        out = {
          run, at, same_sync: sameSync, keep_floor: policy.keep_floor, retired, kept,
          small: small.map((s) => ({ id: s.id, name: s.name, size: s.size })), retire_skipped: skipped,
          checklist: {
            not_yet_tagged: subjectCounts(db).not_yet_tagged,
            wishes: liveWishes(db).open.size,
            retag_offer: offer.offer.size,
            retry_limit: offer.retry_limit,
            review_words: reviewList(db, DEFAULT_MIN_SAVES).words,
            reproposal_flag: reproposalFlag(db).set,
            split_review: review ? { name: review.name, saves: review.saves } : null,
          },
        };
      })();
    }
  } finally {
    db.close();
  }
  if (gate || !out) return refuse(gate ? [gate] : [], opts.json, "no upkeep run was opened", "run");
  // Assigned inside the transaction callback, which TypeScript's narrowing can't see.
  const o = out as unknown as UpkeepOut;
  if (opts.json) {
    console.log(JSON.stringify(o, null, 2));
    return;
  }
  const c = o.checklist;
  if (o.same_sync) console.log(`Upkeep run ${o.run} again: no import since ${o.at}, so retirement is judged once per sync.`);
  else console.log(`Upkeep run ${o.run} (${o.at})`);
  console.log(`Below the keep floor (${o.keep_floor} saves): ${o.small.map((s) => `${s.name} (${s.size})`).join(", ") || "none"}`);
  if (o.retire_skipped) console.log(`Retirement and the split review skipped: ${o.retire_skipped}.`);
  for (const r of o.retired) {
    console.log(`  Retired "${r.name}" (${r.id}), below the keep floor at this run and the one before; change #${r.change_id}, undo with \`pre-kompl subjects undo\`.`);
  }
  for (const k of o.kept) console.log(`  Kept "${k.name}" (${k.id}): ${k.rule}`);
  console.log("\nChecklist:");
  console.log(`  Not yet tagged:        ${c.not_yet_tagged}`);
  console.log(`  Wishes not yet used:   ${c.wishes}`);
  console.log(`  Offered for re-tag:    ${c.retag_offer} (${c.retry_limit} unsure saves stay unsure after 2 retries)`);
  console.log(`  Topic words to review: ${c.review_words}`);
  console.log(`  New list requested:    ${c.reproposal_flag ? "yes" : "no"}`);
  console.log(c.split_review ? `  Split review open:     "${c.split_review.name}" (${c.split_review.saves} saves)` : "  Split review:          none");
  console.log("\nSteps, in order:");
  console.log("  1. Tag the queue: `pre-kompl subjects queue --json`, then `pre-kompl subjects tag <file>`.");
  console.log("  2. Group the wishes by meaning: `pre-kompl subjects wishes --json`, then `pre-kompl subjects add-wished <file>`.");
  console.log("  3. Re-tag: `pre-kompl subjects queue --retag --json`, then `pre-kompl subjects tag <file> --retag`.");
  console.log(
    "  4. When a new list is requested: start it with `pre-kompl subjects sample --redraw --json` and the new sample's summaries, " +
      "then one new proposal with `pre-kompl subjects propose <file>` " +
      "(inputs: `subjects new-words --json`, `subjects wishes --json`, `subjects counts --json`), then `subjects set` (the trial is optional)."
  );
  if (c.split_review) {
    console.log(
      "  5. Answer the split review: split it by meaning with `pre-kompl subjects change <file>`, " +
        'or keep it with `pre-kompl subjects consolidate --keep "<reason>"`.'
    );
  }
  console.log(`  ${c.split_review ? 6 : 5}. End the run with \`pre-kompl subjects digest --write\`.`);
}
