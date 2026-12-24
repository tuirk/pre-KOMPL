// The build sample the agent reads before any subject list exists (PRD Amendment 2
// Change 1 step 2; docs/decisions/subject-design.md), and the one-line summaries it
// writes for each sampled save. Pure code over catalog rows: no network, no LLM, no
// embedding (NFR-1). The agent's judgement arrives as files.
//
// The sample is stored, not recomputed: the agent, the summaries and later the
// proposal all have to talk about the same saves.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { DB } from "./db.js";
import { openDb } from "./db.js";
import { loadConfig } from "./config.js";
import { reproposalFlag } from "./subject-digest.js";
import { openReproposal } from "./subject-reproposal.js";

// D-005: the build sample holds 50 saves. A setting: `--size`, passed by the agent
// on the user's behalf.
export const DEFAULT_BUILD_SAMPLE_SIZE = 50;

export interface SampleSave {
  id: string;
  position: number;
  source: string;
  kind: string;
  title: string | null;
  description: string | null;
  address: string;
  folder_words: string[];
  video_tags: string[];
  ingest_status: string;
  partial_reason: string | null;
  summary: string | null;
}

// The contract FEATURE-007, FEATURE-014 and FEATURE-015 read; change it only additively.
export interface BuildSample {
  sample_id: string;
  purpose: "build";
  created_at: string;
  size: number;
  candidates: number;
  summaries_in: number;
  saves: SampleSave[];
}

export interface CandidateRow {
  id: string; source: string; kind: string; title: string | null; description: string | null;
  url_canonical: string; source_payload_json: string | null; ingest_status: string;
  partial_reason: string | null;
}

