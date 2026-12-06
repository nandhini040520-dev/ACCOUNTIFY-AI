/**
 * Accountify AI — Multi-Provider AI Router (Server-Side Only)
 * Supports:
 * - Option A: Google Gemini API (`gemini`, default: gemini-3.8-flash)
 * - Option B: Local Models via Ollama (`ollama`, e.g. qwen2.5:14b / deepseek-r1:14b)
 * - Option C: OpenAI-Compatible Providers (`openai_compatible`, e.g. Groq / OpenRouter)
 *
 * SECURITY: All keys and endpoint overrides are read strictly from Deno.env on the server.
 */

import {
  callGeminiJson,
  extractJsonFromModelText,
  type GeminiCallResult,
  type GeminiRequestOptions
} from './gemini.ts';

export type AiProviderKind = 'gemini' | 'ollama' | 'openai_compatible';

export interface MultiProviderRequestOptions extends GeminiRequestOptions {
  providerOverride?: AiProviderKind;
  providerBaseUrlOverride?: string;
  providerApiKeyOverride?: string;
}

export type MultiProviderResult<T> =
  | (Extract<GeminiCallResult<T>, { ok: true }> & { provider: AiProviderKind })
  | (Extract<GeminiCallResult<T>, { ok: false }> & { provider: AiProviderKind });

function readEnv(name: string): string {
  const denoGlobal = (globalThis as { Deno?: { env?: { get(k: string): string | undefined } } }).Deno;
  return (denoGlobal?.env?.get(name) || '').trim();
}

export function resolveActiveProvider(providerOverride?: AiProviderKind): AiProviderKind {
  const raw = String(providerOverride ?? readEnv('AI_PROVIDER') ?? 'gemini')
    .trim()
    .toLowerCase();
  if (raw === 'ollama') return 'ollama';
  if (raw === 'openai_compatible' || raw === 'openai' || raw === 'groq' || raw === 'openrouter') {
    return 'openai_compatible';
  }
  return 'gemini';
}

function flattenContentsToMessages(
  systemInstruction: string,
  contents: GeminiRequestOptions['contents']
): Array<{ role: 'system' | 'user' | 'assistant'; content: string }> {
  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: systemInstruction }
  ];
  for (const turn of contents) {
    const text = (turn.parts || [])
      .map((p) => (p.text ? p.text : p.inlineData ? '[Image Attachment]' : ''))
      .filter(Boolean)
      .join('\n');
    messages.push({
      role: turn.role === 'model' ? 'assistant' : 'user',
      content: text
    });
  }
  return messages;
}

