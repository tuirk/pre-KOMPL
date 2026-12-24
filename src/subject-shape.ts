// The consolidation step after the first full tagging under a newly set list (PRD
// Amendment 3, FR-49; D-019, D-021, D-023; method plan 2.3, 2.4 and 5.2). The list's
// shape is judged where the evidence is: once every save is tagged, subjects below the
// catalog's floor are retired (logged and undoable, asked by the run), and one subject
// far above the floor opens a split review that the agent answers by meaning. The run's
// digest waits for this round (`roundProblem`). No network, no LLM (NFR-1).
//
// Code never merges and never splits on its own: which saves belong together is a
// judgement of meaning, which is the agent's (method plan 2.4). Code only retires by a
// fixed rule, and every retirement goes through FEATURE-006's `applyChanges` with
// asked_by `run`, so its tags follow (`tags_follow`), a user's change is never reversed
// (`guard`), and `subjects undo` puts it back.
//
// The round record and the split reviews live in `meta`, for FEATURE-012's reason: they
// are not undoable changes, and `subjects undo` reverses "the last change". Old catalogs
// read both keys as "no record"; no schema step is needed.
//
// The subject modules import each other in a cycle, so nothing here uses an imported
// binding at the top level.
import type { DB } from "./db.js";
import { openDb } from "./db.js";
import { loadConfig } from "./config.js";
import { norm } from "./subject-list.js";
import { subjectCounts, tagGate } from "./subject-tagging.js";
import { applyChanges } from "./subject-corrections.js";
import { catalogCounts } from "./subject-digest.js";
import { openReproposal } from "./subject-reproposal.js";
import { sizePolicy, subjectSizes, type SizePolicy, type SubjectSize } from "./subject-size.js";
import type { Problem } from "./subject-trial.js";

const ROUND_KEY = "subject_consolidation";
const REVIEWS_KEY = "subject_split_reviews";
// A keep reason must say something; "fine" or "too short" is not a reason (R4).
const KEEP_REASON_MIN = 20;

export interface RoundRecord {
  list_set_change_id: number | null;
  first_at: string;
  at: string;
  runs: number;
  saves: number;
  size: SizePolicy;
  retired: Array<{ id: string; name: string; size: number; change_id: number }>;
  kept: Array<{ id: string; name: string; size: number; rule: string }>;
}

export interface SplitReview {
  subject_id: string;
  name: string;
  saves: number;
  opened_at: string;
  list_set_change_id: number | null;
  kept: { reason: string; at: string } | null;
}

export type ReviewState = "open" | "kept" | "split" | "subject_gone";

// ---- shared reads -------------------------------------------------------------------

function readJson(db: DB, key: string): unknown {
  const raw = (db.prepare("SELECT value FROM meta WHERE key = ?").get(key) as { value: string } | undefined)?.value;
  if (raw === undefined) return null;
  try {
    return JSON.parse(raw);
  } catch {
    // A hand-edited value that is not JSON reads as no record, as `readFlag` does; the
    // next round writes a clean one.
    return null;
  }
}

function writeJson(db: DB, key: string, value: unknown): void {
  db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)").run(key, JSON.stringify(value));
}

export function newestListSet(db: DB): { id: number; changed_at: number } | null {
  return (db.prepare("SELECT id, changed_at FROM subject_changes WHERE action = 'list_set' ORDER BY id DESC LIMIT 1").get() as
    | { id: number; changed_at: number }
    | undefined) ?? null;
}

export function readRound(db: DB): RoundRecord | null {
  const v = readJson(db, ROUND_KEY) as Partial<RoundRecord> | null;
  if (!v || typeof v !== "object" || typeof v.at !== "string") return null;
  return {
    list_set_change_id: v.list_set_change_id ?? null,
    first_at: v.first_at ?? v.at,
    at: v.at,
    runs: v.runs ?? 1,
    saves: v.saves ?? 0,
    size: v.size ?? sizePolicy(v.saves ?? 0),
    retired: Array.isArray(v.retired) ? v.retired : [],
    kept: Array.isArray(v.kept) ? v.kept : [],
  };
}

export function readReviews(db: DB): SplitReview[] {
  const v = readJson(db, REVIEWS_KEY) as { reviews?: SplitReview[] } | null;
  return v && Array.isArray(v.reviews) ? v.reviews : [];
}

