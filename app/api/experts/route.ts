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

function getDatabase(): Database | null {
  return (env as unknown as { DB?: Database }).DB ?? null;
}

function ownerFrom(request: Request) {
  return request.headers.get("oai-authenticated-user-email") ?? "workspace-user";
}

async function ensureExpertsTable(database: Database) {
  await database.batch([
    database.prepare(
      `CREATE TABLE IF NOT EXISTS experts (
        id TEXT PRIMARY KEY,
        owner TEXT NOT NULL,
        name TEXT NOT NULL,
        hospital TEXT NOT NULL,
        department TEXT NOT NULL,
        title TEXT NOT NULL,
        tag TEXT NOT NULL,
        focus TEXT NOT NULL,
        visits INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      )`,
    ),
    database.prepare(
      "CREATE INDEX IF NOT EXISTS experts_owner_name_idx ON experts (owner, name)",
    ),
  ]);
}

export async function GET(request: Request) {
  const database = getDatabase();
  if (!database) return Response.json({ experts: [] });
  await ensureExpertsTable(database);
  const result = await database
    .prepare(
      `SELECT id, name, hospital, department, title, tag, focus, visits, created_at
       FROM experts WHERE owner = ? ORDER BY created_at DESC`,
    )
    .bind(ownerFrom(request))
    .all<Record<string, unknown>>();
  return Response.json({ experts: result.results });
}

export async function POST(request: Request) {
  const database = getDatabase();
  if (!database) {
    return Response.json({ saved: false, preview: true }, { status: 202 });
  }
  await ensureExpertsTable(database);
  const body = (await request.json()) as Record<string, unknown>;
  const id = String(body.id ?? crypto.randomUUID());
  await database
    .prepare(
      `INSERT OR REPLACE INTO experts (
        id, owner, name, hospital, department, title, tag, focus, visits, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      ownerFrom(request),
      String(body.name ?? ""),
      String(body.hospital ?? ""),
      String(body.department ?? ""),
      String(body.title ?? ""),
      String(body.tag ?? "普通"),
      String(body.focus ?? ""),
      Number(body.visits ?? 0),
      new Date().toISOString(),
    )
    .run();
  return Response.json({ saved: true, id });
}
