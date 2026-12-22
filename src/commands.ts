// CLI command handlers.
import { basename } from "node:path";
import { ingestFolder } from "./orchestrator.js";
import { hasSubjectTables, openDb, rebuildInstancesFts, type DB } from "./db.js";
import { loadConfig } from "./config.js";
import { reclassifyAll } from "./reclassify.js";
import { searchCatalog, type SearchHit, type SearchResult, type SearchOptions } from "./search.js";
import type { ProgressEvent } from "./context.js";
import { subjectCounts } from "./subject-tagging.js";
import { norm } from "./subject-list.js";
import { reviewList } from "./subject-import.js";
import { DEFAULT_MIN_SAVES } from "./subject-gather.js";
import type { SubjectImportSummary } from "./types.js";

function fmtMs(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  const m = Math.floor(ms / 60_000);
  const s = ((ms % 60_000) / 1000).toFixed(0);
  return `${m}m ${s}s`;
}

function printProgress(e: ProgressEvent): void {
  switch (e.kind) {
    case "file_scan": {
      const mark = e.type === "binary" || e.type === "empty" || e.type === "unrecognized" ? "✗" : "✓";
      const detail = e.entries !== undefined && e.entries > 0
        ? `${e.type} (${e.entries} entries)`
        : `${e.type}${e.reason ? ` — ${e.reason}` : ""}`;
      console.log(`  ${mark} ${basename(e.path)} → ${detail}`);
      break;
    }
    case "pipeline_start":
      console.log(`\n[${e.source}] ${e.total} URLs...`);
      break;
    case "pipeline_progress":
      process.stdout.write(`\r  ${e.done}/${e.total}`);
      break;
    case "pipeline_done":
      process.stdout.write(`\r`);
      console.log(`  → ${e.created} new, ${e.deduped} dedup hits`);
      break;
    case "ingest_done": {
      const s = e.summary;
      console.log(`\nDone in ${fmtMs(s.elapsed_ms)}.\n`);
      console.log(`Summary`);
      console.log(`─────────────────────────────────────────────`);
      console.log(`  Items created:    ${s.items_created}`);
      console.log(`  Instances:        ${s.instances_created}`);
      console.log(`  Authorities:      ${s.authorities_created_or_referenced}`);
      console.log(``);
      console.log(`  Status:`);
      console.log(`    ok:             ${s.by_status.ok}`);
      console.log(`    partial:        ${s.by_status.partial}`);
      console.log(`    error:          ${s.by_status.error}`);
      console.log(``);
      console.log(`  Files: ${s.files_processed} processed, ${s.files_skipped} skipped`);
      if (Object.keys(s.quota).length > 0) {
        console.log(``);
        console.log(`  Quota used:`);
        if (s.quota.youtube_units) console.log(`    YouTube units:    ${s.quota.youtube_units}/10000 daily`);
        if (s.quota.github_requests) console.log(`    GitHub requests:  ${s.quota.github_requests}/5000 hourly`);
        if (s.quota.firecrawl_credits) {
          const used = s.quota.firecrawl_credits;
          console.log(`    Firecrawl credits: ${used} this run`);
        }
      }
      if (s.by_status.error > 0) {
        console.log(`\n  → Run \`pre-kompl errors\` to see what failed.`);
      }
      if (s.by_status.partial > 0) {
        console.log(`  → Run \`pre-kompl partials\` to see what ingested but is incomplete.`);
      }
      if (s.subjects) printImportSubjects(s.subjects);
      break;
    }
  }
}

