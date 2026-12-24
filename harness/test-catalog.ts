// Known-answer test catalogs (FEATURE-015, FR-47, D-010): the file format, its
// validation, the offline loader and the silver-check builder. A builder tool, not a
// product feature: it lives outside src/ so it is never published, and it writes only
// under the git-ignored test-fixtures/ folder.
//
// The loader writes rows through the product's own row code (createWorkForInstance,
// upsertItem, which calls upsertInstanceFts), so a loaded save is searchable exactly
// like an ingested one. It writes its own instance INSERT because every pipeline's
// instance writer fetches, or forces `missing_api_key` without a key.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { openDb, type DB } from "../src/db.js";
import { IngestContext } from "../src/context.js";
import type { Config } from "../src/config.js";
import type { Source } from "../src/types.js";
import { classifyUrl } from "../src/url-classify.js";
import { canonicalizeForSource } from "../src/canonicalize.js";
import { kindForWebSave } from "../src/kind-rules.js";
import { hashShort, upsertItem } from "../src/sources/web.js";
import { createWorkForInstance } from "../src/authorities.js";
import { norm } from "../src/subject-list.js";
import { folderPaths, mainFolder, payloadOf, strings } from "../src/subject-sample.js";

export const FITS_NOTHING = "FITS NOTHING";

export interface Problem { rule: string; message: string }

// FU-016: the harness is the first writer of `parked` and `taken_over`. The link
// states still load, with partial always carrying its reason, but since D-025 they
// no longer make a tag unsure; only thin own text does.
const LINK_STATES = {
  ok: { ingest_status: "ok", partial_reason: null, access_status: "live" },
  dead: { ingest_status: "partial", partial_reason: "dead_link", access_status: "broken" },
  parked: { ingest_status: "partial", partial_reason: "parked", access_status: "broken" },
  taken_over: { ingest_status: "partial", partial_reason: "taken_over", access_status: "broken" },
} as const;
export type LinkState = keyof typeof LINK_STATES;

export interface TestSave {
  id: string;
  url: string;
  title: string;
  description: string;
  folder: string;
  video_tags: string[];
  link_state: LinkState;
}

export interface KeySubject { name: string; for: string; not_for: string }

// Answer key v2 (FEATURE-031): how coarse or fine a fair list may be. The scorer reads
// only these fields, never the free-form notes.
export interface Granularity {
  rule: string;
  min_subject_saves: number;
  tolerate_clean_splits: boolean;
  declared_merges: Array<[string, string]>;
}
export interface ExtraGroup { name: string; saves: string[] }

export interface AnswerKey {
  writer_model: string;
  subjects: KeySubject[];
  saves: Record<string, string>;
  notes?: unknown;
  granularity?: Granularity | null;
  acceptable_extra_groups?: ExtraGroup[];
}

// A save with its address resolved the way ingest would, and its key value in the
// key's own spelling (a planted subject's name, or FITS_NOTHING).
export interface ResolvedSave extends TestSave {
  source: Source;
  canonical: string;
  native_id: string;
  kind: string;
  instance_id: string;
  truth: string;
}

// ---- the test folder guard ---------------------------------------------------------

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const TEST_FOLDER = join(ROOT, "test-fixtures");

// path.relative ignores letter case on win32, and gives an absolute path across
// drives, so both a different drive and a `..` climb count as outside.
export function insideTestFolder(p: string): boolean {
  const rel = relative(TEST_FOLDER, resolve(p));
  return rel !== "" && !isAbsolute(rel) && rel.split(/[\\/]/)[0] !== "..";
}

function outside(flag: string, p: string): Problem {
  return {
    rule: "outside_test_folder",
    message: `${flag} ${resolve(p)} is not inside ${TEST_FOLDER}; the harness reads and writes only there (git-ignored), never a real catalog.`,
  };
}

// ---- reading and validating the pair -----------------------------------------------

function readJson(path: string, what: string, problems: Problem[]): unknown {
  try {
    return JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
  } catch (e) {
    problems.push({ rule: "bad_shape", message: `The ${what} ${path} is not readable JSON: ${(e as Error).message}` });
    return undefined;
  }
}

