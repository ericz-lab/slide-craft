// Ask the Space's model service (docs/model.md in ai-space). No model is named: the Space picks one
// for this app and `tag`, so the operator can change it from the panel without touching the app.

export interface AskOptions {
  tag?: string;
  system?: string;
  timeoutMs?: number;
}

export interface ImageOptions {
  tag?: string;
  images?: { data: string }[];
  system?: string;
  timeoutMs?: number;
}

export interface GeneratedImageResult {
  type: string;
  data: string;
  text: string;
}

export async function ask(prompt: string, opts: AskOptions = {}): Promise<string> {
  const base = process.env.SPACE_API_URL;
  const token = process.env.SPACE_APP_TOKEN;
  if (!base || !token) {
    throw new Error("SPACE_API_URL and SPACE_APP_TOKEN are missing: run the app inside ai-space");
  }
  const res = await fetch(new URL("/api/model/run", base), {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ prompt, ...opts }),
    // Bun's fetch drops a connection idle for 5 minutes; a model call sends nothing until it answers.
    timeout: false,
  });
  let data: { ok?: boolean; text?: string; error?: string };
  try {
    data = (await res.json()) as { ok?: boolean; text?: string; error?: string };
  } catch {
    throw new Error(`model call failed (${res.status})`);
  }
  if (!data.ok || typeof data.text !== "string") {
    throw new Error(data.error ?? `model call failed (${res.status})`);
  }
  return data.text;
}

export async function generateImage(prompt: string, opts: ImageOptions = {}): Promise<GeneratedImageResult> {
  const base = process.env.SPACE_API_URL;
  const token = process.env.SPACE_APP_TOKEN;
  if (!base || !token) {
    throw new Error("SPACE_API_URL and SPACE_APP_TOKEN are missing: run the app inside ai-space");
  }
  const payload = {
    prompt,
    tag: opts.tag ?? "slide-art",
    images: opts.images ?? [],
    ...(opts.system ? { system: opts.system } : {}),
    timeoutMs: opts.timeoutMs ?? 600_000,
  };
  const res = await fetch(new URL("/api/model/image", base), {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(payload),
    timeout: false,
  });
  let data: { ok?: boolean; text?: string; images?: { type?: string; data?: string }[]; error?: string };
  try {
    data = (await res.json()) as { ok?: boolean; text?: string; images?: { type?: string; data?: string }[]; error?: string };
  } catch {
    throw new Error(`image model call failed (${res.status})`);
  }
  if (!data.ok || !Array.isArray(data.images) || data.images.length === 0 || !data.images[0]?.data) {
    throw new Error(data.error ?? `No image returned (${res.status}). Configure an image model in ai-space Settings.`);
  }
  const first = data.images[0];
  return {
    type: first.type || "image/png",
    data: first.data,
    text: data.text ?? "",
  };
}
