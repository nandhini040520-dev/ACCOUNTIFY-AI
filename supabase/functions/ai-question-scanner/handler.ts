/**
 * Accountify AI — Pure HTTP Handler for `ai-question-scanner` Edge Function
 * Strictly extracts OCR text & tables only; never automatically solves unconfirmed text.
 */

import { handleCorsPreflight, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { enforceRateLimit, type UsageStoreAdapter } from '../_shared/rate-limit.ts';
import {
  normalizeBase64AndCheckImage,
  type GeminiCallResult,
  type GeminiRequestOptions
} from '../_shared/gemini.ts';
import { buildScannerPrompt, SCANNER_RESPONSE_SCHEMA } from '../_shared/prompts.ts';

export interface ScannerOutput {
  isAccountingContent: boolean;
  extractedText: string;
  detectedTablesMarkdown: string;
  detectedCategory: string;
  confidence: 'high' | 'medium' | 'low';
  legibilityWarnings: string[];
}

export interface DbClientLike {
  // deno-lint-ignore no-explicit-any
  from(table: string): any;
}

export interface ScannerHandlerDeps {
  authenticateRequest: (req: Request) => Promise<
    | {
        ok: true;
        user: { id: string; email?: string };
        supabaseUserClient: DbClientLike;
        serviceClient: DbClientLike | null;
      }
    | { ok: false; status: number; code: string; message: string }
  >;
  createSupabaseUsageStore: (client: DbClientLike | null) => UsageStoreAdapter | null;
  callGeminiJson: <T>(options: GeminiRequestOptions) => Promise<GeminiCallResult<T>>;
}

export function createScannerHandler(deps: ScannerHandlerDeps) {
  return async (req: Request): Promise<Response> => {
    const preflight = handleCorsPreflight(req);
    if (preflight) return preflight;

    if (req.method !== 'POST') {
      return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST requests are supported.');
    }

    const auth = await deps.authenticateRequest(req);
    if (!auth.ok) {
      return errorResponse(auth.status, auth.code, auth.message);
    }

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return errorResponse(400, 'INVALID_JSON', 'Request body must be valid JSON.');
    }

    const imageBase64 = String(body.imageBase64 ?? '');
    const mimeType = String(body.mimeType ?? '');
    const fileName = String(body.fileName ?? 'question-image').slice(0, 120);
    const language: 'en' | 'ta' = body.language === 'ta' ? 'ta' : 'en';

    const imgCheck = normalizeBase64AndCheckImage(imageBase64, mimeType);
    if (!imgCheck.ok) {
      return errorResponse(imgCheck.status, imgCheck.code, imgCheck.message);
    }

    const usageStore = deps.createSupabaseUsageStore(auth.serviceClient ?? auth.supabaseUserClient);
    const rate = await enforceRateLimit({
      userId: auth.user.id,
      requestType: 'ai-question-scanner',
      language,
      store: usageStore
    });

    if (!rate.allowed) {
      return errorResponse(
        rate.status ?? 429,
        rate.code ?? 'RATE_LIMITED',
        rate.message ?? 'Scanner rate limit reached.',
        {
          retryAfterSeconds: rate.retryAfterSeconds,
          dailyLimit: rate.dailyLimit,
          remainingDaily: rate.remainingDaily
        },
        rate.retryAfterSeconds ? { 'Retry-After': String(rate.retryAfterSeconds) } : {}
      );
    }

    const geminiRes = await deps.callGeminiJson<ScannerOutput>({
      systemInstruction: buildScannerPrompt(),
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Extract the exact accounting question text and any numerical tables from this uploaded image (${fileName}). Do NOT solve it.`
            },
            {
              inlineData: {
                mimeType: imgCheck.normalizedMimeType,
                data: imgCheck.cleanBase64
              }
            }
          ]
        }
      ],
      responseSchema: SCANNER_RESPONSE_SCHEMA,
      temperature: 0.1,
      maxOutputTokens: 3072,
      timeoutMs: 45_000
    });

    if (!geminiRes.ok) {
      if (usageStore && rate.usageId) {
        await usageStore.updateUsageStatus(rate.usageId, 'error');
      }
      return errorResponse(geminiRes.status, geminiRes.code, geminiRes.message);
    }

    if (usageStore && rate.usageId) {
      await usageStore.updateUsageStatus(rate.usageId, 'success');
    }

    const extracted = geminiRes.data;
    return jsonResponse({
      ok: true,
      model: geminiRes.model,
      fileMeta: {
        fileName,
        mimeType: imgCheck.normalizedMimeType,
        byteLength: imgCheck.byteLength
      },
      extraction: {
        isAccountingContent: Boolean(extracted.isAccountingContent),
        extractedText: String(extracted.extractedText || '').trim(),
        detectedTablesMarkdown: String(extracted.detectedTablesMarkdown || '').trim(),
        detectedCategory: String(extracted.detectedCategory || 'Auto-Detect'),
        confidence: extracted.confidence || 'medium',
        legibilityWarnings: Array.isArray(extracted.legibilityWarnings) ? extracted.legibilityWarnings : [],
        confirmed: false
      },
      usage: {
        remainingMinute: rate.remainingMinute,
        remainingDaily: rate.remainingDaily,
        dailyLimit: rate.dailyLimit
      }
    });
  };
}