// Computed when read, so no later change has to remember to close a review: a keep
// closes it, a live split of the subject after it opened closes it, and a subject that
// is no longer set (retired, merged) can't hold the digest for good (A8).
export function reviewState(db: DB, r: SplitReview): ReviewState {
  if (r.kept) return "kept";
  const split = db
    .prepare("SELECT 1 FROM subject_changes WHERE action = 'split' AND subject_id = ? AND undone_at IS NULL AND changed_at >= ? LIMIT 1")
    .get(r.subject_id, Date.parse(r.opened_at));
  if (split) return "split";
  const s = db.prepare("SELECT state FROM subjects WHERE id = ?").get(r.subject_id) as { state: string } | undefined;
  if (!s || s.state !== "set") return "subject_gone";
  return "open";
}

// Reviews open one at a time (D-019), so only the newest can be open.
export function openReview(db: DB): SplitReview | null {
  const reviews = readReviews(db);
  const last = reviews[reviews.length - 1];
  return last && reviewState(db, last) === "open" ? last : null;
}

// FEATURE-035's upkeep calls this too. One review at a time, for the largest subject
// above the split size that was never reviewed, or that has grown 1.5 times since its
// last review (whole numbers: size * 2 >= reviewed * 3), so a kept subject is not asked
// about again every run.
export function openSplitReviewIfDue(db: DB, policy: SizePolicy, sizes: SubjectSize[], listSetId: number | null, now: number): SplitReview | null {
  if (openReview(db)) return null;
  const reviews = readReviews(db);
  const lastOf = (id: string) => [...reviews].reverse().find((r) => r.subject_id === id);
  const over = sizes
    .filter((s) => s.size > policy.split_above)
    .sort((a, b) => b.size - a.size || (norm(a.name) < norm(b.name) ? -1 : norm(a.name) > norm(b.name) ? 1 : 0));
  for (const s of over) {
    const before = lastOf(s.id);
    if (before && s.size * 2 < before.saves * 3) continue;
    const review: SplitReview = { subject_id: s.id, name: s.name, saves: s.size, opened_at: new Date(now).toISOString(), list_set_change_id: listSetId, kept: null };
    writeJson(db, REVIEWS_KEY, { reviews: [...reviews, review] });
    return review;
  }
  return null;
}

// The digest's gate (TASK-083). It never blocks a catalog whose list is not set:
// `tagGate` refuses those first. A round is due once for every new `list_set` row, so a
// re-proposal set later is checked again.
export function roundProblem(db: DB): Problem | null {
  if (!db.prepare("SELECT 1 FROM subjects WHERE state = 'set' LIMIT 1").get()) return null;
  const round = readRound(db);
  if (!round || round.list_set_change_id !== (newestListSet(db)?.id ?? null)) {
    const waiting = subjectCounts(db).not_yet_tagged;
    const first = waiting > 0 ? `tag the ${waiting} waiting saves with \`pre-kompl subjects queue\`, then ` : "";
    return {
      rule: "consolidation_due",
      message: `The round after tagging under the newest list is not done; ${first}run \`pre-kompl subjects consolidate\`.`,
    };
  }
  const r = openReview(db);
  if (r) {
    return {
      rule: "split_review_open",
      message:
        `"${r.name}" (${r.saves} saves) is waiting for its split review; split it by meaning through \`pre-kompl subjects change\`, ` +
        `or keep it with \`pre-kompl subjects consolidate --keep "<reason>"\`.`,
    };
  }
  return null;
}

// A retirement undone later no longer stands, so only live ones are reported.
export function liveRetired(db: DB, round: RoundRecord): RoundRecord["retired"] {
  const undone = db.prepare("SELECT undone_at FROM subject_changes WHERE id = ?");
  return round.retired.filter((r) => (undone.get(r.change_id) as { undone_at: number | null } | undefined)?.undone_at === null);
}

export interface RoundSummary {
  state: "due" | "done" | "not_set";
  at: string | null;
  retired: RoundRecord["retired"];
  kept: RoundRecord["kept"];
  split_review: { name: string; saves: number; state: ReviewState; reason: string | null } | null;
}

