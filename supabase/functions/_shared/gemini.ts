/**
 * Accountify AI — Official Google Gemini API Client (Edge Function Server-Side Only)
 * Uses REST endpoint: https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent
 * Model default: gemini-3.8-flash (current balanced multimodal model from ai.google.dev docs).
 *
 * SECURITY:
 * - Reads GEMINI_API_KEY exclusively from Deno.env.get("GEMINI_API_KEY").
 * - Passes key via x-goog-api-key header (never in URL query parameters).
 * - Never echoes or exposes the API key in responses or error logs.
 */

export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';
export const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png']);

export interface GeminiPart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
}

export interface GeminiContentTurn {
  role: 'user' | 'model';
  parts: GeminiPart[];
}

export interface GeminiRequestOptions {
  systemInstruction: string;
  contents: GeminiContentTurn[];
  responseSchema?: Record<string, unknown>;
  temperature?: number;
  maxOutputTokens?: number;
  timeoutMs?: number;
  apiKeyOverride?: string;
  modelOverride?: string;
  fetchImpl?: typeof fetch;
}

export type GeminiCallResult<T> =
  | {
      ok: true;
      data: T;
      rawText: string;
      model: string;
    }
  | {
      ok: false;
      status: number;
      code: string;
      message: string;
    };

function readDenoEnv(key: string): string {
  const denoGlobal = (globalThis as { Deno?: { env?: { get(k: string): string | undefined } } }).Deno;
  return (denoGlobal?.env?.get(key) || '').trim();
}

export function getGeminiConfiguration(
  apiKeyOverride?: string,
  modelOverride?: string
): { ok: true; apiKey: string; model: string } | { ok: false; status: number; code: string; message: string } {
  const apiKey = (apiKeyOverride ?? readDenoEnv('GEMINI_API_KEY')).trim();
  if (
    !apiKey ||
    apiKey.includes('YOUR_') ||
    apiKey.includes('REPLACE_') ||
    apiKey.length < 16
  ) {
    return {
      ok: false,
      status: 503,
      code: 'MISSING_GEMINI_API_KEY',
      message:
        'Gemini API key is not configured on the server. Set GEMINI_API_KEY in Supabase Edge Function Secrets and redeploy.'
    };
  }

  const candidateModel = (modelOverride ?? readDenoEnv('GEMINI_MODEL') ?? DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL;
  if (!/^[a-zA-Z0-9._-]{3,80}$/.test(candidateModel)) {
    return {
      ok: false,
      status: 500,
      code: 'INVALID_GEMINI_MODEL',
      message: 'Configured GEMINI_MODEL name is invalid.'
    };
  }

  return { ok: true, apiKey, model: candidateModel };
}

export function normalizeBase64AndCheckImage(
  rawBase64: string,
  mimeType: string
):
  | { ok: true; cleanBase64: string; normalizedMimeType: 'image/jpeg' | 'image/png'; byteLength: number }
  | { ok: false; status: number; code: string; message: string } {
  const rawMime = String(mimeType || '').trim().toLowerCase();
  if (!ALLOWED_IMAGE_MIME_TYPES.has(rawMime)) {
    return {
      ok: false,
      status: 415,
      code: 'UNSUPPORTED_IMAGE_TYPE',
      message: 'Only JPG, JPEG, and PNG images are supported for question scanning.'
    };
  }

  const normalizedMimeType: 'image/jpeg' | 'image/png' =
    rawMime === 'image/png' ? 'image/png' : 'image/jpeg';

  let cleanBase64 = String(rawBase64 || '').trim();
  const dataUrlPrefixMatch = cleanBase64.match(/^data:([^;]+);base64,(.+)$/i);
  if (dataUrlPrefixMatch) {
    const embeddedMime = dataUrlPrefixMatch[1].trim().toLowerCase();
    if (!ALLOWED_IMAGE_MIME_TYPES.has(embeddedMime)) {
      return {
        ok: false,
        status: 415,
        code: 'UNSUPPORTED_IMAGE_TYPE',
        message: 'Uploaded image format is not supported. Use JPG, JPEG, or PNG.'
      };
    }
    cleanBase64 = dataUrlPrefixMatch[2].trim();
  }

  cleanBase64 = cleanBase64.replace(/\s+/g, '');
  if (!cleanBase64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(cleanBase64) || cleanBase64.length % 4 !== 0) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_IMAGE_DATA',
      message: 'Uploaded image data is invalid or corrupted.'
    };
  }

  const padding = cleanBase64.endsWith('==') ? 2 : cleanBase64.endsWith('=') ? 1 : 0;
  const byteLength = Math.floor((cleanBase64.length * 3) / 4) - padding;

  if (byteLength <= 16) {
    return {
      ok: false,
      status: 400,
      code: 'EMPTY_IMAGE',
      message: 'Uploaded image file is empty.'
    };
  }

  if (byteLength > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      status: 413,
      code: 'IMAGE_TOO_LARGE',
      message: 'Image size exceeds the 5 MB maximum limit. Please upload a smaller or compressed photo.'
    };
  }

  // Inspect leading magic bytes safely from first 16 base64 chars
  let headerBytes: Uint8Array;
  try {
    const sample = atob(cleanBase64.slice(0, 16));
    headerBytes = new Uint8Array(sample.length);
    for (let i = 0; i < sample.length; i += 1) {
      headerBytes[i] = sample.charCodeAt(i);
    }
  } catch {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_IMAGE_DATA',
      message: 'Unable to decode uploaded image bytes.'
    };
  }

  const isJpeg =
    headerBytes.length >= 3 &&
    headerBytes[0] === 0xff &&
    headerBytes[1] === 0xd8 &&
    headerBytes[2] === 0xff;
  const isPng =
    headerBytes.length >= 8 &&
    headerBytes[0] === 0x89 &&
    headerBytes[1] === 0x50 &&
    headerBytes[2] === 0x4e &&
    headerBytes[3] === 0x47 &&
    headerBytes[4] === 0x0d &&
    headerBytes[5] === 0x0a &&
    headerBytes[6] === 0x1a &&
    headerBytes[7] === 0x0a;

  if (normalizedMimeType === 'image/jpeg' && !isJpeg) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_IMAGE_SIGNATURE',
      message: 'File content does not match a valid JPEG image.'
    };
  }
  if (normalizedMimeType === 'image/png' && !isPng) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_IMAGE_SIGNATURE',
      message: 'File content does not match a valid PNG image.'
    };
  }

  return {
    ok: true,
    cleanBase64,
    normalizedMimeType,
    byteLength
  };
}

