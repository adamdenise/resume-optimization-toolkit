// WORKNELY Stage 06.2 | Synthetic Data Export Security Engine V1.0.0
// Offline model only. No provider, browser, credentials, network or operational authority.
// Contract: cc20ed527ca04ace2f8d78560e6996111ce72ce6
export const VERSION = "1.0.0";
export const FORMAT_VERSION = "1.0";
export const TABLES = Object.freeze(["resumes", "career_analyses", "job_applications"] as const);
type Table = typeof TABLES[number];
export const LANGUAGES = Object.freeze(["en", "ro", "it", "de", "fr", "es"] as const);
type Language = typeof LANGUAGES[number];
export const COLUMNS = Object.freeze({
  resumes: Object.freeze("id,user_id,title,content,created_at,updated_at,design".split(",")),
  career_analyses: Object.freeze("id,user_id,analysis_type,target_role,language,score,result,engine_version,created_at".split(",")),
  job_applications: Object.freeze("id,user_id,company,job_title,location,job_url,employment_type,work_mode,status,applied_at,interview_at,follow_up_at,notes,created_at,updated_at".split(",")),
});
export const LIMITS = Object.freeze({ pageSize: 100, rowsPerTable: 50000,
  bytes: 20 * 1024 * 1024, pages: 1503, requestMs: 15000,
  preparationMs: 120000, expiryMs: 120000, depth: 16, nodes: 100000,
  maxTime: 31536000000 });
const DENIED = Object.freeze({ syntheticOnly: true, securityLock: true,
  deletionEnabled: false, executionAllowed: false, productionAuthorizationGranted: false,
  deploymentAuthorized: false, liveEvidenceVerified: false, providerNetworkAllowed: false,
  operationalExportAuthorized: false, persistentStorageAllowed: false, databaseWritesAllowed: false });
export const SCENARIOS = Object.freeze(["NORMAL", "EMPTY", "EXACT_PAGE", "FOREIGN_ROW",
  "MISSING_OWNER", "OVERSIZED_PAGE", "DUPLICATE_ROW", "DUPLICATE_PAGE", "BACKWARD_CURSOR",
  "INVALID_ID", "EXTRA_FIELD", "MALFORMED_NESTED", "QUERY_ERROR", "REQUEST_TIMEOUT",
  "PREPARATION_TIMEOUT", "ROW_LIMIT", "TABLE_BYTES", "AGGREGATE_BYTES", "FINAL_BYTES"] as const);
type Scenario = typeof SCENARIOS[number];
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Row = Record<string, Json>;
type Code = "OK" | "INVALID_REQUEST" | "CONSENT_REQUIRED" | "AUTH_REQUIRED" |
  "SESSION_CHANGED" | "RECOVERY_ACTIVE" | "SUSPENDED" | "EXPORT_BUSY" |
  "EXPORT_FAILED" | "EXPORT_LIMIT" | "REQUEST_TIMEOUT" | "PREPARATION_TIMEOUT" |
  "NOT_READY" | "EXPIRED" | "CANCELLED" | "CONSUMED";
const encoder = new TextEncoder();
const bytes = (s: string) => encoder.encode(s).length;
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
function fail(code: Code): never { throw new Error(code); }
const CODES = new Set<string>(["INVALID_REQUEST","CONSENT_REQUIRED","AUTH_REQUIRED","SESSION_CHANGED",
  "RECOVERY_ACTIVE","SUSPENDED","EXPORT_BUSY","EXPORT_FAILED","EXPORT_LIMIT","REQUEST_TIMEOUT",
  "PREPARATION_TIMEOUT","NOT_READY","EXPIRED","CANCELLED","CONSUMED"]);
