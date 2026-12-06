/**
 * Accountify AI — Pure HTTP Handler for `ai-practice-evaluator` Edge Function
 * Evaluates complete student answers (method, formula, Dr/Cr, steps, calculations, principles, presentation)
 * using configurable step-marking rubrics, programmatic arithmetic checks, and multi-provider routing.
 */

import { handleCorsPreflight, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { enforceRateLimit, type UsageStoreAdapter } from '../_shared/rate-limit.ts';
import type { MultiProviderRequestOptions, MultiProviderResult } from '../_shared/ai-provider.ts';
import { buildPracticeEvaluatorPrompt, PRACTICE_EVALUATOR_SCHEMA } from '../_shared/prompts.ts';
import {
  round2,
  validateAccountingTable,
  type AccountingTable
} from '../_shared/accounting-validator.ts';

export interface MarkingCriterion {
  criterion: string;
  maxMarks: number;
  awardedMarks: number;
  reason: string;
}

export interface PracticeEvaluationOutput {
  evaluationUncertain: boolean;
  uncertaintyReason: string;
  marksObtained: number;
  overallFeedback: string;
  workingStepsPresent: boolean;
  markingBreakdown: MarkingCriterion[];
  correctSteps: string[];
  incorrectSteps: string[];
  missingSteps: string[];
  formulaMistakes: string[];
  calculationErrors: string[];
  conceptualMistakes: string[];
  alternativeValidMethods: string[];
  mistakeAnalysis: string;
  correctSolutionSteps: string[];
  correctTable?: AccountingTable | null;
  correctFinalAnswer: string;
  suggestionsForImprovement: string[];
}

export interface DbClientLike {
  // deno-lint-ignore no-explicit-any
  from(table: string): any;
}

export interface PracticeEvaluatorDeps {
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

/**
 * Enforces deterministic marking consistency:
 * - Clamps awarded marks strictly to [0, maxMarks]
 * - Prevents full marks if working steps are missing or incorrect/missing steps exist
 * - Computes exact percentage
 */
export function reconcilePracticeMarks(
  raw: PracticeEvaluationOutput,
  maxMarks: number
): PracticeEvaluationOutput & { maxMarks: number; percentage: number } {
  const safeMax = Math.max(1, Math.min(100, Number(maxMarks) || 10));

  if (raw.evaluationUncertain) {
    return {
      ...raw,
      maxMarks: safeMax,
      marksObtained: 0,
      percentage: 0
    };
  }

  let breakdown = Array.isArray(raw.markingBreakdown) ? raw.markingBreakdown.map((item) => ({ ...item })) : [];
  let awarded = Number(raw.marksObtained ?? 0);

  if (breakdown.length > 0) {
    const sumBreakdown = round2(
      breakdown.reduce((acc, row) => acc + Math.max(0, Number(row.awardedMarks || 0)), 0)
    );
    if (Math.abs(sumBreakdown - awarded) > 0.25 && sumBreakdown <= safeMax) {
      awarded = sumBreakdown;
    }
  }

  awarded = round2(Math.max(0, Math.min(safeMax, awarded)));

  const hasFlaws =
    raw.workingStepsPresent === false ||
    (Array.isArray(raw.incorrectSteps) && raw.incorrectSteps.length > 0) ||
    (Array.isArray(raw.missingSteps) && raw.missingSteps.length > 0) ||
    (Array.isArray(raw.formulaMistakes) && raw.formulaMistakes.length > 0) ||
    (Array.isArray(raw.calculationErrors) && raw.calculationErrors.length > 0) ||
    (Array.isArray(raw.conceptualMistakes) && raw.conceptualMistakes.length > 0);

  // Never allow 100% full marks when working steps are absent or errors/omissions were flagged
  if (hasFlaws && awarded >= safeMax) {
    const penalty = round2(Math.max(0.5, safeMax * 0.2));
    awarded = round2(Math.max(0, safeMax - penalty));
  }

  const percentage = round2((awarded / safeMax) * 100);
  return {
    ...raw,
    markingBreakdown: breakdown,
    maxMarks: safeMax,
    marksObtained: awarded,
    percentage
  };
}

export function createPracticeEvaluatorHandler(deps: PracticeEvaluatorDeps) {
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

    const subjectId = String(body.subjectId ?? '').trim().slice(0, 80);
    const subjectName = String(body.subjectName ?? subjectId ?? 'General Accountancy').trim().slice(0, 120);
    const chapterName = String(body.chapterName ?? '').trim().slice(0, 160);
    const question = String(body.question ?? '').trim();
    const studentAnswer = String(body.studentAnswer ?? '').trim();
    const language: 'en' | 'ta' = body.language === 'ta' ? 'ta' : 'en';
    const rawMax = Number(body.maxMarks ?? 10);
    const maxMarks = Number.isFinite(rawMax) ? Math.max(1, Math.min(100, Math.round(rawMax))) : 10;
    const saveAttempt = body.saveAttempt !== false;

    if (!question || question.length < 5) {
      return errorResponse(400, 'INVALID_QUESTION', 'Please enter a valid accounting question (minimum 5 characters).');
    }
    if (!studentAnswer || studentAnswer.length < 1) {
      return errorResponse(400, 'MISSING_STUDENT_ANSWER', 'Please enter your answer and working steps before checking.');
    }
    if (question.length > 4000 || studentAnswer.length > 6000) {
      return errorResponse(400, 'INPUT_TOO_LONG', 'Question or student answer exceeds maximum allowed length.');
    }

    const usageStore = deps.createSupabaseUsageStore(auth.serviceClient ?? auth.supabaseUserClient);
    const rate = await enforceRateLimit({
      userId: auth.user.id,
      requestType: 'ai-practice-evaluator',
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

    const evalPrompt = [
      `Subject: ${subjectName}`,
      chapterName ? `Chapter: ${chapterName}` : '',
      `Maximum Marks: ${maxMarks}`,
      `Question:\n${question}`,
      `Student Submitted Answer & Working Steps:\n${studentAnswer}`
    ]
      .filter(Boolean)
      .join('\n\n');

    const aiRes = await deps.callConfiguredAiJson<PracticeEvaluationOutput>({
      systemInstruction: buildPracticeEvaluatorPrompt(language, subjectName, chapterName, maxMarks),
      contents: [{ role: 'user', parts: [{ text: evalPrompt }] }],
      responseSchema: PRACTICE_EVALUATOR_SCHEMA,
      temperature: 0.15,
      maxOutputTokens: 6144,
      timeoutMs: 50_000
    });

    if (!aiRes.ok) {
      if (usageStore && rate.usageId) {
        await usageStore.updateUsageStatus(rate.usageId, 'error');
      }
      return errorResponse(aiRes.status, aiRes.code, aiRes.message);
    }

    if (usageStore && rate.usageId) {
      await usageStore.updateUsageStatus(rate.usageId, 'success');
    }

    const evaluation = reconcilePracticeMarks(aiRes.data, maxMarks);
    const programmaticVerification = validateAccountingTable(evaluation.correctTable);

    let attemptId: string | null = null;
    if (saveAttempt && !evaluation.evaluationUncertain) {
      const { data: saved } = await auth.supabaseUserClient
        .from('practice_attempts')
        .insert({
          user_id: auth.user.id,
          subject_id: subjectId || 'general',
          chapter_name: chapterName,
          question_text: question,
          student_answer: studentAnswer,
          language,
          max_marks: evaluation.maxMarks,
          marks_obtained: evaluation.marksObtained,
          percentage: evaluation.percentage,
          evaluation_json: {
            ...evaluation,
            programmaticVerification
          },
          ai_provider: aiRes.provider,
          ai_model: aiRes.model
        })
        .select('id')
        .single();

      if (saved?.id) attemptId = String(saved.id);
    }

    return jsonResponse({
      ok: true,
      attemptId,
      language,
      provider: aiRes.provider,
      model: aiRes.model,
      evaluation,
      programmaticVerification,
      usage: {
        remainingMinute: rate.remainingMinute,
        remainingDaily: rate.remainingDaily,
        dailyLimit: rate.dailyLimit
      }
    });
  };
}