async function callOllamaJson<T>(
  options: MultiProviderRequestOptions
): Promise<MultiProviderResult<T>> {
  const baseUrl = (
    options.providerBaseUrlOverride ??
    readEnv('OLLAMA_BASE_URL') ??
    'http://127.0.0.1:11434'
  )
    .trim()
    .replace(/\/+$/, '');
  const model = (options.modelOverride ?? readEnv('AI_PROVIDER_MODEL') ?? 'qwen2.5:14b').trim();
  const timeoutMs = options.timeoutMs ?? 60_000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const fetchFn = options.fetchImpl ?? fetch;

  try {
    const res = await fetchFn(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: flattenContentsToMessages(options.systemInstruction, options.contents),
        stream: false,
        format: options.responseSchema ? options.responseSchema : 'json',
        options: {
          temperature: options.temperature ?? 0.2
        }
      }),
      signal: controller.signal
    });

    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        ok: false,
        provider: 'ollama',
        status: 502,
        code: 'OLLAMA_UPSTREAM_ERROR',
        message: String(payload?.error || `Local Ollama server returned HTTP ${res.status}.`)
      };
    }

    const rawText = String(payload?.message?.content || '').trim();
    const parsed = extractJsonFromModelText<T>(rawText);
    if (!parsed.ok) {
      return {
        ok: false,
        provider: 'ollama',
        status: 502,
        code: 'OLLAMA_INVALID_JSON',
        message: 'Local Ollama model returned invalid JSON. Consider using qwen2.5:14b or Gemini API.'
      };
    }

    return { ok: true, provider: 'ollama', data: parsed.data, rawText, model };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        ok: false,
        provider: 'ollama',
        status: 504,
        code: 'OLLAMA_TIMEOUT',
        message: 'Local Ollama model timed out.'
      };
    }
    return {
      ok: false,
      provider: 'ollama',
      status: 503,
      code: 'OLLAMA_UNAVAILABLE',
      message:
        'Local Ollama inference server is unreachable from the Edge Function. Ensure Ollama is running or switch AI_PROVIDER=gemini.'
    };
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenAiCompatibleJson<T>(
  options: MultiProviderRequestOptions
): Promise<MultiProviderResult<T>> {
  const baseUrl = (
    options.providerBaseUrlOverride ??
    readEnv('AI_PROVIDER_BASE_URL') ??
    'https://api.groq.com/openai/v1'
  )
    .trim()
    .replace(/\/+$/, '');
  const apiKey = (
    options.providerApiKeyOverride ??
    options.apiKeyOverride ??
    readEnv('AI_PROVIDER_API_KEY')
  ).trim();
  const model = (
    options.modelOverride ??
    readEnv('AI_PROVIDER_MODEL') ??
    'llama-3.3-70b-versatile'
  ).trim();

  if (!apiKey || apiKey.includes('YOUR_') || apiKey.length < 10) {
    return {
      ok: false,
      provider: 'openai_compatible',
      status: 503,
      code: 'MISSING_AI_PROVIDER_KEY',
      message:
        'AI_PROVIDER_API_KEY is not configured in Supabase Edge Function Secrets for the selected OpenAI-compatible provider.'
    };
  }

  const timeoutMs = options.timeoutMs ?? 45_000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const fetchFn = options.fetchImpl ?? fetch;

  try {
    const res = await fetchFn(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: flattenContentsToMessages(
          `${options.systemInstruction}\n\nRespond ONLY with valid JSON.`,
          options.contents
        ),
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxOutputTokens ?? 4096,
        response_format: { type: 'json_object' }
      }),
      signal: controller.signal
    });

    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      if (res.status === 429) {
        return {
          ok: false,
          provider: 'openai_compatible',
          status: 429,
          code: 'PROVIDER_RATE_LIMITED',
          message: 'AI provider free-tier rate limit reached. Wait briefly or switch to Gemini.'
        };
      }
      return {
        ok: false,
        provider: 'openai_compatible',
        status: res.status === 401 || res.status === 403 ? 502 : 502,
        code: 'PROVIDER_UPSTREAM_ERROR',
        message: String(payload?.error?.message || `AI provider returned HTTP ${res.status}.`).slice(0, 180)
      };
    }

    const rawText = String(payload?.choices?.[0]?.message?.content || '').trim();
    const parsed = extractJsonFromModelText<T>(rawText);
    if (!parsed.ok) {
      return {
        ok: false,
        provider: 'openai_compatible',
        status: 502,
        code: 'PROVIDER_INVALID_JSON',
        message: 'AI provider returned unstructured output. Please retry.'
      };
    }

    return { ok: true, provider: 'openai_compatible', data: parsed.data, rawText, model };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        ok: false,
        provider: 'openai_compatible',
        status: 504,
        code: 'PROVIDER_TIMEOUT',
        message: 'AI provider request timed out.'
      };
    }
    return {
      ok: false,
      provider: 'openai_compatible',
      status: 502,
      code: 'PROVIDER_NETWORK_ERROR',
      message: 'Could not reach configured OpenAI-compatible AI endpoint.'
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Primary multi-provider JSON entry point for Edge Functions.
 * Uses Google Gemini by default (including multimodal vision), or falls back/routes
 * to Ollama or OpenAI-compatible providers when configured via server env vars.
 */
export async function callConfiguredAiJson<T>(
  options: MultiProviderRequestOptions
): Promise<MultiProviderResult<T>> {
  const provider = resolveActiveProvider(options.providerOverride);
  const hasImage = options.contents.some((turn) =>
    (turn.parts || []).some((p) => Boolean(p.inlineData))
  );

  // Multimodal image scanning always uses Gemini unless explicitly supported
  if (provider === 'gemini' || hasImage) {
    const res = await callGeminiJson<T>(options);
    return { ...res, provider: 'gemini' } as MultiProviderResult<T>;
  }

  if (provider === 'ollama') {
    return callOllamaJson<T>(options);
  }

  return callOpenAiCompatibleJson<T>(options);
}
