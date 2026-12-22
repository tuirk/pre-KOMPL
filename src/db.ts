// SQLite layer using better-sqlite3 (matches Kompl's architecture).
// Single-writer single-process. Native build ships SQLite with FTS5 enabled.
// Schema is created idempotently on every open via CREATE TABLE IF NOT EXISTS.
import Database from "better-sqlite3";
import { copyFileSync, constants as fsConstants } from "node:fs";
import { CANONICALIZATION_RULES_VERSION } from "./config.js";
import { stripBrowserRootFolder } from "./parsers/browser-bookmarks.js";

export type DB = Database.Database;

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS works (
  id TEXT PRIMARY KEY,
  title TEXT,
  description TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS instances (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  kind TEXT NOT NULL,
  native_id TEXT NOT NULL,
  url_canonical TEXT NOT NULL,
  title TEXT,
  description TEXT,
  source_payload_json TEXT,
  creator_authority_id TEXT,
  subject_authority_ids_json TEXT NOT NULL DEFAULT '[]',
  work_id TEXT NOT NULL,
  access_status TEXT NOT NULL DEFAULT 'unknown',
  is_archived_url INTEGER NOT NULL DEFAULT 0,
  ingest_status TEXT NOT NULL,
  partial_reason TEXT,
  fetched_at INTEGER NOT NULL,
  UNIQUE(source, native_id)
);

CREATE INDEX IF NOT EXISTS idx_instances_kind ON instances(kind);
CREATE INDEX IF NOT EXISTS idx_instances_creator ON instances(creator_authority_id);
CREATE INDEX IF NOT EXISTS idx_instances_work ON instances(work_id);

CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY,
  instance_id TEXT,
  url_as_saved TEXT NOT NULL,
  url_canonical TEXT NOT NULL,
  save_date INTEGER NOT NULL,
  save_date_is_inferred INTEGER NOT NULL DEFAULT 0,
  bookmark_folder_path TEXT NOT NULL DEFAULT '',
  user_notes TEXT,
  source_export_file TEXT NOT NULL,
  ingested_at INTEGER NOT NULL,
  ingest_status TEXT NOT NULL,
  ingest_error_id TEXT
);

-- Item composite uniqueness varies per source.
-- We don't enforce via DB UNIQUE (would need per-source partial indexes).
-- The seen-set + checkItemComposite() in sources/web.ts handle dedup at app layer.
CREATE INDEX IF NOT EXISTS idx_items_instance ON items(instance_id);
CREATE INDEX IF NOT EXISTS idx_items_save_date ON items(save_date);
CREATE INDEX IF NOT EXISTS idx_items_folder ON items(bookmark_folder_path);
CREATE INDEX IF NOT EXISTS idx_items_status ON items(ingest_status);

