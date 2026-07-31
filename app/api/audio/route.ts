import { env } from "cloudflare:workers";

type Bucket = {
  put: (
    key: string,
    value: ReadableStream | ArrayBuffer,
    options?: { httpMetadata?: { contentType?: string }; customMetadata?: Record<string, string> },
  ) => Promise<unknown>;
};

export async function POST(request: Request) {
  const bucket = (env as unknown as { AUDIO_BUCKET?: Bucket }).AUDIO_BUCKET;
  if (!bucket) {
    return Response.json(
      { uploaded: false, preview: true, message: "Audio storage is unavailable in local preview." },
      { status: 202 },
    );
  }
  const form = await request.formData();
  const file = form.get("audio");
  if (!(file instanceof File)) {
    return Response.json({ error: "请选择音频文件。" }, { status: 400 });
  }
  if (!file.type.startsWith("audio/")) {
    return Response.json({ error: "仅支持音频文件。" }, { status: 415 });
  }
  const owner =
    request.headers.get("oai-authenticated-user-email") ?? "workspace-user";
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-80);
  const key = `${encodeURIComponent(owner)}/${crypto.randomUUID()}-${safeName}`;
  await bucket.put(key, file.stream(), {
    httpMetadata: { contentType: file.type },
    customMetadata: { owner, originalName: file.name, transcription: "queued" },
  });
  return Response.json({ uploaded: true, key, transcription: "queued" });
}
