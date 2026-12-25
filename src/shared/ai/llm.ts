export interface GenerateTextOptions {
  systemInstruction?: string;
  temperature?: number;
  jsonMode?: boolean;
}

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
}

interface OpenRouterResponse {
  choices?: Array<{
    message?: { content?: string };
  }>;
}

export async function generateText(
  prompt: string,
  options?: string | GenerateTextOptions
): Promise<string> {
  const opts: GenerateTextOptions =
    typeof options === 'string' ? { systemInstruction: options } : options ?? {};

  const { systemInstruction, temperature, jsonMode } = opts;

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const models = [
    process.env.GEMINI_MODEL?.trim(),
    'gemini-2.5-flash-lite',
    'gemini-3.5-flash-lite',
    'gemini-3.8-flash',
  ].filter((m): m is string => Boolean(m));

  let lastErr: unknown;

  if (geminiKey) {
    for (const model of models) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`;

      const generationConfig: Record<string, unknown> = {};
      if (typeof temperature === 'number') {
        generationConfig.temperature = temperature;
      }
      if (jsonMode) {
        generationConfig.responseMimeType = 'application/json';
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(systemInstruction
            ? { system_instruction: { parts: [{ text: systemInstruction }] } }
            : {}),
          contents: [{ parts: [{ text: prompt }] }],
          ...(Object.keys(generationConfig).length > 0 ? { generationConfig } : {}),
        }),
      });

      if (res.status === 404) {
        lastErr = new Error(`Gemini LLM failed (404) on ${model}`);
        continue;
      }

      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Gemini LLM failed (${res.status}): ${body}`);
      }

      const data = (await res.json()) as GeminiGenerateResponse;
      const text = data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? '')
        .join('')
        .trim();
      if (text) return text;
    }
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (openRouterKey) {
    const orModel = process.env.OPENROUTER_MODEL?.trim() || 'google/gemini-2.5-flash-lite';
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openRouterKey}`,
      },
      body: JSON.stringify({
        model: orModel,
        ...(typeof temperature === 'number' ? { temperature } : {}),
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
        messages: [
          ...(systemInstruction ? [{ role: 'system', content: systemInstruction }] : []),
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`OpenRouter LLM failed (${res.status}): ${body}`);
    }

    const data = (await res.json()) as OpenRouterResponse;
    const text = data.choices?.[0]?.message?.content?.trim();
    if (text) return text;
  }

  throw lastErr instanceof Error
    ? lastErr
    : new Error('No working LLM model available (check GEMINI_MODEL or OPENROUTER_API_KEY)');
}