const isNF = (v: string) => norm(v) === norm(FITS_NOTHING);
const SOURCE_PREFIX: Record<Source, string> = { web: "web", youtube: "yt", github: "gh", twitter: "tw" };

// The source, canonical address, native id, kind and instance id ingest would give.
// A shortener is kept as web with no resolution: resolving it is a network call.
function resolveAddress(url: string):
  | { source: Source; canonical: string; native_id: string; kind: string; instance_id: string }
  | { reason: string } {
  const c = classifyUrl(url);
  if (c.kind === "unsupported") return { reason: c.reason };
  if (c.kind === "gist") return { reason: "gists are out of scope" };
  const source: Source = c.kind === "shortener" ? "web" : c.source;
  const canon = canonicalizeForSource(source, url);
  if (!canon) return { reason: `the ${source} rules can't read this address` };
  // The web kind comes from the same rule and the same (empty) page labels the payload
  // stores, so a later `reclassify` gives the same kind.
  const kind = source === "web" ? kindForWebSave({ url: canon.canonical, labels: { og_type: null, json_ld_types: [] } }) : canon.kind;
  // An opaque id: it shows no save id, so the agent can't read the key's order from it.
  const instance_id = `inst_${SOURCE_PREFIX[source]}_${hashShort(canon.canonical)}`;
  return { source, canonical: canon.canonical, native_id: canon.nativeId, kind, instance_id };
}

const SAVE_STRING_FIELDS = ["url", "title", "description", "folder"] as const;