function safeCode(e: unknown): Code {
  return e instanceof Error && CODES.has(e.message) ? e.message as Code : "EXPORT_FAILED";
}
// Descriptor-based closed input; no getter invocation. Proxy traps may run; public mutation is guarded.
function exact(input: unknown, keys: readonly string[]): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) fail("INVALID_REQUEST");
  const proto = Object.getPrototypeOf(input);
  if (proto !== null && proto !== Object.prototype) fail("INVALID_REQUEST");
  const actual = Reflect.ownKeys(input);
  if (actual.length !== keys.length || actual.some(k => typeof k !== "string" || !keys.includes(k))) fail("INVALID_REQUEST");
  const out: Record<string, unknown> = Object.create(null);
  for (const k of keys) {
    const d = Object.getOwnPropertyDescriptor(input, k);
    if (!d || !d.enumerable || !own(d, "value")) fail("INVALID_REQUEST");
    out[k] = d.value;
  }
  return out;
}
function cloneJson(value: unknown, depth = 0, budget = { nodes: 0 }, seen = new Set<object>()): Json {
  if (++budget.nodes > LIMITS.nodes || depth > LIMITS.depth) fail("EXPORT_LIMIT");
  if (value === null || typeof value === "boolean" || typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (!value || typeof value !== "object" || seen.has(value)) fail("EXPORT_FAILED");
  seen.add(value);
  try {
    if (Array.isArray(value)) {
      if (value.length > LIMITS.nodes || Reflect.ownKeys(value).length !== value.length + 1) fail("EXPORT_FAILED");
      const a: Json[] = [];
      for (let i = 0; i < value.length; i++) {
        const d = Object.getOwnPropertyDescriptor(value, String(i));
        if (!d || !d.enumerable || !own(d, "value")) fail("EXPORT_FAILED");
        a.push(cloneJson(d.value, depth + 1, budget, seen));
      }
      return a;
    }
    const proto = Object.getPrototypeOf(value);
    if (proto !== null && proto !== Object.prototype) fail("EXPORT_FAILED");
    const o: Row = Object.create(null);
    for (const k of Reflect.ownKeys(value)) {
      if (typeof k !== "string" || ["__proto__", "constructor", "prototype"].includes(k)) fail("EXPORT_FAILED");
      const d = Object.getOwnPropertyDescriptor(value, k);
      if (!d || !d.enumerable || !own(d, "value")) fail("EXPORT_FAILED");
      o[k] = cloneJson(d.value, depth + 1, budget, seen);
    }
    return o;
  } finally { seen.delete(value); }
}
const stamp = "2000-01-01T00:00:00.000Z";
const idFor = (n: number) => "synthetic-row-" + String(n).padStart(6, "0");
const ownerFor = (n: number) => "synthetic-owner-" + n;
function fixture(table: Table, owner: string, n: number): Row {
  const row: Row = Object.create(null);
  for (const k of COLUMNS[table]) row[k] = "synthetic-" + k;
  row.id = idFor(n); row.user_id = owner;
  for (const k of COLUMNS[table]) if (k.endsWith("_at")) row[k] = stamp;
  if (table === "resumes") { row.content = { text: "synthetic resume" }; row.design = { template: "synthetic" }; }
  if (table === "career_analyses") { row.score = 50; row.result = { text: "synthetic analysis" }; }
  return row;
}
function project(table: Table, raw: unknown, owner: string): Row {
  const row = exact(raw, COLUMNS[table]);
  if (row.user_id !== owner || typeof row.id !== "string" || !/^synthetic-row-[0-9]{6}$/.test(row.id)) fail("EXPORT_FAILED");
  const out: Row = Object.create(null);
  for (const k of COLUMNS[table]) {
    const v = row[k];
    if (["content","design","result"].includes(k)) out[k] = cloneJson(v);
    else if (k === "score") {
      if (typeof v !== "number" || !Number.isFinite(v)) fail("EXPORT_FAILED");
      out[k] = v;
    } else {
      if (typeof v !== "string") fail("EXPORT_FAILED");
      out[k] = v;
    }
  }
  return out;
}
export function getSafeDataExportStatus() {
  return Object.freeze({ ...DENIED, version: VERSION, mode: "OFFLINE_ONLY",
    formatVersion: FORMAT_VERSION, tableCount: TABLES.length, historicalMcpBaseline: 680,
    historicalDeletionTests: 100, plannedDertTests: 56, dertValidated: 0,
    operationalGatesClosed: 0, wasDeferred: true, liveRlsVerified: false,
    browserTested: false, activeVersionRemediated: false, inventoryComplete: false });
}
// Fixed scenario names select only private synthetic faults. No injected adapter, rows, clock or identity proof.
export function createSyntheticDataExportEngine(scenario: unknown = "NORMAL") {
  const validScenario = typeof scenario === "string" && SCENARIOS.includes(scenario as Scenario);
  const selected = validScenario ? scenario as Scenario : "NORMAL";
  let owner: string | null = validScenario ? ownerFor(1) : null;
  let generation = 0, now = 0, recovery = false, suspended = false, busy = false;
  let phase: "IDLE" | "PREPARING" | "READY" | "EXPIRED" | "CANCELLED" | "CONSUMED" = "IDLE";
  let operation: { owner: string; generation: number; started: number; language: Language;
    tableIndex: number; cursor: string | null; pages: number; totalBytes: number; tableBytes: number;
    data: Record<Table, Row[]> } | null = null;
  let prepared: { json: string; expiresAt: number; generation: number; owner: string } | null = null;
  const report = (code: Code, extra: { json?: string; initiated?: boolean } = {}) =>
    Object.freeze({ ...DENIED, version: VERSION, mode: "OFFLINE_ONLY", code, ok: code === "OK",
      phase, generation, now, pages: operation?.pages ?? 0, ...extra });
  function clear(next: typeof phase = "IDLE") { operation = null; prepared = null; phase = next; }
  function invalidate() { generation++; clear("CANCELLED"); }
  function guard() {
    if (!validScenario || !owner) fail("AUTH_REQUIRED");
    if (recovery) fail("RECOVERY_ACTIVE");
    if (suspended) fail("SUSPENDED");
  }
  function expire() {
    if (prepared && now >= prepared.expiresAt) clear("EXPIRED");
    if (operation && now - operation.started >= LIMITS.preparationMs) {
      clear("CANCELLED"); fail("PREPARATION_TIMEOUT");
    }
  }
  // Deterministic generated fixture repository: only current synthetic owner's rows are selected.
  // Synthetic ASCII ordering is NOT evidence of PostgreSQL collation or live unique keys.
  function readPage(table: Table, uid: string, cursor: string | null, page: number): unknown[] {
    if (selected === "QUERY_ERROR") throw new Error("private synthetic provider diagnostic");
    if (selected === "REQUEST_TIMEOUT") fail("REQUEST_TIMEOUT");
    const count = selected === "EMPTY" ? 0 : selected === "EXACT_PAGE" ? 100 :
      selected === "ROW_LIMIT" && table === "resumes" ? 50001 : table === "resumes" ? 205 : 2;
    const start = cursor === null ? 1 : Number(cursor.slice(-6)) + 1;
    const rows: Row[] = [];
    for (let n = start; n <= count && rows.length < LIMITS.pageSize; n++) rows.push(fixture(table, uid, n));
    if (table !== "resumes" || rows.length === 0) return rows;
    if (page === 1) {
      switch (selected) {
        case "FOREIGN_ROW": rows[0].user_id = ownerFor(uid === ownerFor(1) ? 2 : 1); break;
        case "MISSING_OWNER": delete rows[0].user_id; break;
        case "OVERSIZED_PAGE": rows.push(fixture(table, uid, 999999)); break;
        case "DUPLICATE_ROW": rows[1] = rows[0]; break;
        case "INVALID_ID": rows[0].id = ""; break;
        case "EXTRA_FIELD": rows[0].access_token = "synthetic-excluded"; break;
        case "MALFORMED_NESTED": {
          const cyclic: Record<string, unknown> = {}; cyclic.self = cyclic;
          (rows[0] as Record<string, unknown>).content = cyclic; break;
        }
      }
    }
    if (page === 2 && selected === "DUPLICATE_PAGE") rows[0].id = cursor!;
    if (page === 2 && selected === "BACKWARD_CURSOR") rows[0].id = idFor(1);
    // Large fixtures are generated one page at a time; no external size assertions accepted.
    if (selected === "TABLE_BYTES") rows[0].content = "x".repeat(LIMITS.bytes);
    return rows;
  }
  function step() {
    guard(); expire();
    const op = operation;
    if (!op || phase !== "PREPARING") fail("NOT_READY");
    if (op.owner !== owner || op.generation !== generation) fail("SESSION_CHANGED");
    if (++op.pages > LIMITS.pages) fail("EXPORT_LIMIT");
    if (selected === "PREPARATION_TIMEOUT") { now += LIMITS.preparationMs; expire(); }
    const table = TABLES[op.tableIndex];
    const raw = readPage(table, op.owner, op.cursor, op.pages);
    if (raw.length > LIMITS.pageSize) fail("EXPORT_FAILED");
    if (raw.length === 0) {
      op.tableIndex++; op.cursor = null; op.tableBytes = 0;
      if (op.tableIndex < TABLES.length) return;
      const profile = { id: op.owner, email: op.owner + "@example.invalid", created_at: stamp,
        updated_at: stamp, email_confirmed_at: stamp, last_sign_in_at: stamp };
      const doc = { application: "Worknely", export_engine_version: VERSION, format_version: FORMAT_VERSION,
        exported_at: new Date(Date.parse(stamp) + now).toISOString(), language: op.language,
        scope: "authenticated_user_application_data", account: profile,
        summary: { resumes: op.data.resumes.length, career_analyses: op.data.career_analyses.length,
          job_applications: op.data.job_applications.length }, data: op.data,
        limitations: ["Synthetic fixture export only; no operational authority.",
          "Supported application data only; preferences and other unknown resources excluded.",
          "System authentication credentials, session tokens and server secrets excluded.",
          "Local browser data, service logs and backups excluded.",
          "Separate reads, not an atomic database snapshot."] };
      const json = JSON.stringify(doc, null, 2);
      if (bytes(json) > LIMITS.bytes) fail("EXPORT_LIMIT");
      prepared = { json, expiresAt: now + LIMITS.expiryMs, generation, owner: op.owner };
      operation = null; phase = "READY"; return;
    }
    for (const item of raw) {
      const row = project(table, item, op.owner);
      const id = row.id as string;
      if (op.cursor !== null && id <= op.cursor) fail("EXPORT_FAILED");
      // Private generated payloads exercise aggregate and final pretty-JSON limits.
      if (selected === "AGGREGATE_BYTES" && op.data[table].length === 0) {
        const field = table === "resumes" ? "content" : table === "career_analyses" ? "result" : "notes";
        row[field] = "x".repeat(8 * 1024 * 1024);
      }
      if (selected === "FINAL_BYTES" && table === "resumes" && op.data[table].length === 0)
        row.content = Array.from({ length: 90000 }, () => "x".repeat(220));
      const size = bytes(JSON.stringify(row));
      op.tableBytes += size; op.totalBytes += size;
      if (op.tableBytes > LIMITS.bytes || op.totalBytes > LIMITS.bytes ||
          op.data[table].length >= LIMITS.rowsPerTable) fail("EXPORT_LIMIT");
      op.data[table].push(row); op.cursor = id;
    }
  }
  function apply(input: unknown) {
    if (busy) return report("EXPORT_BUSY");
    busy = true;
    try {
      // Fixed envelope, no arbitrary owner, table, time source or callback.
      const cmd = exact(input, ["action", "value"]);
      switch (cmd.action) {
        case "advance": {
          if (typeof cmd.value !== "number" || !Number.isSafeInteger(cmd.value) ||
              cmd.value < 0 || now + cmd.value > LIMITS.maxTime) fail("INVALID_REQUEST");
          now += cmd.value; expire(); break;
        }
        case "switch-account":
          if (cmd.value !== 1 && cmd.value !== 2) fail("INVALID_REQUEST");
          invalidate(); owner = ownerFor(cmd.value); recovery = false; break;
        case "replace-session":
        case "replace-client":
          if (cmd.value !== null) fail("INVALID_REQUEST");
          invalidate(); break;
        case "logout":
          if (cmd.value !== null) fail("INVALID_REQUEST");
          invalidate(); owner = null; recovery = false; break;
        case "recovery":
        case "pagehide":
        case "pageshow":
          if (cmd.value !== null) fail("INVALID_REQUEST");
          invalidate();
          if (cmd.action === "recovery") recovery = true;
          else suspended = cmd.action === "pagehide";
          break;
        case "cancel":
          if (cmd.value !== null) fail("INVALID_REQUEST");
          clear("CANCELLED"); break;
        case "prepare": {
          guard(); expire();
          if (operation || prepared) fail("EXPORT_BUSY");
          const opts = exact(cmd.value, ["consent", "expectedUserId", "language"]);
          if (opts.consent !== true) fail("CONSENT_REQUIRED");
          if (opts.expectedUserId !== owner) fail("SESSION_CHANGED");
          if (!LANGUAGES.includes(opts.language as Language)) fail("INVALID_REQUEST");
          operation = { owner: owner!, generation, started: now, language: opts.language as Language,
            tableIndex: 0, cursor: null, pages: 0, totalBytes: 0, tableBytes: 0,
            data: { resumes: [], career_analyses: [], job_applications: [] } };
          phase = "PREPARING"; break;
        }
        case "step":
          if (cmd.value !== null) fail("INVALID_REQUEST");
          try { step(); } catch (e) { clear("CANCELLED"); throw e; }
          break;
        case "download": {
          if (cmd.value !== null) fail("INVALID_REQUEST");
          guard(); expire();
          if (phase === "EXPIRED") fail("EXPIRED");
          if (phase === "CONSUMED") fail("CONSUMED");
          if (!prepared || phase !== "READY") fail("NOT_READY");
          if (prepared.owner !== owner || prepared.generation !== generation) {
            clear("CANCELLED"); fail("SESSION_CHANGED");
          }
          const json = prepared.json; clear("CONSUMED");
          // Synthetic handoff only; no actual browser initiation or saved-file assertion.
          return report("OK", { json, initiated: false });
        }
        default: fail("INVALID_REQUEST");
      }
      return report("OK");
    } catch (e) { return report(safeCode(e)); }
    finally { busy = false; }
  }
  return Object.freeze({ apply, status: () => report("OK") });
}
// DERT evidence boundaries: 01–02 active release consistency; 06 localized UI messages;
// 18 stale UI rendering; 51–54 browser URL/share/activation require separate integration.
// 33–34 virtual fault/time only; 47–48 synchronous/reentrant simulation, not distributed concurrency.
// 03–05,07–17,19–32,35–50,55–56 support synthetic checks, not live RLS or active release evidence.
// No DERT test is claimed executed by this module.
