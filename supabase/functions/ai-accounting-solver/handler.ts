/**
 * Accountify AI — Pure HTTP Handler for `ai-accounting-solver` Edge Function
 */

import { handleCorsPreflight, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { enforceRateLimit, type UsageStoreAdapter } from '../_shared/rate-limit.ts';
import type { GeminiCallResult, GeminiRequestOptions } from '../_shared/gemini.ts';
import {
  buildSolverPrompt,
  SOLVER_CATEGORIES,
  SOLVER_RESPONSE_SCHEMA
} from '../_shared/prompts.ts';
import {
  validateSolverOutput,
  type AccountingTable,
  type SolverResponseShape
} from '../_shared/accounting-validator.ts';

export interface SolverOutput extends SolverResponseShape {
  detectedCategory: string;
  needsClarification: boolean;
  clarificationQuestions: string[];
  questionAnalysis: string;
  givenInformation: string[];
  accountingConcept: string;
  relevantFormula: string;
  stepByStepCalculation: string[];
  properAccountingFormat: AccountingTable | null;
  finalAnswer: string;
  simpleExplanation: string;
}

export interface DbClientLike {
  // deno-lint-ignore no-explicit-any
  from(table: string): any;
}

export interface SolverHandlerDeps {
  authenticateRequest: (req: Request) => Promise<
    | {
        ok: true;
        user: { id: string; email?: string };
        supabaseUserClient: DbClientLike;
        serviceClient: DbClientLike | null;
      }
    | { ok: false; status: number; code: string; message: string }
  >;
  verifyConversationOwnership: (
    client: DbClientLike,
    conversationId: string,
    userId: string
  ) => Promise<
    | {
        ok: true;
        conversation: { id: string; user_id: string; title: string; language: string; subject: string; mode: string };
      }
    | { ok: false; status: number; code: string; message: string }
  >;
  createSupabaseUsageStore: (client: DbClientLike | null) => UsageStoreAdapter | null;
  callGeminiJson: <T>(options: GeminiRequestOptions) => Promise<GeminiCallResult<T>>;
}

const VALID_CATEGORIES = new Set<string>(SOLVER_CATEGORIES);

function formatSolverText(sol: SolverOutput): string {
  const sections = [
    `Topic: ${sol.detectedCategory || 'Accounting Problem'}`,
    `1. Question Analysis:\n${sol.questionAnalysis}`,
    `2. Given Information:\n${(sol.givenInformation || []).map((g) => `- ${g}`).join('\n')}`,
    `3. Accounting Concept:\n${sol.accountingConcept}`,
    `4. Relevant Formula:\n${sol.relevantFormula}`,
    `5. Step-by-Step Calculation:\n${(sol.stepByStepCalculation || []).map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
    `6. Final Answer:\n${sol.finalAnswer}`,
    `7. Explanation:\n${sol.simpleExplanation}`
  ];
  return sections.join('\n\n');
}

export function createSolverHandler(deps: SolverHandlerDeps) {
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
    const rawCategory = String(body.category ?? 'Auto-Detect').trim();
    const category = VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'Auto-Detect';
    const language: 'en' | 'ta' = body.language === 'ta' ? 'ta' : 'en';
    const clarificationReply = String(body.clarificationReply ?? '').trim();
    const source = body.source === 'scanner' ? 'scanner' : 'solver';
    const conversationIdInput = typeof body.conversationId === 'string' ? body.conversationId.trim() : '';
    const saveHistory = body.saveHistory !== false;

    if (!question || question.length < 4) {
      return errorResponse(
        400,
        'INVALID_QUESTION',
        'Please provide a complete accounting question or problem statement.'
      );
    }
    if (question.length > 5000) {
      return errorResponse(400, 'QUESTION_TOO_LONG', 'Problem statement exceeds 5,000 characters.');
    }
    if (clarificationReply.length > 1500) {
      return errorResponse(400, 'CLARIFICATION_TOO_LONG', 'Additional details exceed 1,500 characters.');
    }

    let activeConversationId = '';
    if (conversationIdInput) {
      const owned = await deps.verifyConversationOwnership(
        auth.supabaseUserClient,
        conversationIdInput,
        auth.user.id
      );
      if (!owned.ok) {
        return errorResponse(owned.status, owned.code, owned.message);
      }
      activeConversationId = owned.conversation.id;
    }

    const usageStore = deps.createSupabaseUsageStore(auth.serviceClient ?? auth.supabaseUserClient);
    const rate = await enforceRateLimit({
      userId: auth.user.id,
      requestType: 'ai-accounting-solver',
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

    const fullPromptText = clarificationReply
      ? `Problem:\n${question}\n\nAdditional details provided by student:\n${clarificationReply}`
      : question;

    const geminiRes = await deps.callGeminiJson<SolverOutput>({
      systemInstruction: buildSolverPrompt(language, category),
      contents: [{ role: 'user', parts: [{ text: fullPromptText }] }],
      responseSchema: SOLVER_RESPONSE_SCHEMA,
      temperature: 0.15,
      maxOutputTokens: 6144,
      timeoutMs: 50_000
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

    const solution = geminiRes.data;
    const programmaticVerification = validateSolverOutput(solution);

    if (saveHistory) {
      if (!activeConversationId) {
        const title = `[Solver] ${question.slice(0, 50)}${question.length > 50 ? '...' : ''}`;
        const { data: createdConv } = await auth.supabaseUserClient
          .from('ai_conversations')
          .insert({
            user_id: auth.user.id,
            title,
            language,
            subject: solution.detectedCategory || category,
            mode: source === 'scanner' ? 'scanner' : 'solver'
          })
          .select('id')
          .single();
        if (createdConv?.id) activeConversationId = createdConv.id;
      }

      if (activeConversationId) {
        const formattedText = formatSolverText(solution);
        await auth.supabaseUserClient.from('ai_messages').insert([
          {
            conversation_id: activeConversationId,
            user_id: auth.user.id,
            role: 'user',
            question: fullPromptText,
            response: '',
            language,
            metadata: { category, source, mode: 'solver' }
          },
          {
            conversation_id: activeConversationId,
            user_id: auth.user.id,
            role: 'assistant',
            question: fullPromptText,
            response: formattedText,
            language,
            metadata: {
              mode: 'solver',
              source,
              model: geminiRes.model,
              structured: solution,
              programmaticVerification
            }
          }
        ]);
      }
    }

    return jsonResponse({
      ok: true,
      conversationId: activeConversationId || null,
      language,
      category: solution.detectedCategory || category,
      model: geminiRes.model,
      solution,
      programmaticVerification,
      usage: {
        remainingMinute: rate.remainingMinute,
        remainingDaily: rate.remainingDaily,
        dailyLimit: rate.dailyLimit
      }
    });
  };
}