// Every mistake gives one message, and the caller writes nothing when there is any:
// the product's refusal pattern, so one round fixes a whole file.
export function readTestCatalog(
  catalogPath: string,
  keyPath: string
): { saves: ResolvedSave[]; key: AnswerKey | null; problems: Problem[] } {
  const problems: Problem[] = [];
  const rawCatalog = readJson(catalogPath, "catalog", problems);
  const rawKey = readJson(keyPath, "answer key", problems);
  const saves: ResolvedSave[] = [];

  // The key first, so each save can be given its truth.
  let key: AnswerKey | null = null;
  const plantedByNorm = new Map<string, string>();
  if (rawKey !== undefined) {
    const k = rawKey as Record<string, unknown>;
    if (!k || typeof k !== "object" || Array.isArray(k)) {
      problems.push({ rule: "bad_shape", message: "The answer key must be an object with writer_model, subjects and saves." });
    } else {
      if (typeof k.writer_model !== "string") problems.push({ rule: "bad_shape", message: "The answer key's writer_model must be a string." });
      const subjects: KeySubject[] = [];
      if (!Array.isArray(k.subjects)) {
        problems.push({ rule: "bad_shape", message: "The answer key's subjects must be an array of { name, for, not_for }." });
      } else {
        k.subjects.forEach((s: unknown, i: number) => {
          const o = s as Record<string, unknown>;
          if (!o || typeof o !== "object" || typeof o.name !== "string" || o.name.trim() === "") {
            problems.push({ rule: "bad_shape", message: `Answer key subject ${i + 1} has no name.` });
            return;
          }
          // The notes are for the reader of the key; a missing note is read as empty,
          // a note of the wrong type is a mistake.
          for (const f of ["for", "not_for"] as const) {
            if (o[f] !== undefined && typeof o[f] !== "string") {
              problems.push({ rule: "bad_shape", message: `Answer key subject "${o.name}": "${f}" must be a string.` });
            }
          }
          if (plantedByNorm.has(norm(o.name))) {
            problems.push({ rule: "duplicate_subject", message: `The answer key lists the subject "${o.name}" twice.` });
            return;
          }
          if (isNF(o.name)) {
            problems.push({ rule: "duplicate_subject", message: `"${o.name}" is the fits-nothing answer, not a subject.` });
            return;
          }
          plantedByNorm.set(norm(o.name), o.name);
          subjects.push({ name: o.name, for: typeof o.for === "string" ? o.for : "", not_for: typeof o.not_for === "string" ? o.not_for : "" });
        });
      }
      const keySaves: Record<string, string> = {};
      if (!k.saves || typeof k.saves !== "object" || Array.isArray(k.saves)) {
        problems.push({ rule: "bad_shape", message: "The answer key's saves must be an object mapping each save id to a subject name or FITS NOTHING." });
      } else {
        for (const [id, v] of Object.entries(k.saves as Record<string, unknown>)) {
          if (typeof v !== "string") {
            problems.push({ rule: "bad_shape", message: `Answer key save ${id}: the value must be a subject name or FITS NOTHING.` });
            continue;
          }
          if (!isNF(v) && !plantedByNorm.has(norm(v))) {
            problems.push({ rule: "unknown_planted_subject", message: `Answer key save ${id}: "${v}" is not one of the key's subjects.` });
            continue;
          }
          keySaves[id] = v;
        }
      }
      key = {
        writer_model: typeof k.writer_model === "string" ? k.writer_model : "", subjects, saves: keySaves, notes: k.notes,
        granularity: readGranularity(k.granularity, plantedByNorm, problems),
        acceptable_extra_groups: readExtraGroups(k.acceptable_extra_groups, keySaves, problems),
      };
    }
  }

  if (rawCatalog !== undefined) {
    if (!Array.isArray(rawCatalog)) {
      problems.push({ rule: "bad_shape", message: "The catalog must be an array of saves." });
    } else {
      const ids = new Set<string>();
      const byNative = new Map<string, string>();
      const byInstance = new Map<string, string>();
      rawCatalog.forEach((raw: unknown, i: number) => {
        const o = raw as Record<string, unknown>;
        if (!o || typeof o !== "object" || Array.isArray(o)) {
          problems.push({ rule: "bad_shape", message: `Catalog entry ${i + 1} is not an object.` });
          return;
        }
        if (typeof o.id !== "string" || o.id.trim() === "") {
          problems.push({ rule: "bad_shape", message: `Catalog entry ${i + 1} has no id.` });
          return;
        }
        const id = o.id;
        let ok = true;
        for (const f of SAVE_STRING_FIELDS) {
          if (typeof o[f] !== "string") {
            problems.push({ rule: "bad_shape", message: `Save ${id}: "${f}" must be a string ("" for none).` });
            ok = false;
          }
        }
        if (!Array.isArray(o.video_tags) || o.video_tags.some((t) => typeof t !== "string")) {
          problems.push({ rule: "bad_shape", message: `Save ${id}: "video_tags" must be an array of strings.` });
          ok = false;
        }
        if (ids.has(id)) {
          problems.push({ rule: "duplicate_id", message: `The catalog has more than one save with id ${id}.` });
          return;
        }
        ids.add(id);
        if (typeof o.link_state !== "string" || !(o.link_state in LINK_STATES)) {
          problems.push({ rule: "bad_link_state", message: `Save ${id}: link_state "${String(o.link_state)}" is not one of ${Object.keys(LINK_STATES).join(", ")}.` });
          ok = false;
        }
        if (!ok) return;
        const save = o as unknown as TestSave;
        const addr = resolveAddress(save.url);
        if ("reason" in addr) {
          problems.push({ rule: "unsupported_address", message: `Save ${id}: "${save.url}" can't be loaded (${addr.reason}).` });
          return;
        }
        // Two saves on one row would merge, and one of them would vanish from the score.
        const nativeKey = `${addr.source}\u0000${addr.native_id}`;
        const clash = byNative.get(nativeKey) ?? byInstance.get(addr.instance_id);
        if (clash !== undefined) {
          problems.push({ rule: "duplicate_address", message: `Saves ${clash} and ${id} reach the same catalog row (${addr.canonical}); they would merge into one.` });
          return;
        }
        byNative.set(nativeKey, id);
        byInstance.set(addr.instance_id, id);
        // Tags on any other source would be stored where no check reads them.
        if (save.video_tags.length > 0 && addr.source !== "youtube") {
          problems.push({ rule: "video_tags_not_youtube", message: `Save ${id}: video_tags are given, but "${save.url}" is a ${addr.source} address, not a YouTube one.` });
          return;
        }
        const v = key?.saves[id];
        const truth = v === undefined ? "" : isNF(v) ? FITS_NOTHING : plantedByNorm.get(norm(v))!;
        saves.push({
          id, url: save.url, title: save.title, description: save.description, folder: save.folder,
          video_tags: [...save.video_tags], link_state: save.link_state, ...addr, truth,
        });
      });
      if (key) {
        for (const id of ids) if (!(id in key.saves) && !keyedWithProblem(rawKey, id)) {
          problems.push({ rule: "unkeyed_save", message: `Save ${id} has no answer in the key.` });
        }
        for (const id of Object.keys(key.saves)) if (!ids.has(id)) {
          problems.push({ rule: "key_for_unknown_save", message: `The key answers ${id}, which is not in the catalog.` });
        }
      }
    }
  }
  return { saves, key, problems };
}