// FEATURE-010: what the import did to the set list, printed only when a list is set.
function printImportSubjects(j: SubjectImportSummary): void {
  const words = (n: number) => `${n} word${n === 1 ? "" : "s"}`;
  console.log(``);
  console.log(`  Subjects (list set):`);
  const joined = j.joined.reduce((n, x) => n + x.words.length, 0);
  console.log(`    Joined by spelling:   ${words(joined)}${joined ? ` (${j.joined.map((x) => `${x.words.join(", ")} -> "${x.subject_name}"`).join("; ")})` : ""}`);
  if (j.not_joined.length) {
    console.log(`    Not joined:           ${j.not_joined.join(", ")} (spelled like another subject's name or word)`);
  }
  console.log(`    Waiting for review:   ${words(j.review.words)} in ${j.review.groups} group${j.review.groups === 1 ? "" : "s"} → \`pre-kompl subjects new-words\``);
  console.log(`    Waiting to be tagged: ${j.queue.waiting} saves, ${j.queue.from_this_import} from this import → \`pre-kompl subjects queue\``);
  for (const p of j.problems) {
    const fix = p.rule === "group_in_two_subjects"
      ? "merging or retiring one of the two subjects fixes it"
      : "a correction fixes it";
    console.log(`    List-rule problem:    ${p.rule}: ${p.message} (${fix}, with \`pre-kompl subjects change\`)`);
  }
  if (joined) console.log(`    Undo the joins with \`pre-kompl subjects undo --asked-by <user|agent>\`.`);
}

export async function cmdIngest(folder: string): Promise<void> {
  console.log(`\nScanning folder: ${folder}\n`);
  try {
    await ingestFolder(folder, printProgress);
  } catch (e: any) {
    console.error(`\nIngest failed: ${e.message}`);
    process.exit(1);
  }
}

export function cmdStatus(): void {
  const config = loadConfig();
  const db = openDb(config.dbPath);

  const items = (db.prepare("SELECT COUNT(*) as c FROM items").get() as any).c;
  const instances = (db.prepare("SELECT COUNT(*) as c FROM instances").get() as any).c;
  const auths = (db.prepare("SELECT COUNT(*) as c FROM authorities").get() as any).c;
  const errs = (db.prepare("SELECT COUNT(*) as c FROM ingestion_errors WHERE resolved = 0").get() as any).c;

  const bySource = db.prepare(`
    SELECT source, COUNT(*) as c FROM instances GROUP BY source ORDER BY c DESC
  `).all() as Array<{ source: string; c: number }>;

  const byKind = db.prepare(`
    SELECT kind, COUNT(*) as c FROM instances GROUP BY kind ORDER BY c DESC
  `).all() as Array<{ kind: string; c: number }>;

  const byStatus = db.prepare(`
    SELECT ingest_status, COUNT(*) as c FROM instances GROUP BY ingest_status
  `).all() as Array<{ ingest_status: string; c: number }>;

  console.log(`\nDatabase: ${config.dbPath}\n`);
  console.log(`  Items:        ${items}`);
  console.log(`  Instances:    ${instances}`);
  console.log(`  Authorities:  ${auths}`);
  console.log(`  Unresolved errors: ${errs}`);
  console.log(``);
  console.log(`By source:`);
  for (const r of bySource) console.log(`  ${r.source.padEnd(10)} ${r.c}`);
  console.log(``);
  console.log(`By kind:`);
  for (const r of byKind) console.log(`  ${r.kind.padEnd(24)} ${r.c}`);
  // The saves whose format no rule has named yet (PRD success metric): a front page
  // (website), an unidentified page (webpage) and a judged misfit (other).
  const countOf = (k: string) => byKind.find((r) => r.kind === k)?.c ?? 0;
  const [site, page, other] = [countOf("website"), countOf("webpage"), countOf("other")];
  const unknown = site + page + other;
  const pct = instances > 0 ? Math.round((unknown / instances) * 100) : 0;
  console.log(`  Format still unknown: ${unknown} of ${instances} (${pct}%): website ${site}, webpage ${page}, other ${other}`);
  console.log(``);
  console.log(`By ingest status:`);
  for (const r of byStatus) console.log(`  ${r.ingest_status.padEnd(10)} ${r.c}`);
  printSubjectTags(db);
  db.close();
}

