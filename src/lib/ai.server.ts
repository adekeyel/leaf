// Server-only AI gateway helpers.
const GATEWAY_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const DEFAULT_MODEL = "gemini-3.8-flash";

import { askBackups } from "./ai-backup.server";

const FALLBACK_MODEL = "gemini-3.5-flash-lite";
const BUSY = [500, 503, 504];

/** Try the main model twice, then a lighter one, when Google is overloaded or slow. */
async function fetchWithFallback(send: (model: string) => Promise<Response>): Promise<Response> {
  const primary = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const models = [primary, primary, process.env.GEMINI_FALLBACK_MODEL || FALLBACK_MODEL];
  for (let i = 0; i < models.length; i++) {
    try {
      const res = await send(models[i]);
      if (!BUSY.includes(res.status)) return res;
    } catch (err) {
      if (!(err instanceof Error && err.name === "TimeoutError")) throw err;
    }
    if (i < models.length - 1) await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error("The AI service is busy right now. Please try again in a few minutes.");
}

export async function callGateway(system: string, user: string): Promise<string> {
  try {
    return await callGemini(system, user);
  } catch (error) {
    console.error("Gemini failed", error);
    const backup = await askBackups(system, user);
    if (backup) return backup;
    throw error;
  }
}

async function callGemini(system: string, user: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("AI is not configured. Missing GEMINI_API_KEY.");
  const res = await fetchWithFallback((model) => fetch(GATEWAY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    signal: AbortSignal.timeout(40_000),
  }));
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    if (res.status === 429) throw new Error("AI rate limit reached. Try again in a moment.");
    if (res.status === 402) throw new Error("AI credits exhausted. Please add credits.");
    throw new Error(`AI request failed (${res.status}). ${body.slice(0, 200)}`);
  }
  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return json.choices?.[0]?.message?.content?.trim() ?? "";
}

export function extractJson<T>(raw: string): T {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : raw;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  const slice = start >= 0 && end > start ? body.slice(start, end + 1) : body;
  return JSON.parse(slice) as T;
}

/** Ask Gemini to read a PDF. Uses the native API, which accepts documents. */
export async function callGeminiWithPdf(system: string, base64: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("AI is not configured. Missing GEMINI_API_KEY.");
  const res = await fetchWithFallback((model) => fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        generationConfig: { thinkingConfig: { thinkingLevel: "low" } },
        contents: [{ parts: [{ inline_data: { mime_type: "application/pdf", data: base64 } }] }],
      }),
      signal: AbortSignal.timeout(40_000),
    },
  ));
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`AI request failed (${res.status}). ${body.slice(0, 200)}`);
  }
  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
}