// Exported with the helpers below so the trial and the quote check (FEATURE-007)
// read a save exactly as the build sample does.
export function payloadOf(json: string | null): Record<string, unknown> {
  if (!json) return {};
  try {
    const v = JSON.parse(json) as unknown;
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function strings(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((t): t is string => typeof t === "string" && t.length > 0) : [];
}

// The same test the gather uses for `github_saves_with_topics`: saves with topics are
// covered by topic groups already, so the agent reads the ones that are not.
function hasTopics(r: CandidateRow): boolean {
  return r.source === "github" && strings(payloadOf(r.source_payload_json).topics).length > 0;
}

// Every ingest status counts, as in the gather: a partial save still carries its
// title and address, and the JSON shows the status so the agent knows a page is dead.
function loadCandidates(db: DB): CandidateRow[] {
  const rows = db
    .prepare(
      `SELECT id, source, kind, title, description, url_canonical, source_payload_json,
              ingest_status, partial_reason
       FROM instances ORDER BY id`
    )
    .all() as CandidateRow[];
  return rows.filter((r) => !hasTopics(r));
}

// instance id -> its folder paths, oldest save first. Folders are optional.
export function folderPaths(db: DB): Map<string, string[]> {
  const rows = db
    .prepare(
      `SELECT instance_id, bookmark_folder_path FROM items
       WHERE instance_id IS NOT NULL AND bookmark_folder_path <> ''
       ORDER BY save_date, id`
    )
    .all() as Array<{ instance_id: string; bookmark_folder_path: string }>;
  const out = new Map<string, string[]>();
  for (const r of rows) {
    const list = out.get(r.instance_id);
    if (!list) out.set(r.instance_id, [r.bookmark_folder_path]);
    else if (!list.includes(r.bookmark_folder_path)) list.push(r.bookmark_folder_path);
  }
  return out;
}

// A save's main folder: the smallest of its folder paths, or "" when it has none.
export function mainFolder(paths: string[] | undefined): string {
  if (!paths || paths.length === 0) return "";
  return [...paths].sort()[0];
}

export function shuffle<T>(xs: T[]): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}

// Stratified draw over source + top folder, so one big folder or source can't fill
// the whole sample. Slots go by share (largest remainder, equal remainders broken at
// random); saves inside a stratum are picked at random. No seed: the draw is stored.
export function drawSample(candidates: Array<{ id: string; source: string }>, paths: Map<string, string[]>, size: number): string[] {
  if (candidates.length <= size) return shuffle(candidates.map((c) => c.id));
  const strata = new Map<string, string[]>();
  for (const c of candidates) {
    const key = `${c.source}\u0000${mainFolder(paths.get(c.id)).split("|")[0].trim()}`;
    const list = strata.get(key);
    if (list) list.push(c.id);
    else strata.set(key, [c.id]);
  }
  const shares = [...strata.values()].map((ids) => {
    const exact = (size * ids.length) / candidates.length;
    return { ids, slots: Math.floor(exact), rest: exact - Math.floor(exact), tie: Math.random() };
  });
  let left = size - shares.reduce((n, s) => n + s.slots, 0);
  for (const s of [...shares].sort((a, b) => b.rest - a.rest || a.tie - b.tie)) {
    if (left <= 0) break;
    s.slots++;
    left--;
  }
  const picked: string[] = [];
  for (const s of shares) picked.push(...shuffle([...s.ids]).slice(0, s.slots));
  // Draw order is mixed so the agent doesn't read the sample folder by folder.
  return shuffle(picked);
}

export function findBuildSample(db: DB): { id: string; created_at: number } | undefined {
  return db
    .prepare("SELECT id, created_at FROM samples WHERE purpose = 'build' ORDER BY created_at DESC, id LIMIT 1")
    .get() as { id: string; created_at: number } | undefined;
}

export function summaryCounts(db: DB, sampleId: string): { size: number; summaries_in: number; missing: string[] } {
  const rows = db
    .prepare("SELECT instance_id, summary FROM sample_saves WHERE sample_id = ? ORDER BY position")
    .all(sampleId) as Array<{ instance_id: string; summary: string | null }>;
  const missing = rows.filter((r) => r.summary === null).map((r) => r.instance_id);
  return { size: rows.length, summaries_in: rows.length - missing.length, missing };
}

// The saves of any stored sample, in their order, in the build-sample JSON shape.
// The trial (FEATURE-007) prints its saves through this too.
export function loadSampleSaves(db: DB, sampleId: string, paths: Map<string, string[]> = folderPaths(db)): SampleSave[] {
  const rows = db
    .prepare(
      `SELECT ss.position, ss.summary, i.id, i.source, i.kind, i.title, i.description,
              i.url_canonical, i.source_payload_json, i.ingest_status, i.partial_reason
       FROM sample_saves ss JOIN instances i ON i.id = ss.instance_id
       WHERE ss.sample_id = ? ORDER BY ss.position`
    )
    .all(sampleId) as Array<CandidateRow & { position: number; summary: string | null }>;
  return rows.map((r) => {
    const words: string[] = [];
    for (const p of paths.get(r.id) ?? []) {
      for (const seg of p.split("|").map((s) => s.trim())) if (seg && !words.includes(seg)) words.push(seg);
    }
    return {
      id: r.id,
      position: r.position,
      source: r.source,
      kind: r.kind,
      title: r.title,
      description: r.description,
      address: r.url_canonical,
      folder_words: words,
      video_tags: r.source === "youtube" ? strings(payloadOf(r.source_payload_json).tags) : [],
      ingest_status: r.ingest_status,
      partial_reason: r.partial_reason,
      summary: r.summary,
    };
  });
}

// Also returns each save's main folder for the plain listing, which isn't part of
// the JSON contract.
function loadBuildSample(
  db: DB,
  sample: { id: string; created_at: number }
): { sample: BuildSample; folderOf: Map<string, string> } {
  const paths = folderPaths(db);
  const saves = loadSampleSaves(db, sample.id, paths);
  const folderOf = new Map(saves.map((s) => [s.id, mainFolder(paths.get(s.id))]));
  return {
    sample: {
      sample_id: sample.id,
      purpose: "build",
      created_at: new Date(sample.created_at).toISOString(),
      size: saves.length,
      candidates: loadCandidates(db).length,
      summaries_in: saves.filter((s) => s.summary !== null).length,
      saves,
    },
    folderOf,
  };
}

// A file path, or `-` for stdin, so the agent can pipe its output straight in.
export function readInput(file: string): string {
  try {
    return file === "-" ? readFileSync(0, "utf8") : readFileSync(file, "utf8");
  } catch (e) {
    console.error(`Could not read ${file === "-" ? "stdin" : file}: ${(e as Error).message}`);
    process.exit(1);
  }
}

// `pre-kompl subjects sample [--size <n>] [--redraw] [--json]`
export function cmdSubjectsSample(opts: { size?: string; redraw?: boolean; json?: boolean } = {}): void {
  let size: number | undefined;
  if (opts.size !== undefined) {
    size = /^\d+$/.test(opts.size.trim()) ? Number(opts.size.trim()) : NaN;
    if (!Number.isSafeInteger(size) || size < 1) {
      console.error(`--size must be a whole number of 1 or more (got "${opts.size}").`);
      process.exit(1);
    }
  }
  // Notes go to stderr under --json so stdout stays one JSON document.
  const note = (s: string) => (opts.json ? console.error(s) : console.log(s));

  const db = openDb(loadConfig().dbPath);
  let loaded: ReturnType<typeof loadBuildSample> | undefined;
  let refusal: string | null = null;
  try {
    const existing = findBuildSample(db);
    const subjectCount = (db.prepare("SELECT COUNT(*) AS n FROM subjects").get() as { n: number }).n;
    if (existing && !opts.redraw) {
      const stored = summaryCounts(db, existing.id).size;
      if (size !== undefined && size !== stored) {
        refusal = `A build sample of ${stored} saves already exists; \`--redraw\` replaces it.`;
      }
    } else if (existing && subjectCount > 0 && !(reproposalFlag(db).set || openReproposal(db) !== null)) {
      // The method writes summaries before any list (method v3 step 2); a new sample
      // under an existing list would leave the list built on saves no longer recorded.
      // FEATURE-035: a requested new list is built afresh, so the one redraw that starts
      // it is allowed, and it keeps the old sample the set list was built on.
      refusal =
        `A subject list exists (${subjectCount} subjects) and no new list is requested, so the build sample can't be redrawn; ` +
        "a redraw starts the new list the re-proposal flag asks for.";
    }
    if (refusal === null) {
      let current = existing;
      if (!current || opts.redraw) {
        const want = size ?? DEFAULT_BUILD_SAMPLE_SIZE;
        const candidates = loadCandidates(db);
        const ids = drawSample(candidates, folderPaths(db), want);
        const created = { id: `smp_${randomUUID().slice(0, 12)}`, created_at: Date.now() };
        // Before any list, a redraw replaces the sample as it always did; under a list
        // every earlier sample stays (readers take the newest).
        const keepOld = existing !== undefined && subjectCount > 0;
        let dropped = 0;
        db.transaction(() => {
          if (!keepOld) {
            for (const old of db.prepare("SELECT id FROM samples WHERE purpose = 'build'").all() as Array<{ id: string }>) {
              dropped += summaryCounts(db, old.id).summaries_in;
              // Children first: foreign keys are on.
              db.prepare("DELETE FROM sample_saves WHERE sample_id = ?").run(old.id);
              db.prepare("DELETE FROM samples WHERE id = ?").run(old.id);
            }
          }
          db.prepare("INSERT INTO samples (id, purpose, created_at) VALUES (?, 'build', ?)").run(created.id, created.created_at);
          const ins = db.prepare("INSERT INTO sample_saves (sample_id, instance_id, position, summary) VALUES (?, ?, ?, NULL)");
          ids.forEach((id, i) => ins.run(created.id, id, i + 1));
        })();
        if (keepOld) {
          note(
            `Drew build sample ${created.id} for the new list; the earlier sample ${existing!.id} and its ${summaryCounts(db, existing!.id).summaries_in} summaries are kept. ` +
              "Write a summary for each new save with `pre-kompl subjects summaries`; the new list is built on this sample."
          );
        } else if (existing) note(`Replaced build sample ${existing.id}; its ${dropped} summaries went with it.`);
        if (candidates.length < want) {
          note(`Only ${candidates.length} saves have no GitHub topics, so the sample holds all of them (asked for ${want}).`);
        }
        current = created;
      }
      loaded = loadBuildSample(db, current!);
    }
  } finally {
    db.close();
  }
  if (refusal !== null || !loaded) {
    console.error(refusal);
    process.exit(1);
  }
  const { sample, folderOf } = loaded;

  if (opts.json) {
    console.log(JSON.stringify(sample, null, 2));
    return;
  }
  console.log(
    `Build sample ${sample.sample_id}: ${sample.size} saves drawn from ${sample.candidates} without GitHub topics; ` +
      `${sample.summaries_in} of ${sample.size} summaries in`
  );
  const folder = (s: SampleSave) => folderOf.get(s.id)?.split("|").join(" > ") || "(no folder)";
  const tally = (key: (s: SampleSave) => string) => {
    const m = new Map<string, number>();
    for (const s of sample.saves) m.set(key(s), (m.get(key(s)) ?? 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, n]) => `${k} ${n}`).join(", ");
  };
  console.log(`Sources: ${tally((s) => s.source)}`);
  console.log(`Top folders: ${tally((s) => (folderOf.get(s.id) ?? "").split("|")[0] || "(no folder)")}`);
  console.log("");
  for (const s of sample.saves) {
    console.log(`${String(s.position).padStart(3)}  ${s.id}  ${s.source}  ${folder(s)}  ${s.title ?? "(no title)"}`);
  }
  console.log("\n`pre-kompl subjects sample --json` gives the full evidence: description, address, folder words, video tags, status and summary.");
}