// The subject counts sit in their own section, worded so they are never read as
// ingest status (AC-005). A catalog whose upgrade could not back up is still v0 and
// has no subject tables; the rest of status is unchanged then.
function printSubjectTags(db: ReturnType<typeof openDb>): void {
  console.log(``);
  const hasTables = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'subject_tags'").get();
  if (!hasTables) {
    console.log(`Subject tags: not available (catalog structure not upgraded)`);
    return;
  }
  const n = (state: string) => (db.prepare("SELECT COUNT(*) AS c FROM subjects WHERE state = ?").get(state) as { c: number }).c;
  const [set, proposed] = [n("set"), n("proposed")];
  const list = set > 0 ? `list set, ${set} subjects` : proposed > 0 ? `list proposed, ${proposed} subjects` : "no list yet";
  const c = subjectCounts(db);
  console.log(`Subject tags (${list}):`);
  console.log(`  With a subject:   ${c.with_subject} (${c.through_topics} through topic words, ${c.tagged} tagged)`);
  console.log(`  Unsure:           ${c.unsure}`);
  console.log(`  No subject fits:  ${c.no_fit}`);
  console.log(`  Not yet tagged:   ${c.not_yet_tagged}`);
  // FEATURE-010: once the list is set, new topic groups wait for the next proposal.
  if (set > 0) {
    const r = reviewList(db, DEFAULT_MIN_SAVES);
    console.log(`  Topic words waiting for review: ${r.words} (in ${r.groups.length} group${r.groups.length === 1 ? "" : "s"})`);
  }
}

export function cmdErrors(limit = 20): void {
  const config = loadConfig();
  const db = openDb(config.dbPath);

  const total = (db.prepare("SELECT COUNT(*) as c FROM ingestion_errors WHERE resolved = 0").get() as any).c;
  if (total === 0) {
    console.log(`\nNo errors. Catalog is clean.`);
    db.close();
    return;
  }
  console.log(`\n${total} error${total === 1 ? "" : "s"} need review.\n`);

  const rows = db.prepare(`
    SELECT * FROM ingestion_errors WHERE resolved = 0 ORDER BY occurred_at DESC LIMIT ?
  `).all(limit) as any[];

  let i = 0;
  for (const r of rows) {
    i++;
    console.log(`────────────────────────────────────────────────────────────`);
    console.log(`Error #${i}`);
    console.log(`  Source file:    ${r.source_export_file}`);
    console.log(`  Raw input:      ${truncate(r.raw_input, 200)}`);
    console.log(`  Source:         ${r.source}`);
    console.log(`  Error type:     ${r.error_type}`);
    console.log(`  Message:        ${r.error_message}`);
    if (r.item_id) console.log(`  Item ID:        ${r.item_id}`);
  }
  if (total > limit) console.log(`\n... and ${total - limit} more. Use \`pre-kompl errors -n <count>\``);
  db.close();
}

export function cmdPartials(limit = 20): void {
  const config = loadConfig();
  const db = openDb(config.dbPath);

  const total = (db.prepare("SELECT COUNT(*) as c FROM instances WHERE ingest_status = 'partial'").get() as any).c;
  if (total === 0) {
    console.log(`\nNo partial records.`);
    db.close();
    return;
  }

  const byReason = db.prepare(`
    SELECT partial_reason, source, COUNT(*) as c
    FROM instances WHERE ingest_status = 'partial'
    GROUP BY partial_reason, source ORDER BY c DESC
  `).all() as Array<{ partial_reason: string; source: string; c: number }>;

  console.log(`\n${total} partial record${total === 1 ? "" : "s"}. Grouped by reason:\n`);
  for (const r of byReason) {
    console.log(`  ${r.source.padEnd(10)} ${r.partial_reason ?? "(no reason)"}: ${r.c}`);
  }

  console.log(`\nFirst ${Math.min(limit, total)} examples:`);
  const examples = db.prepare(`
    SELECT id, source, kind, title, partial_reason
    FROM instances WHERE ingest_status = 'partial'
    ORDER BY fetched_at DESC LIMIT ?
  `).all(limit) as any[];
  for (const e of examples) {
    console.log(`  ${e.id.padEnd(40)} [${e.partial_reason ?? "?"}] ${truncate(e.title ?? "(no title)", 60)}`);
  }
  db.close();
}

function truncate(s: string, n: number): string {
  if (!s) return "";
  return s.length > n ? s.slice(0, n) + "…" : s;
}

