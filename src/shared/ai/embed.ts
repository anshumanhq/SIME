// src/shared/ai/embed.ts
const EMBED_MODEL = 'text-embedding-004';
const EXPECTED_DIMS = 768;

interface EmbedResponse {
  embedding?: { values?: number[] };
}

export async function embedText(text: string): Promise<number[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Missing required environment variable: GEMINI_API_KEY');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${EMBED_MODEL}:embedContent?key=${encodeURIComponent(apiKey)}`;
  const maxRetries = 3;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: `models/${EMBED_MODEL}`,
        content: { parts: [{ text }] },
      }),
    });

    if (res.status === 429 && attempt < maxRetries - 1) {
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      continue;
    }

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Gemini embed failed (${res.status}): ${body}`);
    }

    const data = (await res.json()) as EmbedResponse;
    const values = data.embedding?.values;
    if (!Array.isArray(values) || values.length !== EXPECTED_DIMS) {
      throw new Error(`Unexpected embedding vector length: ${values?.length ?? 0}`);
    }
    return values;
  }

  throw new Error('Gemini embed exhausted retries');
}