// A key without granularity tolerates nothing, so its fair score is its strict score.
function readGranularity(raw: unknown, plantedByNorm: Map<string, string>, problems: Problem[]): Granularity | null {
  if (raw === undefined || raw === null) return null;
  const bad = (m: string) => problems.push({ rule: "bad_shape", message: `The answer key's granularity ${m}` });
  if (typeof raw !== "object" || Array.isArray(raw)) return bad("must be an object."), null;
  const g = raw as Record<string, unknown>;
  if (!Number.isSafeInteger(g.min_subject_saves) || (g.min_subject_saves as number) < 1) bad("min_subject_saves must be a whole number of at least 1.");
  if (g.tolerate_clean_splits !== undefined && typeof g.tolerate_clean_splits !== "boolean") bad("tolerate_clean_splits must be true or false.");
  if (g.rule !== undefined && typeof g.rule !== "string") bad("rule must be a string.");
  const pairs: Array<[string, string]> = [];
  if (g.declared_merges !== undefined && !Array.isArray(g.declared_merges)) bad("declared_merges must be an array of two-name arrays.");
  for (const p of Array.isArray(g.declared_merges) ? g.declared_merges : []) {
    if (!Array.isArray(p) || p.length !== 2 || p.some((n) => typeof n !== "string")) {
      bad(`declared_merges entry ${JSON.stringify(p)} must be two subject names.`);
      continue;
    }
    const known = (p as string[]).map((n) => plantedByNorm.get(norm(n)));
    (p as string[]).forEach((n, i) => {
      if (!known[i]) problems.push({ rule: "unknown_planted_subject", message: `The answer key's declared merge names "${n}", which is not one of the key's subjects.` });
    });
    if (known[0] && known[1]) pairs.push([known[0], known[1]]);
  }
  return {
    rule: typeof g.rule === "string" ? g.rule : "",
    min_subject_saves: Number.isSafeInteger(g.min_subject_saves) ? (g.min_subject_saves as number) : 1,
    tolerate_clean_splits: g.tolerate_clean_splits === true,
    declared_merges: pairs,
  };
}

// An extra group names fits-nothing saves a run may fairly group under a subject of its
// own; a planted save in one would let a run's mistake count as right.
function readExtraGroups(raw: unknown, keySaves: Record<string, string>, problems: Problem[]): ExtraGroup[] {
  if (raw === undefined || raw === null) return [];
  const bad = (m: string) => problems.push({ rule: "bad_shape", message: `The answer key's acceptable_extra_groups ${m}` });
  if (!Array.isArray(raw)) return bad("must be an array of { name, saves }."), [];
  const groups: ExtraGroup[] = [];
  raw.forEach((x: unknown, i: number) => {
    const o = x as Record<string, unknown>;
    if (!o || typeof o !== "object" || typeof o.name !== "string" || o.name.trim() === "") return bad(`entry ${i + 1} has no name.`);
    if (!Array.isArray(o.saves) || o.saves.length === 0 || o.saves.some((s) => typeof s !== "string")) return bad(`group "${o.name}" needs a non-empty saves array of save ids.`);
    for (const s of o.saves as string[]) {
      if (!(s in keySaves)) bad(`group "${o.name}" names ${s}, which the key does not answer.`);
      else if (!isNF(keySaves[s])) problems.push({ rule: "extra_save_not_fits_nothing", message: `Group "${o.name}" names ${s}, but the key answers it "${keySaves[s]}", not FITS NOTHING.` });
    }
    groups.push({ name: o.name, saves: [...(o.saves as string[])] });
  });
  return groups;
}

