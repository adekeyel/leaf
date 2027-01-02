// Other AI companies, tried when Gemini fails. Each one is used only if both its key and model are set.
const PROVIDERS = [
  ["OPENAI", "https://api.openai.com/v1/chat/completions"],
  ["ANTHROPIC", "https://api.anthropic.com/v1/chat/completions"],
  ["GROQ", "https://api.groq.com/openai/v1/chat/completions"],
  ["OPENROUTER", "https://openrouter.ai/api/v1/chat/completions"],
];

export async function askBackups(system: string, user: string): Promise<string | null> {
  for (const [name, url] of PROVIDERS) {
    const key = process.env[`${name}_API_KEY`];
    const model = process.env[`${name}_MODEL`];
    if (!key || !model) continue;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({ model, messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
        signal: AbortSignal.timeout(40_000),
      });
      const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const text = json.choices?.[0]?.message?.content?.trim();
      if (res.ok && text) return text;
      console.error(`AI backup ${name} failed (${res.status})`);
    } catch (e) {
      console.error(`AI backup ${name} failed`, e);
    }
  }
  return null;
}