export function extractJsonFromModelText<T>(rawText: string): { ok: true; data: T } | { ok: false } {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return { ok: false };

  try {
    return { ok: true, data: JSON.parse(trimmed) as T };
  } catch {
    // Strip optional ```json ... ``` markdown fences
    const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
    if (fenced && fenced[1]) {
      try {
        return { ok: true, data: JSON.parse(fenced[1].trim()) as T };
      } catch {
        return { ok: false };
      }
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return { ok: true, data: JSON.parse(trimmed.slice(firstBrace, lastBrace + 1)) as T };
      } catch {
        return { ok: false };
      }
    }
    return { ok: false };
  }
}

export async function callGeminiJson<T>(options: GeminiRequestOptions): Promise<GeminiCallResult<T>> {
  const cfg = getGeminiConfiguration(options.apiKeyOverride, options.modelOverride);
  if (!cfg.ok) return cfg;

  const endpoint = `${GEMINI_API_BASE}/${encodeURIComponent(cfg.model)}:generateContent`;
  const timeoutMs = options.timeoutMs ?? 45_000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const fetchFn = options.fetchImpl ?? fetch;

  const generationConfig: Record<string, unknown> = {
    temperature: options.temperature ?? 0.25,
    maxOutputTokens: options.maxOutputTokens ?? 4096,
    responseMimeType: 'application/json'
  };

  if (options.responseSchema) {
    generationConfig.responseSchema = options.responseSchema;
  }

  const requestBody = {
    systemInstruction: {
      parts: [{ text: options.systemInstruction }]
    },
    contents: options.contents,
    generationConfig
  };

  try {
    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': cfg.apiKey
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal
    });

    const payload = await res.json().catch(() => null);

    if (!res.ok) {
      const upstreamMsg = String(payload?.error?.message || '');
      if (res.status === 401 || res.status === 403) {
        return {
          ok: false,
          status: 502,
          code: 'GEMINI_AUTH_ERROR',
          message: 'Server Gemini API credentials were rejected. Verify your GEMINI_API_KEY secret in Supabase.'
        };
      }
      if (res.status === 404) {
        return {
          ok: false,
          status: 502,
          code: 'GEMINI_MODEL_UNAVAILABLE',
          message: `Configured Gemini model (${cfg.model}) is unavailable. Update GEMINI_MODEL secret if needed.`
        };
      }
      if (res.status === 429) {
        return {
          ok: false,
          status: 429,
          code: 'GEMINI_QUOTA_EXCEEDED',
          message: 'AI provider rate limit temporarily reached. Please wait a moment and try again.'
        };
      }
      return {
        ok: false,
        status: 502,
        code: 'GEMINI_UPSTREAM_ERROR',
        message: upstreamMsg ? `AI service error: ${upstreamMsg.slice(0, 180)}` : 'AI service returned an unexpected error.'
      };
    }

    const candidate = payload?.candidates?.[0];
    const finishReason = candidate?.finishReason;
    if (finishReason === 'SAFETY' || finishReason === 'RECITATION') {
      return {
        ok: false,
        status: 422,
        code: 'GEMINI_RESPONSE_BLOCKED',
        message: 'The request could not be answered due to safety filters. Please rephrase your accounting question.'
      };
    }

    const parts = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];
    const rawText = parts
      .map((p: { text?: string }) => (typeof p?.text === 'string' ? p.text : ''))
      .join('')
      .trim();

    if (!rawText) {
      return {
        ok: false,
        status: 502,
        code: 'GEMINI_EMPTY_RESPONSE',
        message: 'Gemini returned an empty response. Please try again.'
      };
    }

    const parsed = extractJsonFromModelText<T>(rawText);
    if (!parsed.ok) {
      return {
        ok: false,
        status: 502,
        code: 'GEMINI_INVALID_JSON',
        message: 'AI returned an unstructured response. Please retry your request.'
      };
    }

    return {
      ok: true,
      data: parsed.data,
      rawText,
      model: cfg.model
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        ok: false,
        status: 504,
        code: 'GEMINI_TIMEOUT',
        message: 'The Gemini AI request timed out. Please retry with a concise question or smaller image.'
      };
    }

    return {
      ok: false,
      status: 502,
      code: 'GEMINI_NETWORK_ERROR',
      message: 'Could not reach the Gemini API service. Please try again shortly.'
    };
  } finally {
    clearTimeout(timer);
  }
}
