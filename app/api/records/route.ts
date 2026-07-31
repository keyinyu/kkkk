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
  ]);
}

export async function GET(request: Request) {
  const database = getDatabase();
  if (!database) return Response.json({ records: [] });
  await ensureRecordsTable(database);
  const result = await database
    .prepare(
      `SELECT id, kind, date, time, expert, hospital, department, title,
        goal, content, insight, insight_tag, visit_no, duration, audio_key,
        transcript_status, created_at
       FROM records WHERE owner = ? ORDER BY date DESC, time DESC LIMIT 200`,
    )
    .bind(ownerFrom(request))
    .all<StoredRecord>();
  return Response.json({ records: result.results });
}

export async function POST(request: Request) {
  const database = getDatabase();
  if (!database) {
    return Response.json({ saved: false, preview: true }, { status: 202 });
  }
  await ensureRecordsTable(database);
  const body = (await request.json()) as Record<string, unknown>;
  const id = String(body.id ?? crypto.randomUUID());
  const audioKey = typeof body.audio === "string" ? body.audio : null;
  await database
    .prepare(
      `INSERT OR REPLACE INTO records (
        id, owner, kind, date, time, expert, hospital, department, title, goal,
        content, insight, insight_tag, visit_no, duration, audio_key,
        transcript_status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      ownerFrom(request),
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
      new Date().toISOString(),
    )
    .run();
  return Response.json({ saved: true, id });
}
