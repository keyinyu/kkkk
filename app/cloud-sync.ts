export type SyncTombstone = {
  id: string;
  deletedAt: string;
};

export type SyncDeletedState = {
  records: SyncTombstone[];
  experts: SyncTombstone[];
  trips: SyncTombstone[];
  manualKnowledge: SyncTombstone[];
};

export type CloudWorkspaceState = {
  records: unknown[];
  experts: unknown[];
  trips: unknown[];
  manualKnowledge?: unknown[];
  deleted?: Partial<SyncDeletedState>;
};

export type CloudStateResponse = {
  state: CloudWorkspaceState | null;
  revision: number;
  updatedAt: string | null;
};

type EncryptedWorkspaceState = {
  version: 1;
  iv: string;
  ciphertext: string;
};

type EncryptedCloudStateResponse = {
  state: EncryptedWorkspaceState | null;
  revision: number;
  updatedAt: string | null;
};

export const SYNC_KEY_STORAGE = "medinsight.sync.key.v1";
export const SYNC_DELETED_STORAGE = "medinsight.sync.deleted.v1";

export function createEmptyDeletedState(): SyncDeletedState {
  return {
    records: [],
    experts: [],
    trips: [],
    manualKnowledge: [],
  };
}

type SyncEntity = {
  id?: string | number;
  updatedAt?: string;
  [key: string]: unknown;
};

function timestamp(value?: string) {
  const parsed = Date.parse(value ?? "");
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeDeleted(value?: Partial<SyncDeletedState>): SyncDeletedState {
  const result = createEmptyDeletedState();
  (Object.keys(result) as Array<keyof SyncDeletedState>).forEach((key) => {
    const newest = new Map<string, SyncTombstone>();
    const items = Array.isArray(value?.[key]) ? value[key] : [];
    items?.forEach((item) => {
      if (!item || typeof item.id !== "string" || !item.deletedAt) return;
      const current = newest.get(item.id);
      if (!current || timestamp(item.deletedAt) >= timestamp(current.deletedAt)) {
        newest.set(item.id, item);
      }
    });
    result[key] = [...newest.values()];
  });
  return result;
}

function mergeDeletedStates(
  remote?: Partial<SyncDeletedState>,
  local?: Partial<SyncDeletedState>,
) {
  const result = createEmptyDeletedState();
  const normalizedRemote = normalizeDeleted(remote);
  const normalizedLocal = normalizeDeleted(local);
  (Object.keys(result) as Array<keyof SyncDeletedState>).forEach((key) => {
    result[key] = normalizeDeleted({
      [key]: [...normalizedRemote[key], ...normalizedLocal[key]],
    })[key];
  });
  return result;
}

function mergeEntityLists(
  remote: unknown[] | undefined,
  local: unknown[] | undefined,
  deleted: SyncTombstone[],
) {
  const merged = new Map<string, SyncEntity>();
  [...(remote ?? []), ...(local ?? [])].forEach((value) => {
    if (!value || typeof value !== "object") return;
    const entity = value as SyncEntity;
    if (entity.id === undefined || entity.id === null) return;
    const id = String(entity.id);
    const current = merged.get(id);
    if (!current || timestamp(entity.updatedAt) >= timestamp(current.updatedAt)) {
      merged.set(id, entity);
    }
  });
  const deletedAt = new Map(deleted.map((item) => [item.id, timestamp(item.deletedAt)]));
  return [...merged.entries()]
    .filter(([id, entity]) => (deletedAt.get(id) ?? -1) < timestamp(entity.updatedAt))
    .map(([, entity]) => entity);
}

export function mergeWorkspaceStates(
  remote: CloudWorkspaceState,
  local: CloudWorkspaceState,
): CloudWorkspaceState {
  const deleted = mergeDeletedStates(remote.deleted, local.deleted);
  return {
    records: mergeEntityLists(remote.records, local.records, deleted.records),
    experts: mergeEntityLists(remote.experts, local.experts, deleted.experts),
    trips: mergeEntityLists(remote.trips, local.trips, deleted.trips),
    manualKnowledge: mergeEntityLists(
      remote.manualKnowledge,
      local.manualKnowledge,
      deleted.manualKnowledge,
    ),
    deleted,
  };
}

export function getSyncApiOrigin() {
  if (typeof document === "undefined") return null;
  const value = document
    .querySelector<HTMLMetaElement>('meta[name="medinsight-sync-api"]')
    ?.content.trim()
    .replace(/\/$/, "");
  return value || null;
}

export function normalizeSyncKey(value: string) {
  return value.replaceAll(/[^A-Z2-9]/gi, "").toUpperCase();
}

export function formatSyncKey(value: string) {
  return normalizeSyncKey(value).match(/.{1,4}/g)?.join("-") ?? "";
}

export function generateSyncKey() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return [...bytes].map((value) => alphabet[value % alphabet.length]).join("");
}

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function base64ToBytes(value: string) {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function deriveDigest(key: string, purpose: "owner" | "encryption") {
  return crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`medinsight:${purpose}:${normalizeSyncKey(key)}`),
  );
}