// A save whose key line was already refused (wrong type, unknown subject) has one
// message, not a second "unkeyed" one.
function keyedWithProblem(rawKey: unknown, id: string): boolean {
  const s = (rawKey as { saves?: unknown } | undefined)?.saves;
  return !!s && typeof s === "object" && Object.prototype.hasOwnProperty.call(s, id);
}

// ---- `load` --------------------------------------------------------------------------

export interface LoadSummary {
  loaded: true;
  path: string;
  saves: number;
  by_source: Record<string, number>;
  by_link_state: Record<string, number>;
  fts_rows: number;
}

export function loadTestCatalog(catalogPath: string, keyPath: string, dbPath: string): LoadSummary | { loaded: false; problems: Problem[] } {
  const target = resolve(dbPath);
  if (!insideTestFolder(target)) return { loaded: false, problems: [outside("--db", dbPath)] };
  // A leftover -wal on its own would be replayed into the new file, so it counts too.
  if ([target, `${target}-wal`, `${target}-shm`].some((f) => existsSync(f))) {
    return {
      loaded: false,
      problems: [{ rule: "catalog_exists", message: `${target} already exists; the loader only creates a new scratch catalog and never writes into an existing one.` }],
    };
  }
  const read = readTestCatalog(catalogPath, keyPath);
  if (read.problems.length) return { loaded: false, problems: read.problems };

  mkdirSync(dirname(target), { recursive: true });
  // The product reaches the network only through fetch, so with this in place a load
  // that finishes proves it made no network call.
  const realFetch = globalThis.fetch;
  globalThis.fetch = (() => {
    throw new Error("the harness loader makes no network call");
  }) as typeof fetch;
  let db: DB | null = null;
  try {
    db = openDb(target);
    const summary = writeSaves(db, read.saves, basename(catalogPath));
    db.close();
    db = null;
    return { loaded: true, path: target, ...summary };
  } catch (e) {
    // Never leave an empty or half catalog for an agent run, and never block a retry
    // with `catalog_exists`.
    try {
      db?.close();
    } catch {
      // Already closed or never opened.
    }
    for (const f of [target, `${target}-wal`, `${target}-shm`]) rmSync(f, { force: true });
    return {
      loaded: false,
      problems: [{ rule: "load_failed", message: `The load failed and was rolled back; the new catalog files were deleted. ${(e as Error).stack ?? String(e)}` }],
    };
  } finally {
    globalThis.fetch = realFetch;
  }
}

