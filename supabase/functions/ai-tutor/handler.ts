/**
 * Accountify AI — Pure HTTP Handler for `ai-tutor` Edge Function
 */

import { handleCorsPreflight, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { enforceRateLimit, type UsageStoreAdapter } from '../_shared/rate-limit.ts';
import type { GeminiCallResult, GeminiContentTurn, GeminiRequestOptions } from '../_shared/gemini.ts';
import { buildTutorPrompt, TUTOR_RESPONSE_SCHEMA } from '../_shared/prompts.ts';
import { validateAccountingTable, type AccountingTable } from '../_shared/accounting-validator.ts';

export interface TutorModelOutput {
  title: string;
  summary: string;
  explanation: string;
  steps: string[];
  formulasUsed: string[];
  practicalExample: string;
  accountingTable?: AccountingTable | null;
  clarifyingQuestions: string[];
  followUpSuggestions: string[];
  detectedTopic?: string;
}

export interface DbClientLike {
  // deno-lint-ignore no-explicit-any
  from(table: string): any;
}

export interface TutorHandlerDeps {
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

export function formatTutorReadableResponse(ans: TutorModelOutput): string {
  const parts: string[] = [];
  if (ans.title) parts.push(ans.title);
  if (ans.summary) parts.push(ans.summary);
  if (ans.explanation) parts.push(ans.explanation);
  if (Array.isArray(ans.steps) && ans.steps.length) {
    parts.push(ans.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n'));
  }
  if (ans.practicalExample) {
    parts.push(`Example: ${ans.practicalExample}`);
  }
  return parts.join('\n\n').trim();
}

export function createAiTutorHandler(deps: TutorHandlerDeps) {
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
    const language: 'en' | 'ta' = body.language === 'ta' ? 'ta' : 'en';
    const subject = String(body.subject ?? 'General Accountancy').trim().slice(0, 120) || 'General Accountancy';
    const conversationIdInput = typeof body.conversationId === 'string' ? body.conversationId.trim() : '';
    const saveHistory = body.saveHistory !== false;

    if (!question || question.length < 2) {
      return errorResponse(400, 'EMPTY_QUESTION', 'Please enter an accountancy question to ask the AI Tutor.');
    }
    if (question.length > 4000) {
      return errorResponse(400, 'QUESTION_TOO_LONG', 'Question cannot exceed 4,000 characters.');
    }

    let activeConversationId = '';
    let activeConversationTitle = question.slice(0, 60) + (question.length > 60 ? '...' : '');
    const historyTurns: GeminiContentTurn[] = [];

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
      activeConversationTitle = owned.conversation.title;

      const { data: prevRows } = await auth.supabaseUserClient
        .from('ai_messages')
        .select('role, question, response')
        .eq('conversation_id', activeConversationId)
        .eq('user_id', auth.user.id)
        .order('created_at', { ascending: true })
        .limit(12);

      if (Array.isArray(prevRows)) {
        for (const row of prevRows) {
          if (row.role === 'user' && row.question) {
            historyTurns.push({ role: 'user', parts: [{ text: String(row.question) }] });
          } else if (row.role === 'assistant' && row.response) {
            historyTurns.push({ role: 'model', parts: [{ text: String(row.response) }] });
          }
        }
      }
    }

    const usageStore = deps.createSupabaseUsageStore(auth.serviceClient ?? auth.supabaseUserClient);
    const rate = await enforceRateLimit({
      userId: auth.user.id,
      requestType: 'ai-tutor',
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

    const contents: GeminiContentTurn[] = [
      ...historyTurns,
      { role: 'user', parts: [{ text: question }] }
    ];

    const geminiRes = await deps.callGeminiJson<TutorModelOutput>({
      systemInstruction: buildTutorPrompt(language, subject),
      contents,
      responseSchema: TUTOR_RESPONSE_SCHEMA,
      temperature: 0.25,
      maxOutputTokens: 4096,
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

    const answer = geminiRes.data;
    const programmaticVerification = validateAccountingTable(answer.accountingTable);

    if (saveHistory) {
      if (!activeConversationId) {
        const { data: createdConv } = await auth.supabaseUserClient
          .from('ai_conversations')
          .insert({
            user_id: auth.user.id,
            title: activeConversationTitle,
            language,
            subject: answer.detectedTopic || subject,
            mode: 'tutor'
          })
          .select('id, title')
          .single();

        if (createdConv?.id) {
          activeConversationId = createdConv.id;
          activeConversationTitle = createdConv.title;
        }
      } else {
        await auth.supabaseUserClient
          .from('ai_conversations')
          .update({ language })
          .eq('id', activeConversationId)
          .eq('user_id', auth.user.id);
      }

      if (activeConversationId) {
        const readableReply = formatTutorReadableResponse(answer);
        await auth.supabaseUserClient.from('ai_messages').insert([
          {
            conversation_id: activeConversationId,
            user_id: auth.user.id,
            role: 'user',
            question,
            response: '',
            language,
            metadata: { subject, mode: 'tutor' }
          },
          {
            conversation_id: activeConversationId,
            user_id: auth.user.id,
            role: 'assistant',
            question,
            response: readableReply,
            language,
            metadata: {
              mode: 'tutor',
              model: geminiRes.model,
              structured: answer,
              programmaticVerification
            }
          }
        ]);
      }
    }

    return jsonResponse({
      ok: true,
      conversationId: activeConversationId || null,
      conversationTitle: activeConversationTitle,
      language,
      subject: answer.detectedTopic || subject,
      model: geminiRes.model,
      answer,
      programmaticVerification,
      usage: {
        remainingMinute: rate.remainingMinute,
        remainingDaily: rate.remainingDaily,
        dailyLimit: rate.dailyLimit
      }
    });
  };
}