// For `counts` and the digest: the round under the newest list setting, and the newest
// review opened under it.
export function roundSummary(db: DB): RoundSummary {
  if (!db.prepare("SELECT 1 FROM subjects WHERE state = 'set' LIMIT 1").get()) {
    return { state: "not_set", at: null, retired: [], kept: [], split_review: null };
  }
  const round = readRound(db);
  const listSet = newestListSet(db)?.id ?? null;
  if (!round || round.list_set_change_id !== listSet) return { state: "due", at: null, retired: [], kept: [], split_review: null };
  const review = [...readReviews(db)].reverse().find((r) => r.list_set_change_id === listSet) ?? null;
  return {
    state: "done",
    at: round.at,
    retired: liveRetired(db, round),
    kept: round.kept,
    split_review: review ? { name: review.name, saves: review.saves, state: reviewState(db, review), reason: review.kept?.reason ?? null } : null,
  };
}

// ---- `pre-kompl subjects consolidate` -----------------------------------------------

interface ConsolidateOut {
  consolidated: true;
  list_set_change_id: number | null;
  size: SizePolicy;
  retired: RoundRecord["retired"];
  kept: RoundRecord["kept"];
  split_review: SplitReview | null;
  not_yet_tagged: number;
}

interface KeepOut { split_review_kept: true; split_review: SplitReview }

function refuse(problems: Problem[], json: boolean | undefined): never {
  if (json) console.log(JSON.stringify({ consolidated: false, problems }, null, 2));
  else {
    console.error(`Refused; nothing was consolidated (${problems.length} problem${problems.length === 1 ? "" : "s"}):`);
    for (const p of problems) console.error(`  ${p.rule}: ${p.message}`);
  }
  process.exit(1);
}

// `pre-kompl subjects consolidate [--keep <reason>] [--json]`
// Without --keep: the round (retire below the floor, then open a split review if one is
// due). With --keep: only closes the open split review by keeping the subject (A7).
export function cmdSubjectsConsolidate(opts: { keep?: string; json?: boolean } = {}): void {
  const db = openDb(loadConfig().dbPath);
  let problem: Problem | null = null;
  let out: ConsolidateOut | KeepOut | null = null;
  try {
    problem = tagGate(db);
    if (!problem && openReproposal(db)) {
      problem = {
        rule: "reproposal_open",
        message: "A new proposed list is waiting to be set; consolidate after it replaces the list, and its saves are tagged.",
      };
    }
    if (!problem && opts.keep !== undefined) {
      const review = openReview(db);
      const reason = opts.keep.trim();
      if (!review) problem = { rule: "no_split_review", message: "No split review is open; `--keep` only closes one." };
      else if (reason.length < KEEP_REASON_MIN) {
        problem = {
          rule: "reason_too_short",
          message: `Say why "${review.name}" stays one subject in at least ${KEEP_REASON_MIN} characters (got ${reason.length}); the reason is shown in the digest.`,
        };
      } else {
        db.transaction(() => {
          const reviews = readReviews(db);
          const kept: SplitReview = { ...review, kept: { reason, at: new Date().toISOString() } };
          reviews[reviews.length - 1] = kept;
          writeJson(db, REVIEWS_KEY, { reviews });
          out = { split_review_kept: true, split_review: kept };
        })();
      }
    }
    if (!problem && !out) {
      const waiting = subjectCounts(db).not_yet_tagged;
      if (waiting > 0) {
        problem = {
          rule: "tagging_not_done",
          message: `${waiting} saves are not yet tagged; tag them first with \`pre-kompl subjects queue\`, so every subject's size is known.`,
        };
      }
    }
    if (!problem && !out) out = consolidate(db);
  } finally {
    db.close();
  }
  if (problem || !out) return refuse(problem ? [problem] : [], opts.json);
  const o = out as ConsolidateOut | KeepOut;
  if (opts.json) {
    console.log(JSON.stringify(o, null, 2));
    return;
  }
  if ("split_review_kept" in o) {
    const r = o.split_review;
    console.log(`Kept "${r.name}" (${r.saves} saves) as one subject: ${r.kept!.reason}`);
    console.log(`The split review is closed; it opens again only when "${r.name}" grows 1.5 times.`);
    console.log("Next: end the run with `pre-kompl subjects digest --write`.");
    return;
  }
  printRound(o);
}

