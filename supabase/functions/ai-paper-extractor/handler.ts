/**
 * Accountify AI — Pure HTTP Handler for `ai-paper-extractor` Edge Function
 * Admin-only OCR/text question extraction for Previous Year Question Papers.
 * Requires Admin role verification and flags all extracted items for Admin review.
 */

import { handleCorsPreflight, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { enforceRateLimit, type UsageStoreAdapter } from '../_shared/rate-limit.ts';
import { normalizeBase64AndCheckImage } from '../_shared/gemini.ts';
import type { MultiProviderRequestOptions, MultiProviderResult } from '../_shared/ai-provider.ts';
import { buildPaperExtractorPrompt, PAPER_EXTRACTOR_SCHEMA } from '../_shared/prompts.ts';

export interface ExtractedPaperOutput {
  detectedTitle: string;
  extractionWarnings: string[];
  extractedQuestions: Array<{
    unitNumber: number;
    questionType: string;
    marks: number;
    questionText: string;
    confidence: string;
    sectionLabel?: string;
  }>;
}

export interface DbClientLike {
  // deno-lint-ignore no-explicit-any
  from(table: string): any;
}

export interface PaperExtractorDeps {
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
  callConfiguredAiJson: <T>(options: MultiProviderRequestOptions) => Promise<MultiProviderResult<T>>;
}

const VALID_QTYPES = new Set([
  'mcq', 'true_false', 'fill_blank', 'short_answer', 'long_answer',
  'numerical', 'journal_entry', 'ledger', 'financial_statement'
]);

export function sanitizeExtractedQuestions(
  rawItems: ExtractedPaperOutput['extractedQuestions'] | undefined
) {
  const list = Array.isArray(rawItems) ? rawItems : [];
  return list
    .filter((item) => item && String(item.questionText || '').trim().length >= 5)
    .slice(0, 60)
    .map((item) => {
      const normalizedType = String(item.questionType || 'short_answer').toLowerCase().trim();
      const marksNum = Number(item.marks || 5);
      return {
        unit_number: Math.max(1, Math.min(10, Number(item.unitNumber || 1))),
        question_type: VALID_QTYPES.has(normalizedType) ? normalizedType : 'short_answer',
        marks: Number.isFinite(marksNum) ? Math.max(1, Math.min(100, Math.round(marksNum))) : 5,
        question_en: String(item.questionText || '').trim(),
        confidence: String(item.confidence || 'medium'),
        section_label: String(item.sectionLabel || '').trim(),
        requires_admin_review: true,
        is_verified: false,
        source_type: 'ai_generated_review'
      };
    });
}

export function createPaperExtractorHandler(deps: PaperExtractorDeps) {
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

    const dbClient = auth.serviceClient ?? auth.supabaseUserClient;
    const { data: profileRow, error: profileErr } = await dbClient
      .from('profiles')
      .select('role')
      .eq('id', auth.user.id)
      .maybeSingle();

    if (profileErr || profileRow?.role !== 'admin') {
      return errorResponse(
        403,
        'ADMIN_REQUIRED',
        'Only verified administrators can run question paper extraction.'
      );
    }

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return errorResponse(400, 'INVALID_JSON', 'Request body must be valid JSON.');
    }

    const language: 'en' | 'ta' = body.language === 'ta' ? 'ta' : 'en';
    const subjectName = String(body.subjectName ?? 'Accountancy').trim().slice(0, 120);
    const paperId = body.paperId ? String(body.paperId).trim() : '';
    const rawText = String(body.rawText ?? '').trim();
    const imageBase64 = String(body.imageBase64 ?? '').trim();
    const mimeType = String(body.mimeType ?? '').trim();

    if (!rawText && !imageBase64) {
      return errorResponse(
        400,
        'MISSING_PAPER_CONTENT',
        'Provide either extracted paper text or a paper image scan for extraction.'
      );
    }

    const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
    if (rawText) {
      parts.push({ text: `Question Paper Content:\n${rawText.slice(0, 18000)}` });
    }
    if (imageBase64) {
      const imgCheck = normalizeBase64AndCheckImage(imageBase64, mimeType);
      if (!imgCheck.ok) {
        return errorResponse(imgCheck.status, imgCheck.code, imgCheck.message);
      }
      parts.push({
        inlineData: {
          mimeType: imgCheck.mimeType,
          data: imgCheck.base64Data
        }
      });
    }

    const usageStore = deps.createSupabaseUsageStore(dbClient);
    const rate = await enforceRateLimit({
      userId: auth.user.id,
      requestType: 'ai-paper-extractor',
      language,
      store: usageStore
    });

    if (!rate.allowed) {
      return errorResponse(
        rate.status ?? 429,
        rate.code ?? 'RATE_LIMITED',
        rate.message ?? 'Paper extraction rate limit reached.',
        {
          retryAfterSeconds: rate.retryAfterSeconds,
          dailyLimit: rate.dailyLimit,
          remainingDaily: rate.remainingDaily
        },
        rate.retryAfterSeconds ? { 'Retry-After': String(rate.retryAfterSeconds) } : {}
      );
    }

    const aiRes = await deps.callConfiguredAiJson<ExtractedPaperOutput>({
      systemInstruction: buildPaperExtractorPrompt(language, subjectName),
      contents: [{ role: 'user', parts }],
      responseSchema: PAPER_EXTRACTOR_SCHEMA,
      temperature: 0.1
    });

    if (!aiRes.ok) {
      if (rate.usageId && usageStore) {
        await usageStore.updateUsageStatus(rate.usageId, 'error');
      }
      return errorResponse(aiRes.status, aiRes.code, aiRes.message, { provider: aiRes.provider });
    }

    if (rate.usageId && usageStore) {
      await usageStore.updateUsageStatus(rate.usageId, 'success');
    }

    const sanitized = sanitizeExtractedQuestions(aiRes.data.extractedQuestions);

    if (paperId) {
      await dbClient
        .from('exam_papers')
        .update({
          extraction_status: 'pending_review',
          extracted_questions_json: sanitized
        })
        .eq('id', paperId);
    }

    return jsonResponse(
      {
        ok: true,
        paperId: paperId || null,
        provider: aiRes.provider,
        model: aiRes.model,
        requiresAdminReview: true,
        detectedTitle: aiRes.data.detectedTitle || subjectName,
        extractionWarnings: Array.isArray(aiRes.data.extractionWarnings)
          ? aiRes.data.extractionWarnings
          : [],
        extractedQuestions: sanitized
      },
      200
    );
  };
}
