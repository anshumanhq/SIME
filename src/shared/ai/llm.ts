// src/shared/ai/llm.ts
const LLM_MODEL = 'gemini-1.5-flash';

interface GenerateOptions {
  systemInstruction?: string;
  temperature?: number;
  jsonMode?: boolean;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
}

export async function generateText(prompt: string, options: GenerateOptions = {}): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Missing required environment variable: GEMINI_API_KEY');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${LLM_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const maxRetries = 3;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: options.systemInstruction
          ? { parts: [{ text: options.systemInstruction }] }
          : undefined,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: options.temperature ?? 0.2,
          responseMimeType: options.jsonMode ? 'application/json' : 'text/plain',
        },
      }),
    });

    if (res.status === 429 && attempt < maxRetries - 1) {
      await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
      continue;
    }

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Gemini LLM failed (${res.status}): ${body}`);
    }

    const data = (await res.json()) as GeminiResponse;
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error('Gemini LLM returned empty response');
    }
    return text;
  }

  throw new Error('Gemini LLM exhausted retries');
}