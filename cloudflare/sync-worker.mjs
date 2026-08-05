const ALLOWED_ORIGINS = new Set([
  "https://keyinyu.github.io",
  "http://localhost:3000",
  "http://localhost:5173",
]);

const MAX_PAYLOAD_BYTES = 1_500_000;

function corsHeaders(request) {
  const origin = request.headers.get("origin");
  const headers = {
    "access-control-allow-headers": "content-type, x-medinsight-sync-key",
    "access-control-allow-methods": "GET, PUT, OPTIONS",
    "access-control-max-age": "86400",
    "cache-control": "no-store",
    "content-type": "application/json; charset=utf-8",
    vary: "Origin",
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["access-control-allow-origin"] = origin;
  }
  return headers;
}

function json(request, body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: corsHeaders(request),
  });
}

async function ownerHash(request) {
  const token = request.headers.get("x-medinsight-sync-key")?.trim().toLowerCase();
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const bytes = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
}

async function ensureTable(database) {
  await database
    .prepare(
      `CREATE TABLE IF NOT EXISTS workspace_state (
        owner_hash TEXT PRIMARY KEY,
        payload TEXT NOT NULL,
        revision INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL
      )`,
    )
    .run();
}

function validEncryptedState(value) {
  return (
    value &&
    typeof value === "object" &&
    value.version === 1 &&
    typeof value.iv === "string" &&
    value.iv.length >= 16 &&
    value.iv.length <= 32 &&
    typeof value.ciphertext === "string" &&
    value.ciphertext.length >= 16
  );
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      const origin = request.headers.get("origin");
      if (origin && !ALLOWED_ORIGINS.has(origin)) {
        return json(request, { error: "origin_not_allowed" }, 403);
      }
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") {
      return json(request, { ok: true, service: "medinsight-sync" });
    }
    if (url.pathname !== "/state") {
      return json(request, { error: "not_found" }, 404);
    }

    const origin = request.headers.get("origin");
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return json(request, { error: "origin_not_allowed" }, 403);
    }

    const owner = await ownerHash(request);
    if (!owner) {
      return json(request, { error: "invalid_sync_key" }, 401);
    }

    await ensureTable(env.DB);

    if (request.method === "GET") {
      const row = await env.DB
        .prepare(
          "SELECT payload, revision, updated_at FROM workspace_state WHERE owner_hash = ?",
        )
        .bind(owner)
        .first();
      if (!row) {
        return json(request, { state: null, revision: 0, updatedAt: null });
      }
      let state = null;
      try {
        state = JSON.parse(row.payload);
      } catch {
        return json(request, { error: "invalid_stored_state" }, 500);
      }
      return json(request, {
        state,
        revision: Number(row.revision),
        updatedAt: row.updated_at,
      });
    }

    if (request.method === "PUT") {
      let body;
      try {
        body = await request.json();
      } catch {
        return json(request, { error: "invalid_json" }, 400);
      }
      if (!validEncryptedState(body.state)) {
        return json(request, { error: "invalid_encrypted_state" }, 400);
      }

      const payload = JSON.stringify(body.state);
      if (new TextEncoder().encode(payload).byteLength > MAX_PAYLOAD_BYTES) {
        return json(request, { error: "payload_too_large" }, 413);
      }

      const current = await env.DB
        .prepare("SELECT revision FROM workspace_state WHERE owner_hash = ?")
        .bind(owner)
        .first();
      const currentRevision = Number(current?.revision ?? 0);
      const baseRevision = Number(body.baseRevision ?? currentRevision);
      if (baseRevision !== currentRevision) {
        return json(
          request,
          { error: "revision_conflict", revision: currentRevision },
          409,
        );
      }

      const nextRevision = currentRevision + 1;
      const updatedAt = new Date().toISOString();
      await env.DB
        .prepare(
          `INSERT INTO workspace_state (owner_hash, payload, revision, updated_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(owner_hash) DO UPDATE SET
             payload = excluded.payload,
             revision = excluded.revision,
             updated_at = excluded.updated_at`,
        )
        .bind(owner, payload, nextRevision, updatedAt)
        .run();
      return json(request, { saved: true, revision: nextRevision, updatedAt });
    }

    return json(request, { error: "method_not_allowed" }, 405);
  },
};
