// One size policy for the subject list, worked out from the catalog's size N (D-018,
// D-020, D-019; method plan 2.2). A subject earns its place by literary warrant: it is
// kept only when enough saves are about it, and "enough" grows with the catalog (3% of
// the saves, from 3 up to 20), the way topic-model floors scale with the corpus. The
// band and the split-review size follow from the floor, so one number moves them all.
// No command takes a flag for these values (FR-48, D-030): a run that could lower the
// floor would retire nothing and keep every crumb.
//
// The subject modules import each other in a cycle, so nothing here uses an imported
// binding at the top level.
import type { DB } from "./db.js";
import { catalogCounts, type CatalogCounts } from "./subject-digest.js";
import { norm } from "./subject-list.js";
import { saveSubjectStates } from "./subject-tagging.js";

export interface SizePolicy { saves: number; floor: number; keep_floor: number; band: { low: number; high: number }; split_above: number }

// a / b rounded half up, in whole numbers, so no float rounding moves a boundary.
const roundHalfUp = (a: number, b: number) => Math.floor((2 * a + b) / (2 * b));

export function sizePolicy(n: number): SizePolicy {
  const saves = Math.max(0, Math.floor(n));
  const floor = Math.max(3, Math.min(20, Math.floor((3 * saves + 99) / 100)));
  // A set subject already earned its place, so upkeep lets it shrink to half the floor
  // before it goes (FEATURE-035 reads this).
  const keep_floor = Math.max(3, Math.floor((floor + 1) / 2));
  return {
    saves,
    floor,
    keep_floor,
    band: { low: roundHalfUp(saves, 5 * floor), high: roundHalfUp(2 * saves, 5 * floor) },
    split_above: 6 * floor,
  };
}

// Every instance, whatever its ingest status: the same N as `saveSubjectStates(db).size`.
export function catalogSaves(db: DB): number {
  return (db.prepare("SELECT COUNT(*) AS n FROM instances").get() as { n: number }).n;
}

export interface SubjectSize { id: string; name: string; saves: number; unsure: number; size: number }

// A subject's size counts its sure tags, its topic-word saves and its unsure tags
// (method plan 2.2, "floor counting"): an unsure tag is still a save the agent read as
// about this subject, and leaving it out would retire planted small subjects whose
// saves were thin. The counts' own figures keep unsure apart, as before.
export function subjectSizes(db: DB, counts: CatalogCounts = catalogCounts(db)): SubjectSize[] {
  const unsure = new Map<string, number>();
  for (const s of saveSubjectStates(db).values()) {
    if (s.state === "unsure" && s.subject_id !== null) unsure.set(s.subject_id, (unsure.get(s.subject_id) ?? 0) + 1);
  }
  return counts.per_subject
    .map((s) => {
      const u = unsure.get(s.id) ?? 0;
      return { id: s.id, name: s.name, saves: s.saves, unsure: u, size: s.saves + u };
    })
    .sort((a, b) => a.size - b.size || (norm(a.name) < norm(b.name) ? -1 : norm(a.name) > norm(b.name) ? 1 : 0));
}