// `pre-kompl subjects summaries <file|-> [--json]`
export function cmdSubjectsSummaries(file: string, opts: { json?: boolean } = {}): void {
  const text = readInput(file);
  const problems: Array<{ rule: string; message: string }> = [];
  let entries: Array<[string, unknown]> = [];
  try {
    const parsed = JSON.parse(text) as unknown;
    const s = parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>).summaries : undefined;
    if (!s || typeof s !== "object" || Array.isArray(s)) throw new Error("shape");
    entries = Object.entries(s as Record<string, unknown>);
  } catch {
    problems.push({ rule: "bad_shape", message: 'The file must be JSON of the shape { "summaries": { "<save id>": "one line", ... } }.' });
  }

  const db = openDb(loadConfig().dbPath);
  let result: { stored: number; summaries_in: number; size: number; missing: string[] } | null = null;
  try {
    const sample = findBuildSample(db);
    if (!sample) {
      problems.push({ rule: "no_build_sample", message: "There is no build sample yet; draw it with `pre-kompl subjects sample` first." });
    }
    const inSample = new Set(
      sample
        ? (db.prepare("SELECT instance_id FROM sample_saves WHERE sample_id = ?").all(sample.id) as Array<{ instance_id: string }>)
            .map((r) => r.instance_id)
        : []
    );
    const clean: Array<[string, string]> = [];
    for (const [id, value] of sample ? entries : []) {
      if (!inSample.has(id)) {
        problems.push({ rule: "not_in_sample", message: `"${id}" is not a save in the build sample.` });
        continue;
      }
      if (typeof value !== "string" || value.trim() === "") {
        problems.push({ rule: "empty_summary", message: `The summary for ${id} must be a non-empty string.` });
        continue;
      }
      const line = value.trim();
      if (/[\r\n\u2028\u2029]/.test(line)) {
        problems.push({ rule: "line_break", message: `The summary for ${id} holds a line break; it must be one line.` });
        continue;
      }
      clean.push([id, line]);
    }
    if (problems.length === 0 && sample) {
      const upd = db.prepare("UPDATE sample_saves SET summary = ? WHERE sample_id = ? AND instance_id = ?");
      db.transaction(() => {
        for (const [id, line] of clean) upd.run(line, sample.id, id);
      })();
      result = { stored: clean.length, ...summaryCounts(db, sample.id) };
    }
  } finally {
    db.close();
  }

  if (result === null) {
    if (opts.json) console.log(JSON.stringify({ stored: 0, problems }, null, 2));
    else {
      console.error("Refused; no summary was stored:");
      for (const p of problems) console.error(`  ${p.rule}: ${p.message}`);
    }
    process.exit(1);
  }
  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  console.log(`Stored ${result.stored} summaries. ${result.summaries_in} of ${result.size} build-sample saves now have a summary.`);
  if (result.missing.length) console.log(`Still missing (${result.missing.length}): ${result.missing.join(", ")}`);
}

