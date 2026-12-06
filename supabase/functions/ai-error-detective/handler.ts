/**
 * Accountify AI — Pure HTTP Handler for `ai-error-detective` Edge Function
 */

import { handleCorsPreflight, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { enforceRateLimit, type UsageStoreAdapter } from '../_shared/rate-limit.ts';
import type { GeminiCallResult, GeminiRequestOptions } from '../_shared/gemini.ts';
import { buildErrorDetectivePrompt, ERROR_DETECTIVE_RESPONSE_SCHEMA } from '../_shared/prompts.ts';
import { validateAccountingTable, type AccountingTable } from '../_shared/accounting-validator.ts';

export interface DetectedErrorItem {
  area: string;
  errorType: 'arithmetic' | 'debit_credit' | 'journal_entry' | 'conceptual' | 'omission' | 'format';
  studentInput: string;
  explanation: string;
  correction: string;
}

export interface ErrorDetectiveOutput {
  verdict:
    | 'correct'
    | 'alternative_valid_treatment'
    | 'partially_correct'
    | 'incorrect'
    | 'insufficient_info';
  verdictSummary: string;
  debitCreditCheck: string;
  identifiedErrors: DetectedErrorItem[];
  alternativeValidTreatments: string[];
  correctedCalculations: string[];
  correctedTable?: AccountingTable | null;
  correctAnswer: string;
  learningSuggestions: string[];
}

export interface DbClientLike {
  // deno-lint-ignore no-explicit-any
  from(table: string): any;
}

export interface DetectiveHandlerDeps {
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

export function createErrorDetectiveHandler(deps: DetectiveHandlerDeps) {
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

    const question = String(body.question ?? '').trim();
    const studentAnswer = String(body.studentAnswer ?? '').trim();
    const topic = String(body.topic ?? 'Auto-Detect').trim().slice(0, 120) || 'Auto-Detect';
    const language: 'en' | 'ta' = body.language === 'ta' ? 'ta' : 'en';
    const saveHistory = body.saveHistory !== false;

    if (!question || question.length < 4) {
      return errorResponse(
        400,
        'MISSING_QUESTION',
        'Please enter the original accounting question so your answer can be checked accurately.'
      );
    }
    if (!studentAnswer || studentAnswer.length < 1) {
      return errorResponse(
        400,
        'MISSING_STUDENT_ANSWER',
        'Please enter your worked answer or journal entry for Error Detective analysis.'
      );
    }
    if (question.length > 4000 || studentAnswer.length > 6000) {
      return errorResponse(
        400,
        'INPUT_TOO_LONG',
        'Question or submitted answer exceeds maximum length.'
      );
    }

    const usageStore = deps.createSupabaseUsageStore(auth.serviceClient ?? auth.supabaseUserClient);
    const rate = await enforceRateLimit({
      userId: auth.user.id,
      requestType: 'ai-error-detective',
      language,
      store: usageStore
    });

    if (!rate.allowed) {
      return errorResponse(
        rate.status ?? 429,
        rate.code ?? 'RATE_LIMITED',
        rate.message ?? 'Rate limit reached.',
        {
          retryAfterSeconds: rate.retryAfterSeconds,
          dailyLimit: rate.dailyLimit,
          remainingDaily: rate.remainingDaily
        },
        rate.retryAfterSeconds ? { 'Retry-After': String(rate.retryAfterSeconds) } : {}
      );
    }

    const reviewPrompt = [
      `Original Question (${topic}):\n${question}`,
      `Student's Submitted Answer / Calculations:\n${studentAnswer}`
    ].join('\n\n');

    const geminiRes = await deps.callGeminiJson<ErrorDetectiveOutput>({
      systemInstruction: buildErrorDetectivePrompt(language, topic),
      contents: [{ role: 'user', parts: [{ text: reviewPrompt }] }],
      responseSchema: ERROR_DETECTIVE_RESPONSE_SCHEMA,
      temperature: 0.15,
      maxOutputTokens: 5120,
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

    const report = geminiRes.data;
    const programmaticVerification = validateAccountingTable(report.correctedTable);

    let conversationId: string | null = null;
    if (saveHistory) {
      const title = `[Error Check] ${question.slice(0, 46)}${question.length > 46 ? '...' : ''}`;
      const { data: createdConv } = await auth.supabaseUserClient
        .from('ai_conversations')
        .insert({
          user_id: auth.user.id,
          title,
          language,
          subject: topic,
          mode: 'error_detective'
        })
        .select('id')
        .single();

      if (createdConv?.id) {
        conversationId = createdConv.id;
        await auth.supabaseUserClient.from('ai_messages').insert([
          {
            conversation_id: conversationId,
            user_id: auth.user.id,
            role: 'user',
            question: reviewPrompt,
            response: '',
            language,
            metadata: { mode: 'error_detective', topic }
          },
          {
            conversation_id: conversationId,
            user_id: auth.user.id,
            role: 'assistant',
            question: reviewPrompt,
            response: `${report.verdictSummary}\n\nCorrect Answer: ${report.correctAnswer}`,
            language,
            metadata: {
              mode: 'error_detective',
              model: geminiRes.model,
              structured: report,
              programmaticVerification
            }
          }
        ]);
      }
    }

    return jsonResponse({
      ok: true,
      conversationId,
      language,
      topic,
      model: geminiRes.model,
      report,
      programmaticVerification,
      usage: {
        remainingMinute: rate.remainingMinute,
        remainingDaily: rate.remainingDaily,
        dailyLimit: rate.dailyLimit
      }
    });
  };
}