async function workspaceToken(key: string) {
  const digest = new Uint8Array(await deriveDigest(key, "owner"));
  return [...digest]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
}

async function encryptionKey(key: string) {
  return crypto.subtle.importKey(
    "raw",
    await deriveDigest(key, "encryption"),
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"],
  );
}

async function encryptWorkspaceState(
  key: string,
  state: CloudWorkspaceState,
): Promise<EncryptedWorkspaceState> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(state));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await encryptionKey(key),
    plaintext,
  );
  return {
    version: 1,
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
  };
}

async function decryptWorkspaceState(
  key: string,
  encrypted: EncryptedWorkspaceState,
): Promise<CloudWorkspaceState> {
  if (
    encrypted?.version !== 1 ||
    typeof encrypted.iv !== "string" ||
    typeof encrypted.ciphertext !== "string"
  ) {
    throw new Error("invalid_encrypted_workspace");
  }
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: base64ToBytes(encrypted.iv) },
    await encryptionKey(key),
    base64ToBytes(encrypted.ciphertext),
  );
  const state = JSON.parse(new TextDecoder().decode(plaintext)) as CloudWorkspaceState;
  if (
    !state ||
    !Array.isArray(state.records) ||
    !Array.isArray(state.experts) ||
    !Array.isArray(state.trips)
  ) {
    throw new Error("invalid_decrypted_workspace");
  }
  return state;
}

async function syncHeaders(key: string) {
  return {
    "content-type": "application/json",
    "x-medinsight-sync-key": await workspaceToken(key),
  };
}

export async function fetchCloudState(key: string): Promise<CloudStateResponse> {
  const origin = getSyncApiOrigin();
  if (!origin) throw new Error("sync_service_unavailable");
  const response = await fetch(`${origin}/state`, {
    method: "GET",
    headers: await syncHeaders(key),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`sync_pull_${response.status}`);
  const payload = (await response.json()) as EncryptedCloudStateResponse;
  return {
    ...payload,
    state: payload.state ? await decryptWorkspaceState(key, payload.state) : null,
  };
}

export async function saveCloudState(
  key: string,
  state: CloudWorkspaceState,
  baseRevision: number,
) {
  const origin = getSyncApiOrigin();
  if (!origin) throw new Error("sync_service_unavailable");
  const encryptedState = await encryptWorkspaceState(key, state);
  const response = await fetch(`${origin}/state`, {
    method: "PUT",
    headers: await syncHeaders(key),
    body: JSON.stringify({ state: encryptedState, baseRevision }),
  });
  const payload = (await response.json()) as {
    saved?: boolean;
    revision?: number;
    updatedAt?: string;
    error?: string;
  };
  if (!response.ok) {
    const error = new Error(payload.error ?? `sync_push_${response.status}`);
    Object.assign(error, { status: response.status, revision: payload.revision });
    throw error;
  }
  return {
    revision: Number(payload.revision ?? baseRevision + 1),
    updatedAt: payload.updatedAt ?? new Date().toISOString(),
  };
}