function writeSaves(db: DB, saves: ResolvedSave[], exportFile: string): Omit<LoadSummary, "loaded" | "path"> {
  // No keys, no Firecrawl, and loadConfig() is never called, so nothing reads or
  // creates the user's ~/.pre-kompl.
  const config: Config = {
    dbPath: db.name, logsDir: "", youtubeApiKey: null, githubToken: null,
    firecrawlApiKey: null, firecrawlEnabled: false, firecrawlBudget: 0,
  };
  const ctx = new IngestContext(db, config, new Set());
  const now = Date.now();
  const insert = db.prepare(`
    INSERT INTO instances (
      id, source, kind, native_id, url_canonical,
      title, description, source_payload_json,
      creator_authority_id, subject_authority_ids_json,
      work_id, access_status, is_archived_url,
      ingest_status, partial_reason, fetched_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, '[]', ?, ?, 0, ?, ?, ?)
  `);
  const by_source: Record<string, number> = {};
  const by_link_state: Record<string, number> = {};
  let fts_rows = 0;
  db.transaction(() => {
    for (const s of saves) {
      const st = LINK_STATES[s.link_state];
      const title = s.title === "" ? null : s.title;
      const description = s.description === "" ? null : s.description;
      // Video tags go where loadSaveEvidence reads them. No `topics` key is ever
      // written, so a GitHub save's topics stay hidden by construction.
      const payload: Record<string, unknown> = { loaded_by: "known-answer harness" };
      if (s.source === "youtube") payload.tags = s.video_tags;
      if (s.source === "web") payload.page_labels = { og_type: null, json_ld_types: [] };
      const workId = createWorkForInstance(db, title, description);
      insert.run(
        s.instance_id, s.source, s.kind, s.native_id, s.canonical,
        title, description, JSON.stringify(payload),
        workId, st.access_status, st.ingest_status, st.partial_reason, now
      );
      ctx.markInstanceSeen(s.source, s.native_id);
      upsertItem(ctx, s.source, s.instance_id, {
        url: s.url, title, save_date: now, save_date_is_inferred: true,
        bookmark_folder_path: s.folder, user_notes: null, source_export_file: exportFile,
      }, s.canonical);
      by_source[s.source] = (by_source[s.source] ?? 0) + 1;
      by_link_state[s.link_state] = (by_link_state[s.link_state] ?? 0) + 1;
    }
    // Never-drop: every save is one instance, one item and one search row, or nothing
    // is kept (the throw rolls the transaction back).
    const count = (table: string) => (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
    fts_rows = count("instances_fts");
    const instances = count("instances");
    const items = count("items");
    if (instances !== saves.length || items !== saves.length || fts_rows !== saves.length) {
      throw new Error(`expected ${saves.length} saves, got ${instances} instances, ${items} items and ${fts_rows} search rows`);
    }
  })();
  return { saves: saves.length, by_source, by_link_state, fts_rows };
}

// ---- `silver` ------------------------------------------------------------------------

export interface SilverSummary {
  built: true;
  out: string;
  topic_saves: number;
  mapped: number;
  fits_nothing: number;
  ties: string[];
  subjects: string[];
}

interface MappedSubject { id: string; name: string; for: string; not_for: string }

// The silver check (PRD Amendment 2 Change 2 item 3): a catalog copy's GitHub saves
// with topics become a test catalog whose key comes from the copy's own topic-to-subject
// mapping, and the topics themselves are left out, so the agent has to judge them from
// their text. The mark is reported, never a pass rule.
export function buildSilver(fromPath: string, outDir: string): SilverSummary | { built: false; problems: Problem[] } {
  const guard: Problem[] = [];
  if (!insideTestFolder(fromPath)) guard.push(outside("--from", fromPath));
  if (!insideTestFolder(outDir)) guard.push(outside("--out", outDir));
  if (guard.length) return { built: false, problems: guard };
  const from = resolve(fromPath);
  const out = resolve(outDir);
  const catalogOut = join(out, "catalog.json");
  const keyOut = join(out, "answer-key.json");
  if (existsSync(catalogOut) || existsSync(keyOut)) {
    return { built: false, problems: [{ rule: "out_exists", message: `${out} already holds a catalog.json or answer-key.json; the builder never overwrites one.` }] };
  }
  if (!existsSync(from)) return { built: false, problems: [{ rule: "no_catalog", message: `There is no catalog at ${from}.` }] };

  const db = openDb(from, { readonly: true });
  let rows: Array<{ id: string; title: string | null; description: string | null; url_canonical: string; topics: string[]; ingest_status: string; partial_reason: string | null }>;
  let held: Array<{ variant: string } & MappedSubject>;
  let paths: Map<string, string[]>;
  try {
    rows = (db
      .prepare(
        `SELECT id, title, description, url_canonical, source_payload_json, ingest_status, partial_reason
         FROM instances WHERE source = 'github' ORDER BY id`
      )
      .all() as Array<{ id: string; title: string | null; description: string | null; url_canonical: string; source_payload_json: string | null; ingest_status: string; partial_reason: string | null }>)
      .map(({ source_payload_json, ...r }) => ({ ...r, topics: strings(payloadOf(source_payload_json).topics) }))
      .filter((r) => r.topics.length > 0);
    try {
      // The same join as coveredByTopicMapping: exact stored words of the groups held
      // by proposed or set subjects.
      held = db
        .prepare(
          `SELECT v.variant AS variant, s.id AS id, s.name AS name,
                  COALESCE(s.for_note, '') AS "for", COALESCE(s.not_for_note, '') AS not_for
           FROM topic_group_variants v
           JOIN topic_groups g ON g.id = v.group_id
           JOIN subjects s ON s.id = g.subject_id AND s.state IN ('proposed', 'set')`
        )
        .all() as Array<{ variant: string } & MappedSubject>;
    } catch {
      // A copy that never ran a subject command has no subject tables yet.
      held = [];
    }
    paths = folderPaths(db);
  } finally {
    db.close();
  }
  if (rows.length === 0) return { built: false, problems: [{ rule: "no_topic_saves", message: "The copy has no GitHub save with topics." }] };
  if (held.length === 0) {
    return { built: false, problems: [{ rule: "no_topic_mapping", message: "No proposed or set subject on the copy holds a topic group, so the topics map to nothing." }] };
  }

  const subjects = new Map<string, MappedSubject>();
  const byWord = new Map<string, string>();
  for (const h of held) {
    subjects.set(h.id, { id: h.id, name: h.name, for: h.for, not_for: h.not_for });
    byWord.set(h.variant, h.id);
  }
  const wordsHeld = rows.map((r) => {
    const m = new Map<string, number>();
    for (const t of new Set(r.topics)) {
      const sid = byWord.get(t);
      if (sid) m.set(sid, (m.get(sid) ?? 0) + 1);
    }
    return m;
  });
  const savesHeld = new Map<string, number>();
  for (const m of wordsHeld) for (const sid of m.keys()) savesHeld.set(sid, (savesHeld.get(sid) ?? 0) + 1);

  const width = Math.max(2, String(rows.length).length);
  const catalog: TestSave[] = [];
  const keySaves: Record<string, string> = {};
  const ties: string[] = [];
  let mapped = 0;
  rows.forEach((r, i) => {
    const id = `g${String(i + 1).padStart(width, "0")}`;
    // The reasons the product writes for a gone page; anything else is a live page.
    const reason = r.ingest_status === "partial" ? r.partial_reason : null;
    const link_state: LinkState = reason === "dead_link" ? "dead" : reason === "parked" || reason === "taken_over" ? reason : "ok";
    catalog.push({
      id, url: r.url_canonical, title: r.title ?? "", description: r.description ?? "",
      folder: mainFolder(paths.get(r.id)), video_tags: [], link_state,
    });
    const counts = wordsHeld[i];
    if (counts.size === 0) {
      keySaves[id] = FITS_NOTHING;
      return;
    }
    const top = Math.max(...counts.values());
    // Most topic words first; a tie goes to the subject holding more silver saves,
    // then to the first by name.
    const best = [...counts.entries()]
      .filter(([, n]) => n === top)
      .map(([sid]) => subjects.get(sid)!)
      .sort((a, b) => (savesHeld.get(b.id)! - savesHeld.get(a.id)!) || cmp(norm(a.name), norm(b.name)) || cmp(a.id, b.id));
    if (best.length > 1) ties.push(id);
    keySaves[id] = best[0].name;
    mapped++;
  });

  const keySubjects = [...subjects.values()]
    .sort((a, b) => cmp(norm(a.name), norm(b.name)) || cmp(a.id, b.id))
    .map((s) => ({ name: s.name, for: s.for, not_for: s.not_for }));
  const key: AnswerKey = {
    writer_model: "silver: topic-to-subject mapping",
    subjects: keySubjects,
    saves: keySaves,
    notes: { topic_saves: rows.length, mapped, fits_nothing: rows.length - mapped, ties },
  };
  mkdirSync(out, { recursive: true });
  writeFileSync(catalogOut, JSON.stringify(catalog, null, 2) + "\n");
  writeFileSync(keyOut, JSON.stringify(key, null, 2) + "\n");
  return { built: true, out, topic_saves: rows.length, mapped, fits_nothing: rows.length - mapped, ties, subjects: keySubjects.map((s) => s.name) };
}

export function cmp(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