CREATE TABLE IF NOT EXISTS authorities (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  source TEXT,
  preferred TEXT NOT NULL,
  variants_json TEXT NOT NULL DEFAULT '[]',
  broader_ids_json TEXT NOT NULL DEFAULT '[]',
  narrower_ids_json TEXT NOT NULL DEFAULT '[]',
  scope_note TEXT,
  external_ids_json TEXT,
  baseline_subjects_json TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_authorities_type ON authorities(type);
CREATE INDEX IF NOT EXISTS idx_authorities_preferred ON authorities(preferred);

-- Alias table for manual merges (the user merges duplicates via UI in a later version; unused today).
CREATE TABLE IF NOT EXISTS aliases (
  alias_text TEXT NOT NULL,
  authority_id TEXT NOT NULL,
  PRIMARY KEY (alias_text, authority_id)
);

CREATE TABLE IF NOT EXISTS ingestion_errors (
  id TEXT PRIMARY KEY,
  occurred_at INTEGER NOT NULL,
  source TEXT NOT NULL,
  raw_input TEXT NOT NULL,
  source_export_file TEXT NOT NULL,
  classification_attempt TEXT,
  error_type TEXT NOT NULL,
  error_message TEXT NOT NULL,
  exception_traceback TEXT,
  item_id TEXT,
  resolved INTEGER NOT NULL DEFAULT 0,
  resolution_action TEXT,
  resolved_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_errors_resolved ON ingestion_errors(resolved);
CREATE INDEX IF NOT EXISTS idx_errors_type ON ingestion_errors(error_type);

-- ── Full-text search index over Instances ────────────────────────────────
-- Mirror of the searchable Instance content + linked authority + folder paths.
-- Maintained manually (DELETE+INSERT on every write site that touches an Instance
-- and on every Item write whose bookmark_folder_path contributes to an existing
-- Instance's row). Discovery-layer pattern: one BM25-ranked search across all
-- access points, with facet filtering applied in the outer query so BM25 order
-- is preserved.
--
-- Tokenizer: porter for stemming (memory/memories collapse), unicode61 for
-- non-ASCII titles (Norwegian, German, ...).
-- Status/source columns are UNINDEXED — stored for filtering but excluded
-- from the inverted index to keep it lean.
CREATE VIRTUAL TABLE IF NOT EXISTS instances_fts USING fts5(
  instance_id UNINDEXED,
  title,
  description,
  folder_paths,
  creator_name,
  url_canonical,
  topics,
  subject_names,
  source UNINDEXED,
  kind UNINDEXED,
  ingest_status UNINDEXED,
  partial_reason UNINDEXED,
  tokenize = 'porter unicode61'
);
`;

// Bump when instances_fts column set changes. openDb() drops/recreates + rebuilds on
// mismatch, on read-write opens only. v3 added subject_names (FEATURE-009).
export const FTS_SCHEMA_VERSION = 3;

const INSTANCES_FTS_CREATE_SQL = `
CREATE VIRTUAL TABLE instances_fts USING fts5(
  instance_id UNINDEXED,
  title,
  description,
  folder_paths,
  creator_name,
  url_canonical,
  topics,
  subject_names,
  source UNINDEXED,
  kind UNINDEXED,
  ingest_status UNINDEXED,
  partial_reason UNINDEXED,
  tokenize = 'porter unicode61'
);
`;

export function openDb(path: string, opts?: { readonly?: boolean }): DB {
  const db = new Database(path, opts?.readonly ? { readonly: true } : undefined);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA_SQL);

  // Record canonicalization rules version (one-time).
  const existing = db
    .prepare("SELECT value FROM meta WHERE key = 'canonicalization_rules_version'")
    .get() as { value: string } | undefined;
  if (!existing) {
    db.prepare(
      "INSERT INTO meta (key, value) VALUES ('canonicalization_rules_version', ?)"
    ).run(String(CANONICALIZATION_RULES_VERSION));
  } else if (Number(existing.value) !== CANONICALIZATION_RULES_VERSION) {
    throw new Error(
      `Canonicalization rules version mismatch: DB has v${existing.value}, code is v${CANONICALIZATION_RULES_VERSION}. ` +
        `Web Instance native_ids are canonical URLs, so they need recomputing: delete the catalog DB and re-run ingest.`
    );
  }

  // Structure steps go first on the read-write path: their backup must capture the
  // catalog before the FTS and folder-root migrations below write to it.
  if (!opts?.readonly) upgradeSchemaIfNeeded(db, path);
  // A read-only open can't drop and rebuild the index (it would throw), and its
  // users (`sql`, the harness) read the tables, not the index. The next read-write
  // open rebuilds it.
  if (!opts?.readonly) migrateInstancesFtsIfNeeded(db);
  if (!opts?.readonly) migrateFolderRootsIfNeeded(db);
  return db;
}

// ── Numbered structure upgrade steps ───────────────────────────────────────
// Structure changes for catalogs that already exist. The version on disk is
// meta.schema_version (missing = 0); each step above it runs once, in order.
//
// A step that has shipped is never edited: catalogs out there already ran it, so
// a later change is a new step. Lanes built in parallel renumber their steps when
// they merge (D-011). These steps don't bump CANONICALIZATION_RULES_VERSION; they
// change no URL.
//
// The new tables stay out of SCHEMA_SQL on purpose: SCHEMA_SQL runs on read-only
// opens too, and a CREATE TABLE there would try to write to a read-only catalog
// that hasn't been upgraded yet.
export const SCHEMA_STEPS: ReadonlyArray<{ version: number; name: string; sql: string }> = [
  {
    version: 1,
    name: "subject structure",
    // Only the columns later Features' acceptance criteria name; they add more
    // through step 2 and up. Subjects get their own tables rather than rows in
    // `authorities`: they need two notes, a state, an origin and topic groups
    // (docs/decisions/subject-design.md). Tags stay apart from topic mappings.
    sql: `
CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  for_note TEXT,
  not_for_note TEXT,
  state TEXT NOT NULL DEFAULT 'proposed',
  origin TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_subjects_state ON subjects(state);

CREATE TABLE IF NOT EXISTS topic_groups (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  subject_id TEXT REFERENCES subjects(id),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS topic_group_variants (
  variant TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES topic_groups(id)
);
CREATE INDEX IF NOT EXISTS idx_topic_group_variants_group ON topic_group_variants(group_id);

CREATE TABLE IF NOT EXISTS samples (
  id TEXT PRIMARY KEY,
  purpose TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sample_saves (
  sample_id TEXT NOT NULL REFERENCES samples(id),
  instance_id TEXT NOT NULL REFERENCES instances(id),
  position INTEGER NOT NULL,
  summary TEXT,
  PRIMARY KEY (sample_id, instance_id)
);

CREATE TABLE IF NOT EXISTS trial_runs (
  id TEXT PRIMARY KEY,
  sample_id TEXT NOT NULL REFERENCES samples(id),
  run_number INTEGER NOT NULL,
  list_order_json TEXT NOT NULL,
  fresh_context INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS subject_tags (
  id TEXT PRIMARY KEY,
  instance_id TEXT NOT NULL REFERENCES instances(id),
  subject_id TEXT REFERENCES subjects(id),
  outcome TEXT NOT NULL,
  quote TEXT,
  wish TEXT,
  made_by TEXT NOT NULL DEFAULT 'agent',
  trial_run_id TEXT REFERENCES trial_runs(id),
  batch_id TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_subject_tags_instance ON subject_tags(instance_id);
CREATE INDEX IF NOT EXISTS idx_subject_tags_subject ON subject_tags(subject_id);
CREATE INDEX IF NOT EXISTS idx_subject_tags_batch ON subject_tags(batch_id);

CREATE TABLE IF NOT EXISTS subject_changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  changed_at INTEGER NOT NULL,
  action TEXT NOT NULL,
  subject_id TEXT,
  old_json TEXT,
  new_json TEXT,
  asked_by TEXT NOT NULL,
  batch_id TEXT,
  undone_at INTEGER
);
`,
  },
];

function upgradeSchemaIfNeeded(db: DB, path: string): void {
  const row = db
    .prepare("SELECT value FROM meta WHERE key = 'schema_version'")
    .get() as { value: string } | undefined;
  let current = row ? Number(row.value) : 0;
  const pending = SCHEMA_STEPS.filter((s) => s.version > current);
  if (pending.length === 0) return;
  const target = pending[pending.length - 1].version;

  // Backup first: the catalog may be the user's only copy, and a structure change
  // must never run without one (PRD NFR-2). A brand-new catalog has nothing to lose.
  const { has_data } = db
    .prepare("SELECT EXISTS(SELECT 1 FROM items) OR EXISTS(SELECT 1 FROM instances) AS has_data")
    .get() as { has_data: number };
  let backupPath: string | null = null;
  if (has_data) {
    backupPath = `${path}.bak-before-upgrade-v${target}-${backupStamp(new Date())}`;
    try {
      // Recent rows can live only in the WAL file. TRUNCATE folds them into the main
      // file, so copying that one file captures the whole catalog. busy != 0 means
      // another connection kept part of the WAL back, and the copy would be stale.
      const [ck] = db.pragma("wal_checkpoint(TRUNCATE)") as Array<{ busy: number }>;
      if (!ck || ck.busy !== 0) throw new Error("the catalog is busy (WAL checkpoint incomplete)");
      // COPYFILE_EXCL: never overwrite an older backup.
      copyFileSync(path, backupPath, fsConstants.COPYFILE_EXCL);
    } catch (e) {
      // No backup, no structure change. Every other command keeps working on the
      // catalog as it is, and the next read-write open tries again.
      console.error(
        `Warning: could not back up the catalog before upgrading its structure to v${target}: ` +
          `${(e as Error).message}. The catalog was not changed (still v${current}).`
      );
      return;
    }
  }

  for (const step of pending) {
    try {
      // The meta write sits inside the step's transaction, so a failed step leaves
      // neither its tables nor a version number behind.
      db.transaction(() => {
        db.exec(step.sql);
        db.prepare(
          "INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', ?)"
        ).run(String(step.version));
      })();
    } catch (e) {
      // Don't throw: a failed upgrade must leave the catalog usable (NFR-2), and the
      // next open retries from the version that did land.
      const backupNote = backupPath ? ` Backup of the previous file: ${backupPath}` : "";
      console.error(
        `Warning: upgrading the catalog structure to v${step.version} (${step.name}) failed: ` +
          `${(e as Error).message}. The catalog is unchanged at v${current} and still works.${backupNote}`
      );
      return;
    }
    current = step.version;
  }

  // stderr, never stdout: `--json` output must stay parseable.
  const names = pending.map((s) => s.name).join(", ");
  console.error(
    `Upgraded the catalog structure to v${target} (${names}).` +
      (backupPath ? ` Backup of the previous file: ${backupPath}` : "")
  );
}

// Local time, YYYYMMDD-HHMMSS, matching the catalog.db.bak-before-<what>-<date> habit.
function backupStamp(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-` +
    `${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
  );
}

// One-time data migration: catalogs ingested before browser root containers
// ("Bookmarks bar", "Other bookmarks", ...) were stripped at parse time still
// carry them as the first folder segment. Strip in place, then rebuild FTS so
// folder_paths stops matching "bar"/"menu".
const FOLDER_ROOTS_MIGRATION_VERSION = 1;

function migrateFolderRootsIfNeeded(db: DB): void {
  const row = db
    .prepare("SELECT value FROM meta WHERE key = 'folder_roots_version'")
    .get() as { value: string } | undefined;
  if (row && Number(row.value) >= FOLDER_ROOTS_MIGRATION_VERSION) return;

  const rows = db
    .prepare("SELECT id, bookmark_folder_path FROM items WHERE bookmark_folder_path != ''")
    .all() as Array<{ id: string; bookmark_folder_path: string }>;
  const update = db.prepare("UPDATE items SET bookmark_folder_path = ? WHERE id = ?");
  let changed = 0;
  db.transaction(() => {
    for (const r of rows) {
      const stripped = stripBrowserRootFolder(r.bookmark_folder_path);
      if (stripped !== r.bookmark_folder_path) {
        update.run(stripped, r.id);
        changed++;
      }
    }
    db.prepare(
      "INSERT OR REPLACE INTO meta (key, value) VALUES ('folder_roots_version', ?)"
    ).run(String(FOLDER_ROOTS_MIGRATION_VERSION));
  })();
  if (changed > 0) rebuildInstancesFts(db);
}

// FTS5 virtual tables can't ALTER — drop/recreate when the indexed column set changes.
function migrateInstancesFtsIfNeeded(db: DB): void {
  const row = db
    .prepare("SELECT value FROM meta WHERE key = 'fts_schema_version'")
    .get() as { value: string } | undefined;
  if (row && Number(row.value) === FTS_SCHEMA_VERSION) return;

  db.exec("DROP TABLE IF EXISTS instances_fts");
  db.exec(INSTANCES_FTS_CREATE_SQL);
  db.prepare(
    "INSERT OR REPLACE INTO meta (key, value) VALUES ('fts_schema_version', ?)"
  ).run(String(FTS_SCHEMA_VERSION));

  const { c } = db.prepare("SELECT COUNT(*) AS c FROM instances").get() as { c: number };
  if (c > 0) rebuildInstancesFts(db);
}

// GitHub repo topics (and future source-specific tag arrays) flattened for FTS.
// Stored in source_payload_json at ingest; not copied to subject_authority_ids yet
// (see docs/decisions/subject-authorities-deferred.md).
function extractFtsTopics(source: string, sourcePayloadJson: string | null): string {
  if (!sourcePayloadJson) return "";
  try {
    const payload = JSON.parse(sourcePayloadJson) as { topics?: unknown };
    if (source !== "github" || !Array.isArray(payload.topics)) return "";
    return payload.topics
      .filter((t): t is string => typeof t === "string" && t.length > 0)
      .join(" ");
  } catch {
    return "";
  }
}

// ── Subject links (FEATURE-009) ───────────────────────────────────────────
// The one definition of "this save has this subject", shared by the index, the
// --subject filter, each hit's subject list and the subject facet.

// False until schema step 1 lands (its backup failed, or a read-only open of an
// older catalog); every subject read then returns nothing.
export function hasSubjectTables(db: DB): boolean {
  return db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'subject_tags'").get() !== undefined;
}

// Rows (instance_id, subject_id, origin 'topic'|'agent', unsure 0|1), for set
// subjects only. `scopeIds` > 0 adds `IN (?, ...)` to both halves, so the caller
// passes its ids twice and a one-save read parses only that save's payload.
//
// Agent half: live batch tags only; trial tags (batch_id NULL) are trial evidence
// and never count (FU-018). Topic half: the same exact word match as `topicSubjects`
// (subject-digest.ts) and `coveredByTopicMapping` (subject-trial.ts): a GitHub save's
// payload `topics` array, text elements only, compared as stored. Keep the three
// alike. The CASE guard keeps a malformed payload from throwing in json_each. UNION
// (not UNION ALL): two variants of one subject on one save give one row.
export function subjectLinksSql(scopeIds = 0): string {
  const scope = (col: string) =>
    scopeIds > 0 ? ` AND ${col} IN (${Array.from({ length: scopeIds }, () => "?").join(",")})` : "";
  return `
    SELECT st.instance_id AS instance_id, st.subject_id AS subject_id, 'agent' AS origin,
           CASE st.outcome WHEN 'unsure' THEN 1 ELSE 0 END AS unsure
    FROM subject_tags st
    JOIN subjects sst ON sst.id = st.subject_id AND sst.state = 'set'
    WHERE st.batch_id IS NOT NULL AND st.outcome IN ('subject', 'unsure')${scope("st.instance_id")}
    UNION
    SELECT si.id, sg.subject_id, 'topic', 0
    FROM instances si
    JOIN json_each(CASE WHEN json_valid(si.source_payload_json)
                         AND json_type(si.source_payload_json, '$.topics') = 'array'
                        THEN json_extract(si.source_payload_json, '$.topics') ELSE '[]' END) sj
    JOIN topic_group_variants sv ON sv.variant = sj.value
    JOIN topic_groups sg ON sg.id = sv.group_id
    JOIN subjects ssg ON ssg.id = sg.subject_id AND ssg.state = 'set'
    WHERE si.source = 'github' AND sj.type = 'text' AND sj.value != ''${scope("si.id")}`;
}

export interface SubjectLink { instance_id: string; subject_id: string; name: string; origin: "topic" | "agent"; unsure: boolean }

// Read live from the tables. No ids means the whole catalog.
export function subjectLinks(db: DB, instanceIds?: string[]): SubjectLink[] {
  if (!hasSubjectTables(db)) return [];
  if (instanceIds && instanceIds.length === 0) return [];
  const ids = instanceIds ?? [];
  const rows = db.prepare(
    `SELECT l.instance_id, l.subject_id, s.name, l.origin, l.unsure
     FROM (${subjectLinksSql(ids.length)}) l
     JOIN subjects s ON s.id = l.subject_id
     ORDER BY l.instance_id, l.subject_id, l.origin`
  ).all(...ids, ...ids) as Array<{ instance_id: string; subject_id: string; name: string; origin: "topic" | "agent"; unsure: number }>;
  return rows.map((r) => ({ ...r, unsure: r.unsure === 1 }));
}

// What subject_names holds per save: its sure set-subject names, distinct, in subject
// id order, joined with spaces. Unsure tags stay out, as they never count toward a
// subject in `catalogCounts`; --subject lists them apart. The one-save path
// (upsertInstanceFts) and the bulk path (syncSubjectFts) both build it here, so they
// write the same string.
function subjectNames(db: DB, instanceIds?: string[]): Map<string, string> {
  const per = new Map<string, Map<string, string>>();
  for (const l of subjectLinks(db, instanceIds)) {
    if (l.unsure) continue;
    const m = per.get(l.instance_id) ?? new Map<string, string>();
    m.set(l.subject_id, l.name);
    per.set(l.instance_id, m);
  }
  const out = new Map<string, string>();
  for (const [id, m] of per) out.set(id, [...m.keys()].sort().map((k) => m.get(k)!).join(" "));
  return out;
}

// Brings subject_names in line with the subject tables and returns how many rows it
// rewrote. Every writer of subjects, topic_groups, topic_group_variants or
// subject_tags calls it inside its transaction, so a rollback undoes the refresh too.
// It diffs wanted against stored rather than being told which saves changed: a merge,
// a retire or an undo touches saves no writer would want to work out.
export function syncSubjectFts(db: DB): number {
  const want = subjectNames(db);
  const have = new Map(
    (db.prepare("SELECT instance_id, subject_names FROM instances_fts").all() as Array<{ instance_id: string; subject_names: string | null }>)
      .map((r) => [r.instance_id, r.subject_names ?? ""])
  );
  let changed = 0;
  for (const [id, names] of have) {
    if ((want.get(id) ?? "") !== names) {
      upsertInstanceFts(db, id);
      changed++;
    }
  }
  // A save with subjects but no index row at all gets one too.
  for (const id of want.keys()) {
    if (!have.has(id)) {
      upsertInstanceFts(db, id);
      changed++;
    }
  }
  return changed;
}

// Load the seen set for Instance dedup. O(N) at start; O(1) per check after.
export function loadSeenInstances(db: DB): Set<string> {
  const rows = db
    .prepare("SELECT source, native_id FROM instances")
    .all() as Array<{ source: string; native_id: string }>;
  return new Set(rows.map((r) => `${r.source}\u0000${r.native_id}`));
}

export function instanceSeenKey(source: string, nativeId: string): string {
  return `${source}\u0000${nativeId}`;
}

// ── Full-text search index maintenance ─────────────────────────────────────
// Mirror an instance row into instances_fts. Idempotent (DELETE+INSERT).
// Reads live data from the instance row + linked items (for folder_paths)
// + linked creator authority (for creator_name including variants), so it
// stays in sync regardless of which fields the caller just changed.
//
// Every code path that INSERTs/UPDATEs an instance row must call this after
// the write. Same audit-trail safety net as Kompl's pages_fts maintenance.
export function upsertInstanceFts(db: DB, instanceId: string): void {
  const inst = db.prepare(
    `SELECT id, source, kind, url_canonical, title, description,
            source_payload_json, creator_authority_id, ingest_status, partial_reason
     FROM instances WHERE id = ?`
  ).get(instanceId) as
    | {
        id: string; source: string; kind: string; url_canonical: string;
        title: string | null; description: string | null;
        source_payload_json: string | null;
        creator_authority_id: string | null;
        ingest_status: string; partial_reason: string | null;
      }
    | undefined;
  if (!inst) {
    // Instance was deleted between caller's write and ours — defensive remove.
    removeInstanceFts(db, instanceId);
    return;
  }

  // Concatenate folder paths from every Item pointing at this Instance.
  // FTS rows are per-Instance, but folder context lives on Items (one Instance
  // can have multiple Items in different folders).
  const folderRows = db.prepare(
    `SELECT DISTINCT bookmark_folder_path FROM items
     WHERE instance_id = ? AND bookmark_folder_path != ''`
  ).all(instanceId) as Array<{ bookmark_folder_path: string }>;
  // Split pipe-separated folder paths into individual segments so FTS tokenizes
  // each segment ("Cyber DYOR|A.I.|Trading Agents" → "Cyber DYOR A.I. Trading Agents").
  const folder_paths = folderRows
    .map((r) => r.bookmark_folder_path.replace(/\|/g, " "))
    .join(" ");

  // Creator's preferred name + variants (authority cross-reference expansion at
  // index time, not query time — embedding the variants in the FTS row means
  // "ptl" matches Part Time Larry's content without runtime lookup).
  let creator_name = "";
  if (inst.creator_authority_id) {
    const auth = db.prepare(
      "SELECT preferred, variants_json FROM authorities WHERE id = ?"
    ).get(inst.creator_authority_id) as
      | { preferred: string; variants_json: string }
      | undefined;
    if (auth) {
      let variants: string[] = [];
      try { variants = JSON.parse(auth.variants_json); } catch { /* malformed JSON */ }
      creator_name = [auth.preferred, ...variants].filter(Boolean).join(" ");
    }
  }

  const topics = extractFtsTopics(inst.source, inst.source_payload_json);
  // Scoped to this one save, so every ingest and rebuild call stays cheap.
  const subject_names = subjectNames(db, [instanceId]).get(instanceId) ?? "";

  db.prepare("DELETE FROM instances_fts WHERE instance_id = ?").run(instanceId);
  db.prepare(
    `INSERT INTO instances_fts (
       instance_id, title, description, folder_paths, creator_name,
       url_canonical, topics, subject_names, source, kind, ingest_status, partial_reason
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    inst.id,
    inst.title ?? "",
    inst.description ?? "",
    folder_paths,
    creator_name,
    inst.url_canonical,
    topics,
    subject_names,
    inst.source,
    inst.kind,
    inst.ingest_status,
    inst.partial_reason ?? ""
  );
}

export function removeInstanceFts(db: DB, instanceId: string): void {
  db.prepare("DELETE FROM instances_fts WHERE instance_id = ?").run(instanceId);
}

// Backfill helper for upgrade path. Walks every instance and rebuilds its FTS row.
// Idempotent — safe to run repeatedly. Used by `pre-kompl rebuild-fts` and tests.
export function rebuildInstancesFts(db: DB): number {
  const ids = db.prepare("SELECT id FROM instances").all() as Array<{ id: string }>;
  db.exec("DELETE FROM instances_fts");
  for (const { id } of ids) upsertInstanceFts(db, id);
  return ids.length;
}