function consolidate(db: DB): ConsolidateOut {
  let out: ConsolidateOut | null = null;
  db.transaction(() => {
    const now = Date.now();
    const counts = catalogCounts(db);
    const policy = sizePolicy(counts.saves);
    const listSet = newestListSet(db)?.id ?? null;
    const undoneRetire = db.prepare("SELECT 1 FROM subject_changes WHERE action = 'retire' AND subject_id = ? AND undone_at IS NOT NULL LIMIT 1");
    const retired: RoundRecord["retired"] = [];
    const kept: RoundRecord["kept"] = [];
    let setLeft = counts.subjects;
    // Smallest first (ties by name), so if the last-subject rule stops the round, the
    // subject left is the largest of the small ones.
    for (const s of subjectSizes(db, counts).filter((x) => x.size < policy.floor)) {
      // Undoing a retirement counts as the review (the same rule as upkeep's).
      if (undoneRetire.get(s.id)) {
        kept.push({ id: s.id, name: s.name, size: s.size, rule: "kept_after_undo" });
        continue;
      }
      if (setLeft <= 1) {
        kept.push({ id: s.id, name: s.name, size: s.size, rule: "last_subject" });
        continue;
      }
      // One `applyChanges` call each, so each retirement is its own undoable change.
      const res = applyChanges(db, [{ action: "retire", subject: s.id }], "run");
      if (res.changed) {
        retired.push({ id: s.id, name: s.name, size: s.size, change_id: res.changes[0].change_id });
        setLeft--;
      } else {
        kept.push({ id: s.id, name: s.name, size: s.size, rule: res.problems[0]?.rule ?? "refused" });
      }
    }
    // The sizes after retiring: a retired subject's saves went back to the queue.
    const review = openSplitReviewIfDue(db, policy, subjectSizes(db), listSet, now) ?? openReview(db);
    const prev = readRound(db);
    const at = new Date(now).toISOString();
    const record: RoundRecord =
      prev && prev.list_set_change_id === listSet
        ? { ...prev, at, runs: prev.runs + 1, saves: counts.saves, size: policy, retired: [...prev.retired, ...retired], kept }
        : { list_set_change_id: listSet, first_at: at, at, runs: 1, saves: counts.saves, size: policy, retired, kept };
    writeJson(db, ROUND_KEY, record);
    out = { consolidated: true, list_set_change_id: listSet, size: policy, retired, kept, split_review: review, not_yet_tagged: subjectCounts(db).not_yet_tagged };
  })();
  return out!;
}

const KEPT_WHY: Record<string, string> = {
  kept_after_undo: "its retirement was undone, which counts as its review",
  last_subject: "it is the last subject on the list",
  protected_user_change: "the user changed it, and only the user can retire it",
};

function printRound(o: ConsolidateOut): void {
  const p = o.size;
  console.log(`Round after tagging, for ${p.saves} saves: each subject needs at least ${p.floor} saves; a subject above ${p.split_above} saves is reviewed for a split.`);
  if (o.retired.length === 0) console.log("Retired: none.");
  for (const r of o.retired) console.log(`  Retired "${r.name}" (${r.size} saves), change #${r.change_id}; undo with \`pre-kompl subjects undo\`.`);
  for (const k of o.kept) console.log(`  Kept "${k.name}" (${k.size} saves): ${k.rule} (${KEPT_WHY[k.rule] ?? "its retirement was refused"}).`);
  const r = o.split_review;
  console.log(r ? `Split review open: "${r.name}" (${r.saves} saves).` : "Split review: none.");
  console.log("\nNext, in order:");
  if (o.not_yet_tagged > 0) console.log(`  - Tag the ${o.not_yet_tagged} saves that went back to the queue: \`pre-kompl subjects queue --json\`, then \`pre-kompl subjects tag <file>\`.`);
  if (r) {
    console.log(
      `  - Answer the split review: split "${r.name}" by meaning with \`pre-kompl subjects change <file>\` (split changes need no topic words), ` +
        `or keep it with \`pre-kompl subjects consolidate --keep "<reason>"\`.`
    );
  }
  console.log(`  - Group the no-fit wishes: \`pre-kompl subjects wishes --json\`, then \`pre-kompl subjects add-wished <file>\` (groups of at least ${p.floor} saves).`);
  console.log("  - End the run with `pre-kompl subjects digest --write`.");
}
