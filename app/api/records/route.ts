import { env } from "cloudflare:workers";

type Statement = {
  bind: (...values: unknown[]) => Statement;
  run: () => Promise<unknown>;
  all: <T>() => Promise<{ results: T[] }>;
};

type Database = {
  prepare: (query: string) => Statement;
  batch: (statements: Statement[]) => Promise<unknown>;
};

type StoredRecord = {
  id: string;
  kind: string;
  date: string;
  time: string;
  expert: string;
  hospital: string;
  department: string;
  title: string;
  goal: string;
  content: string;
  insight: string;
  insight_tag: string;
  visit_no: number;
  duration: string;
  audio_key: string | null;
  transcript_status: string;
  created_at: string;
  details_json: string | null;
};

function getDatabase(): Database | null {
  return (env as unknown as { DB?: Database }).DB ?? null;
}

function ownerFrom(request: Request) {
  return request.headers.get("oai-authenticated-user-email") ?? "workspace-user";
}

async function ensureRecordsTable(database: Database) {
  await database.batch([
    database
      .prepare(
        `CREATE TABLE IF NOT EXISTS records (
          id TEXT PRIMARY KEY,
          owner TEXT NOT NULL,
          kind TEXT NOT NULL,
          date TEXT NOT NULL,
          time TEXT NOT NULL,
          expert TEXT NOT NULL,
          hospital TEXT NOT NULL,
          department TEXT NOT NULL,
          title TEXT NOT NULL,
          goal TEXT NOT NULL,
          content TEXT NOT NULL,
          insight TEXT NOT NULL,
          insight_tag TEXT NOT NULL,
          visit_no INTEGER NOT NULL DEFAULT 1,
          duration TEXT NOT NULL,
          audio_key TEXT,
          transcript_status TEXT NOT NULL DEFAULT 'not_required',
          created_at TEXT NOT NULL
        )`,
      ),
    database.prepare(
      "CREATE INDEX IF NOT EXISTS records_owner_date_idx ON records (owner, date DESC)",
    ),
    database.prepare(
      `CREATE TABLE IF NOT EXISTS record_details (
        id TEXT NOT NULL,
        owner TEXT NOT NULL,
        details_json TEXT NOT NULL DEFAULT '{}',
        updated_at TEXT NOT NULL,
        PRIMARY KEY (id, owner)
      )`,
    ),
    database.prepare(
      `CREATE TABLE IF NOT EXISTS record_deletions (
        id TEXT NOT NULL,
        owner TEXT NOT NULL,
        deleted_at TEXT NOT NULL,
        PRIMARY KEY (id, owner)
      )`,
    ),
  ]);
}

export async function GET(request: Request) {
  const database = getDatabase();
  if (!database) return Response.json({ records: [] });
  await ensureRecordsTable(database);
  const owner = ownerFrom(request);
  const result = await database
    .prepare(
      `SELECT r.id, r.kind, r.date, r.time, r.expert, r.hospital, r.department,
        r.title, r.goal, r.content, r.insight, r.insight_tag, r.visit_no,
        r.duration, r.audio_key, r.transcript_status, r.created_at,
        d.details_json
       FROM records r
       LEFT JOIN record_details d ON d.id = r.id AND d.owner = r.owner
       WHERE r.owner = ? ORDER BY r.date DESC, r.time DESC LIMIT 200`,
    )
    .bind(owner)
    .all<StoredRecord>();
  const deletions = await database
    .prepare("SELECT id FROM record_deletions WHERE owner = ?")
    .bind(owner)
    .all<{ id: string }>();
  return Response.json({
    records: result.results.map((record) => {
      let details: Record<string, unknown> = {};
      try {
        details = record.details_json ? JSON.parse(record.details_json) : {};
      } catch {
        details = {};
      }
      return { ...record, details };
    }),
    deletedIds: deletions.results.map((item) => item.id),
  });
}

export async function POST(request: Request) {
  const database = getDatabase();
  if (!database) {
    return Response.json({ saved: false, preview: true }, { status: 202 });
  }
  await ensureRecordsTable(database);
  const body = (await request.json()) as Record<string, unknown>;
  const id = String(body.id ?? crypto.randomUUID());
  const owner = ownerFrom(request);
  const audioKey = typeof body.audio === "string" ? body.audio : null;
  const now = new Date().toISOString();
  const detailsJson = JSON.stringify({
    project: body.project ?? null,
    meeting: body.meeting ?? null,
  });
  await database.batch([
    database.prepare(
      `INSERT OR REPLACE INTO records (
        id, owner, kind, date, time, expert, hospital, department, title, goal,
        content, insight, insight_tag, visit_no, duration, audio_key,
        transcript_status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      id,
      owner,
      String(body.kind ?? "拜访"),
      String(body.date ?? ""),
      String(body.time ?? ""),
      String(body.expert ?? ""),
      String(body.hospital ?? ""),
      String(body.department ?? ""),
      String(body.title ?? ""),
      String(body.goal ?? ""),
      String(body.content ?? ""),
      String(body.insight ?? ""),
      String(body.insightTag ?? "待跟进"),
      Number(body.visitNo ?? 1),
      String(body.duration ?? "待补充"),
      audioKey,
      audioKey ? "queued" : "not_required",
      now,
    ),
    database
      .prepare(
        `INSERT OR REPLACE INTO record_details (id, owner, details_json, updated_at)
         VALUES (?, ?, ?, ?)`,
      )
      .bind(id, owner, detailsJson, now),
    database
      .prepare("DELETE FROM record_deletions WHERE id = ? AND owner = ?")
      .bind(id, owner),
  ]);
  return Response.json({ saved: true, id });
}

export async function DELETE(request: Request) {
  const database = getDatabase();
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return Response.json({ deleted: false, error: "missing_id" }, { status: 400 });
  if (!database) {
    return Response.json({ deleted: false, preview: true }, { status: 202 });
  }
  await ensureRecordsTable(database);
  const owner = ownerFrom(request);
  await database.batch([
    database.prepare("DELETE FROM records WHERE id = ? AND owner = ?").bind(id, owner),
    database.prepare("DELETE FROM record_details WHERE id = ? AND owner = ?").bind(id, owner),
    database
      .prepare(
        `INSERT OR REPLACE INTO record_deletions (id, owner, deleted_at)
         VALUES (?, ?, ?)`,
      )
      .bind(id, owner, new Date().toISOString()),
  ]);
  return Response.json({ deleted: true, id });
}