// D-031: before proposing, the agent reads every save's title, site and folder once,
// not just the 50-save sample, so a list is built on the whole catalog. About 13 tokens
// a line, so the cap holds the view near 32k tokens; no catalog is that large today.
export const DEFAULT_TITLES_LIMIT = 2500;
// Read by the digest (FEATURE-036 reports whether the view was used). A read changes
// no subject data, so it lives in `meta` like the digest, not in the change log.
export const TITLES_VIEWED_KEY = "subject_titles_viewed_at";

// `pre-kompl subjects titles [--limit <n>] [--json]`: catalog rows only, no network.
export function cmdSubjectsTitles(opts: { limit?: string; json?: boolean } = {}): void {
  let limit = DEFAULT_TITLES_LIMIT;
  if (opts.limit !== undefined) {
    limit = /^\d+$/.test(opts.limit.trim()) ? Number(opts.limit.trim()) : NaN;
    if (!Number.isSafeInteger(limit) || limit < 1) {
      console.error(`--limit must be a whole number of 1 or more (got "${opts.limit}").`);
      process.exit(1);
    }
  }
  type Line = { id: string; title: string; site: string; folder: string; topics: boolean; path: string; key: string };
  const lines: Line[] = [];
  const db = openDb(loadConfig().dbPath);
  try {
    // Every ingest status counts, as in the build sample: a partial save still has a title.
    const rows = db
      .prepare("SELECT id, source, kind, title, description, url_canonical, source_payload_json, ingest_status, partial_reason FROM instances")
      .all() as CandidateRow[];
    const paths = folderPaths(db);
    for (const r of rows) {
      // One line per save: `|` is the column mark, so a title can't hold one.
      let title = (r.title ?? "").replace(/\s+/g, " ").replace(/\|/g, "/").trim() || "(no title)";
      const chars = [...title];
      if (chars.length > 80) title = chars.slice(0, 79).join("") + "…";
      let site = "";
      try {
        site = new URL(r.url_canonical).hostname.replace(/^www\./, "");
      } catch {
        // An address that doesn't parse still gets its line, with no site.
      }
      const path = mainFolder(paths.get(r.id));
      const folder = path ? path.split("|").at(-1)!.trim() : "";
      lines.push({ id: r.id, title, site, folder, topics: hasTopics(r), path, key: title.toLowerCase() });
    }
    // Folder order puts related saves side by side; no-folder saves go last; the id
    // makes the order stable between runs.
    const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
    lines.sort((a, b) => (a.path === "" ? 1 : 0) - (b.path === "" ? 1 : 0) || cmp(a.path, b.path) || cmp(a.key, b.key) || cmp(a.id, b.id));
    db.transaction(() => {
      db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)").run(TITLES_VIEWED_KEY, new Date().toISOString());
    })();
  } finally {
    db.close();
  }

  const shown = lines.slice(0, limit);
  const byFolder = new Map<string, number>();
  for (const l of lines.slice(limit)) {
    const top = l.path.split("|")[0].trim() || "(no folder)";
    byFolder.set(top, (byFolder.get(top) ?? 0) + 1);
  }
  const leftOut = [...byFolder].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([folder, saves]) => ({ folder, saves }));
  const leftOutCount = lines.length - shown.length;

  if (opts.json) {
    console.log(JSON.stringify({
      saves: lines.length,
      shown: shown.length,
      limit,
      left_out: { saves: leftOutCount, by_folder: leftOut },
      lines: shown.map((l) => ({ id: l.id, title: l.title, site: l.site, folder: l.folder, topics: l.topics })),
    }, null, 2));
    return;
  }
  console.log(`${lines.length} saves, in folder order (id without inst_ | title | site | last folder; [topic] = has GitHub topic words):`);
  for (const l of shown) {
    console.log(`${l.id.replace(/^inst_/, "")} | ${l.title} | ${l.site} | ${l.folder}${l.topics ? " [topic]" : ""}`);
  }
  if (leftOutCount > 0) {
    console.log(`${leftOutCount} saves left out by --limit ${limit}: ${leftOut.map((f) => `${f.folder} ${f.saves}`).join(", ")}`);
  }
}