export function cmdReclassify(): void {
  const config = loadConfig();
  const db = openDb(config.dbPath);
  const result = reclassifyAll(db);
  db.close();

  console.log(``);
  console.log(`Reclassify`);
  console.log(`─────────────────────────────────────────────`);
  console.log(`  Scanned:     ${result.scanned} instances`);
  console.log(`  Unchanged:   ${result.unchanged}`);
  const changed = result.scanned - result.unchanged;
  console.log(`  Updated:     ${changed}`);
  console.log(``);

  if (changed === 0) {
    console.log(`  Nothing to reclassify — every existing row already matches current rules.`);
    return;
  }

  console.log(`  Transitions:`);
  const entries = Object.entries(result.transitions).sort((a, b) => b[1] - a[1]);
  for (const [label, count] of entries) {
    console.log(`    ${count.toString().padStart(4)}  ${label}`);
  }
  console.log(``);
  console.log(`  Sample changes:`);
  for (const s of result.samples) {
    console.log(`    ${s.from} → ${s.to}`);
    console.log(`      ${truncate(s.url, 80)}`);
    console.log(`      (${s.reason})`);
  }
}

export interface SearchCmdOpts {
  source?: string;
  kind?: string;
  folder?: string;
  creator?: string;
  topic?: string;
  status?: string;
  partial?: string;
  subject?: string;
  limit?: string;
  json?: boolean;
}

// --subject takes one set subject, by exact id or by name (`norm`, the list's own
// "same name"). One per search: names may hold commas, so it is not a comma list.
function resolveSubject(db: DB, given: string): { id: string } | { error: string } {
  const set = hasSubjectTables(db)
    ? (db.prepare("SELECT id, name FROM subjects WHERE state = 'set' ORDER BY id").all() as Array<{ id: string; name: string }>)
    : [];
  if (set.length === 0) {
    return { error: "Error: there is no set subject list yet; --subject searches the set list (see pre-kompl subjects list)." };
  }
  const hit = set.find((s) => s.id === given.trim()) ?? set.find((s) => norm(s.name) === norm(given));
  return hit ? { id: hit.id } : { error: `Error: no set subject is named "${given}"; see pre-kompl subjects list.` };
}

export function cmdSearch(query: string, opts: SearchCmdOpts = {}): void {
  // An empty query with no filter would dump the whole catalog — refuse instead.
  const hasFilter = [opts.source, opts.kind, opts.folder, opts.creator, opts.topic, opts.status, opts.partial, opts.subject]
    .some((v) => v !== undefined && v !== "");
  if (!query.trim() && !hasFilter) {
    console.error(
      "Error: give a search query or at least one filter " +
        "(--source, --kind, --folder, --creator, --topic, --status, --partial, --subject)."
    );
    process.exit(1);
  }

  const config = loadConfig();
  const db = openDb(config.dbPath);

  let subject: { id: string; unsure: boolean } | undefined;
  if (opts.subject !== undefined && opts.subject !== "") {
    const r = resolveSubject(db, opts.subject);
    if ("error" in r) {
      db.close();
      console.error(r.error);
      process.exit(1);
    }
    subject = { id: r.id, unsure: false };
  }

  const splitCsv = (s: string | undefined): string[] | undefined =>
    s ? s.split(",").map((x) => x.trim()).filter(Boolean) : undefined;

  // --status all is the "include every status" sentinel. Cleaner than empty string.
  let statusFilter: string[] | undefined;
  if (opts.status === "all") statusFilter = [];
  else if (opts.status) statusFilter = splitCsv(opts.status);
  else statusFilter = undefined; // let searchCatalog apply its 'ok' default

  const searchOpts: SearchOptions = {
    limit: opts.limit ? parseInt(opts.limit, 10) : undefined,
    facet_filters: {
      source: splitCsv(opts.source),
      kind: splitCsv(opts.kind),
      folder_prefix: opts.folder,
      creator_prefix: splitCsv(opts.creator),
      topic_prefix: splitCsv(opts.topic),
      ingest_status: statusFilter,
      partial_reason: splitCsv(opts.partial),
      subject,
    },
  };

  let result: SearchResult;
  try {
    result = searchCatalog(db, query, searchOpts);
  } catch (e: unknown) {
    // The query sanitiser should make FTS5 syntax errors impossible; if one
    // slips through, say so plainly instead of dumping a stack trace.
    const msg = e instanceof Error ? e.message : String(e);
    if (/fts5|syntax error/i.test(msg)) {
      console.error(`Error: could not search for "${query}" (${msg}). Try plain words without punctuation.`);
      process.exit(1);
    }
    throw e;
  } finally {
    db.close();
  }

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  printSearchResult(result);
}

function printSearchResult(r: SearchResult): void {
  console.log(``);
  if (r.count === 0) {
    console.log(`No results for "${r.query_raw}"${r.subject ? ` with subject "${r.subject.name}"` : ""}.`);
    if (r.query_executed) {
      console.log(`Tried: ${r.query_executed} (and relaxations) — nothing matched.`);
    } else if (r.query_raw.trim()) {
      console.log(`Nothing searchable left after dropping punctuation, single letters and stopwords.`);
    }
    printHiddenPartials(r);
    console.log(`Try: shorter query, different terms, or browse folders directly.`);
    printUnsure(r);
    return;
  }

  const subjectNote = r.subject ? ` with subject "${r.subject.name}"` : "";
  const headerNote = r.relaxed
    ? r.relaxed_mode === "or"
      ? `${r.count} results for "${r.query_raw}"${subjectNote} (OR-relaxed → ${r.query_executed})`
      : `${r.count} results for "${r.query_raw}"${subjectNote} (relaxed → ${r.query_executed})`
    : `${r.count} results for "${r.query_raw}"${subjectNote}`;
  console.log(headerNote);
  console.log(``);

  // Group by source for display (mirrors discovery-layer convention).
  const bySource = new Map<string, typeof r.items>();
  for (const h of r.items) {
    const arr = bySource.get(h.source) ?? [];
    arr.push(h);
    bySource.set(h.source, arr);
  }
  const sourceOrder = ["github", "youtube", "web", "twitter"];
  const ordered = [
    ...sourceOrder.filter((s) => bySource.has(s)),
    ...[...bySource.keys()].filter((s) => !sourceOrder.includes(s)),
  ];

  for (const src of ordered) {
    const rows = bySource.get(src)!;
    console.log(`${src.toUpperCase()} (${rows.length})`);
    for (const h of rows) printHit(h);
  }

  if (r.count > r.items.length) {
    console.log(`  → ${r.count - r.items.length} more matching. Use --limit to see more.`);
    console.log(``);
  }
  if (r.hidden_partial_count > 0) {
    printHiddenPartials(r);
    console.log(``);
  }
  printUnsure(r);

  // Facet panel — discovery-layer refinement affordance.
  const f = r.facets;
  const hasFacets =
    Object.keys(f.source).length > 1 ||
    Object.keys(f.kind).length > 1 ||
    f.folder.length > 0 ||
    f.creator.length > 0 ||
    f.topic.length > 0 ||
    f.subject.length > 0;
  if (hasFacets) {
    console.log(`Refine with:`);
    if (Object.keys(f.source).length > 1) {
      const entries = Object.entries(f.source).sort((a, b) => b[1] - a[1])
        .map(([k, v]) => `${k} (${v})`).join(", ");
      console.log(`  --source ${entries}`);
    }
    if (f.folder.length > 0) {
      console.log(`  --folder:`);
      for (const fld of f.folder.slice(0, 6)) {
        console.log(`    "${fld.path}" (${fld.count})`);
      }
    }
    if (f.creator.length > 0) {
      console.log(`  --creator:`);
      for (const c of f.creator.slice(0, 6)) {
        console.log(`    ${c.name} (${c.count})`);
      }
    }
    if (f.topic.length > 0) {
      console.log(`  --topic:`);
      for (const t of f.topic.slice(0, 6)) {
        console.log(`    ${t.name} (${t.count})`);
      }
    }
    if (f.subject.length > 0) {
      console.log(`  --subject:`);
      for (const s of f.subject.slice(0, 6)) {
        console.log(`    ${s.name} (${s.count})`);
      }
    }
  }
}

function printHit(h: SearchHit): void {
  console.log(`  ${truncate(h.title || "(no title)", 80)}`);
  if (h.description && h.description.length > 0 &&
      !h.description.toLowerCase().startsWith((h.title ?? "").toLowerCase().slice(0, 20))) {
    console.log(`    ${truncate(h.description, 110)}`);
  }
  const folder = h.folder_paths[0] ?? "—";
  console.log(`    folder: ${folder}`);
  // How the save got each subject: through a topic word or an agent tag.
  const sure = h.subjects.filter((s) => !s.unsure);
  const unsure = h.subjects.filter((s) => s.unsure);
  if (sure.length > 0) console.log(`    subjects: ${sure.map((s) => `${s.name} (${s.origin})`).join(", ")}`);
  if (unsure.length > 0) console.log(`    unsure: ${unsure.map((s) => `${s.name} (${s.origin})`).join(", ")}`);
  console.log(`    ${truncate(h.url_canonical, 90)}`);
  if (h.partial_reason) {
    console.log(`    ⚠ partial:${h.partial_reason}`);
  }
  console.log(``);
}

// Unsure tags are never counted as the subject; with --subject they are listed after
// the sure hits so the user can see them without mistaking them for matches.
function printUnsure(r: SearchResult): void {
  if (!r.subject || r.unsure_count === 0) return;
  console.log(`Unsure tags for "${r.subject.name}" (${r.unsure_count}), kept apart:`);
  console.log(``);
  for (const h of r.unsure_items) printHit(h);
  if (r.unsure_count > r.unsure_items.length) {
    console.log(`  → ${r.unsure_count - r.unsure_items.length} more unsure. Use --limit to see more.`);
    console.log(``);
  }
}

// Partial rows (e.g. GitHub/YouTube saved without an API key, URL-only tweets)
// still carry the saved title + URL, so say how many the ok-only default hid.
function printHiddenPartials(r: SearchResult): void {
  const n = r.hidden_partial_count;
  if (n === 0) return;
  console.log(`  → ${n} partial match${n === 1 ? "" : "es"} hidden — use --status all to include ${n === 1 ? "it" : "them"}.`);
}

export function cmdRebuildFts(): void {
  const config = loadConfig();
  const db = openDb(config.dbPath);
  const t0 = Date.now();
  const n = rebuildInstancesFts(db);
  const ms = Date.now() - t0;
  db.close();
  console.log(`Rebuilt instances_fts: ${n} rows in ${ms}ms.`);
}

export interface SqlCmdOpts {
  json?: boolean;
  limit?: string;
}

function isReadOnlySql(query: string): boolean {
  const trimmed = query.trim().replace(/^\/\*[\s\S]*?\*\//, "").trim();
  const first = trimmed.split(/\s+/)[0]?.toLowerCase() ?? "";
  return first === "select" || first === "with";
}

function hasLimitClause(query: string): boolean {
  return /\blimit\b/i.test(query);
}

export function cmdSql(query: string, opts: SqlCmdOpts = {}): void {
  const trimmed = query.trim();
  if (!trimmed) {
    console.error("Error: empty SQL query.");
    process.exit(1);
  }
  if (!isReadOnlySql(trimmed)) {
    console.error("Error: only SELECT / WITH queries are allowed.");
    process.exit(1);
  }

  let sql = trimmed.replace(/;\s*$/, "");
  if (opts.limit) {
    const n = parseInt(opts.limit, 10);
    if (!hasLimitClause(sql) && Number.isFinite(n) && n > 0) {
      sql += ` LIMIT ${n}`;
    }
  }

  const config = loadConfig();
  const db = openDb(config.dbPath, { readonly: true });
  try {
    const rows = db.prepare(sql).all() as Record<string, unknown>[];
    if (opts.json) {
      console.log(JSON.stringify(rows, null, 2));
      return;
    }
    if (rows.length === 0) {
      console.log("(0 rows)");
      return;
    }
    const cols = Object.keys(rows[0]!);
    console.log(cols.join("|"));
    for (const row of rows) {
      console.log(cols.map((c) => String(row[c] ?? "")).join("|"));
    }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error(`SQL error: ${msg}`);
    process.exit(1);
  } finally {
    db.close();
  }
}
