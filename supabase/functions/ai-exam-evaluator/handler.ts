/**
 * Accountify AI — Pure HTTP Handler for `ai-exam-evaluator` Edge Function
 * Combines deterministic programmatic grading for objective items with multi-provider
 * AI step-marking for numerical/journal/ledger/descriptive exam responses.
 */

import { handleCorsPreflight, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { enforceRateLimit, type UsageStoreAdapter } from '../_shared/rate-limit.ts';
import type { MultiProviderRequestOptions, MultiProviderResult } from '../_shared/ai-provider.ts';
import { buildExamEvaluatorPrompt, EXAM_EVALUATOR_SCHEMA } from '../_shared/prompts.ts';
import { round2 } from '../_shared/accounting-validator.ts';

export const OBJECTIVE_QUESTION_TYPES = new Set(['mcq', 'true_false', 'fill_blank']);

export interface ExamEvalInputItem {
  questionKey: string;
  questionId?: string | null;
  questionType: string;
  unitNumber: number;
  questionText: string;
  studentAnswer: string;
  correctAnswer?: string;
  modelAnswer?: string;
  explanation?: string;
  markingScheme?: unknown[];
  maxMarks: number;
}

export interface AiExamEvalResponse {
  overallRemark: string;
  evaluations: Array<{
    questionKey: string;
    awardedMarks: number;
    usedVerifiedScheme: boolean;
    feedback: string;
    strengths: string[];
    improvements: string[];
    stepBreakdown: Array<{ step: string; maxMarks: number; awardedMarks: number }>;
  }>;
}

export interface DbClientLike {
  // deno-lint-ignore no-explicit-any
  from(table: string): any;
}

export interface ExamEvaluatorDeps {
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

export function normalizeObjectiveText(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[₹,$]/g, '')
    .replace(/\s+/g, ' ');
}

export function gradeObjectiveExamAnswer(
  studentAnswer: string,
  correctAnswer: string,
  maxMarks: number
): { isCorrect: boolean; awardedMarks: number } {
  const safeMax = Math.max(0.5, Number(maxMarks) || 1);
  const studentNorm = normalizeObjectiveText(studentAnswer);
  const correctNorm = normalizeObjectiveText(correctAnswer);
  if (!studentNorm || !correctNorm) {
    return { isCorrect: false, awardedMarks: 0 };
  }
  const exact = studentNorm === correctNorm;
  const numStudent = Number(studentNorm);
  const numCorrect = Number(correctNorm);
  const numericMatch =
    Number.isFinite(numStudent) &&
    Number.isFinite(numCorrect) &&
    Math.abs(numStudent - numCorrect) < 0.01;

  const isCorrect = exact || numericMatch;
  return {
    isCorrect,
    awardedMarks: isCorrect ? round2(safeMax) : 0
  };
}

export function canRevealAnswersNow(revealAnswersAt: string | null | undefined, nowMs = Date.now()): boolean {
  if (!revealAnswersAt) return true;
  const parsed = Date.parse(String(revealAnswersAt));
  if (!Number.isFinite(parsed)) return true;
  return nowMs >= parsed;
}

export function createExamEvaluatorHandler(deps: ExamEvaluatorDeps) {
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

    const language: 'en' | 'ta' = body.language === 'ta' ? 'ta' : 'en';
    const subjectName = String(body.subjectName ?? 'Accountancy').trim().slice(0, 120);
    const attemptId = body.attemptId ? String(body.attemptId).trim() : '';
    const revealAnswersAt = body.revealAnswersAt ? String(body.revealAnswersAt) : null;
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!rawItems.length || rawItems.length > 60) {
      return errorResponse(
        400,
        'INVALID_EXAM_ITEMS',
        'Exam evaluation requires between 1 and 60 question items.'
      );
    }

    const items: ExamEvalInputItem[] = rawItems.map((row, idx) => {
      const r = (row || {}) as Record<string, unknown>;
      return {
        questionKey: String(r.questionKey ?? r.id ?? `q-${idx + 1}`).slice(0, 80),
        questionId: r.questionId ? String(r.questionId) : null,
        questionType: String(r.questionType ?? 'mcq').toLowerCase(),
        unitNumber: Math.max(1, Number(r.unitNumber || 1)),
        questionText: String(r.questionText ?? '').slice(0, 3000),
        studentAnswer: String(r.studentAnswer ?? '').slice(0, 6000),
        correctAnswer: String(r.correctAnswer ?? '').slice(0, 2000),
        modelAnswer: String(r.modelAnswer ?? '').slice(0, 4000),
        explanation: String(r.explanation ?? '').slice(0, 3000),
        markingScheme: Array.isArray(r.markingScheme) ? r.markingScheme : [],
        maxMarks: Math.max(1, Math.min(100, Number(r.maxMarks || 1)))
      };
    });

    const dbClient = auth.serviceClient ?? auth.supabaseUserClient;
    if (attemptId && dbClient) {
      const { data: attemptRow } = await dbClient
        .from('mock_test_attempts')
        .select('id, user_id')
        .eq('id', attemptId)
        .maybeSingle();
      if (attemptRow && attemptRow.user_id !== auth.user.id) {
        return errorResponse(403, 'FORBIDDEN_ATTEMPT', 'You do not own this examination attempt.');
      }
    }

    const objectiveItems = items.filter((item) => OBJECTIVE_QUESTION_TYPES.has(item.questionType));
    const subjectiveItems = items.filter(
      (item) => !OBJECTIVE_QUESTION_TYPES.has(item.questionType) && item.studentAnswer.trim().length > 0
    );
    const blankSubjectiveItems = items.filter(
      (item) => !OBJECTIVE_QUESTION_TYPES.has(item.questionType) && item.studentAnswer.trim().length === 0
    );

    const evaluatedMap = new Map<string, Record<string, unknown>>();

    for (const item of objectiveItems) {
      const graded = gradeObjectiveExamAnswer(item.studentAnswer, item.correctAnswer || '', item.maxMarks);
      evaluatedMap.set(item.questionKey, {
        questionKey: item.questionKey,
        questionId: item.questionId,
        questionType: item.questionType,
        unitNumber: item.unitNumber,
        maxMarks: item.maxMarks,
        marksAwarded: graded.awardedMarks,
        isCorrect: graded.isCorrect,
        evaluationMethod: 'programmatic',
        isAiEstimated: false,
        feedback: graded.isCorrect
          ? language === 'ta'
            ? 'சரியான பதில்.'
            : 'Correct objective answer.'
          : language === 'ta'
          ? 'பதில் விடைக்குறிப்புடன் பொருந்தவில்லை.'
          : 'Answer did not match expected key.',
        strengths: [],
        improvements: [],
        stepBreakdown: []
      });
    }

    for (const item of blankSubjectiveItems) {
      evaluatedMap.set(item.questionKey, {
        questionKey: item.questionKey,
        questionId: item.questionId,
        questionType: item.questionType,
        unitNumber: item.unitNumber,
        maxMarks: item.maxMarks,
        marksAwarded: 0,
        isCorrect: false,
        evaluationMethod: 'programmatic',
        isAiEstimated: false,
        feedback: language === 'ta' ? 'பதில் சமர்ப்பிக்கப்படவில்லை.' : 'No answer submitted.',
        strengths: [],
        improvements: [],
        stepBreakdown: []
      });
    }

    let aiProvider = 'programmatic';
    let aiModel = 'deterministic-grader';
    let aiOverallRemark = language === 'ta'
      ? 'புறவய வினா மதிப்பீடு முடிந்தது.'
      : 'Objective grading complete.';
    let isAiEvaluated = false;

    if (subjectiveItems.length > 0) {
      const usageStore = deps.createSupabaseUsageStore(dbClient);
      const rate = await enforceRateLimit({
        userId: auth.user.id,
        requestType: 'ai-exam-evaluator',
        language,
        store: usageStore
      });

      if (!rate.allowed) {
        return errorResponse(
          rate.status ?? 429,
          rate.code ?? 'RATE_LIMITED',
          rate.message ?? 'Exam evaluation rate limit reached.',
          {
            retryAfterSeconds: rate.retryAfterSeconds,
            dailyLimit: rate.dailyLimit,
            remainingDaily: rate.remainingDaily
          },
          rate.retryAfterSeconds ? { 'Retry-After': String(rate.retryAfterSeconds) } : {}
        );
      }

      const aiPayload = subjectiveItems.map((item) => ({
        questionKey: item.questionKey,
        questionType: item.questionType,
        maxMarks: item.maxMarks,
        questionText: item.questionText,
        studentAnswer: item.studentAnswer,
        verifiedModelAnswer: item.modelAnswer || null,
        verifiedMarkingScheme: item.markingScheme && item.markingScheme.length > 0 ? item.markingScheme : null
      }));

      const aiRes = await deps.callConfiguredAiJson<AiExamEvalResponse>({
        systemInstruction: buildExamEvaluatorPrompt(language, subjectName),
        contents: [
          {
            role: 'user',
            parts: [{ text: `Evaluate these exam responses:\n${JSON.stringify(aiPayload)}` }]
          }
        ],
        responseSchema: EXAM_EVALUATOR_SCHEMA,
        temperature: 0.15
      });

      if (!aiRes.ok) {
        if (rate.usageId && usageStore) {
          await usageStore.updateUsageStatus(rate.usageId, 'error');
        }
        return errorResponse(aiRes.status, aiRes.code, aiRes.message, {
          provider: aiRes.provider
        });
      }

      if (rate.usageId && usageStore) {
        await usageStore.updateUsageStatus(rate.usageId, 'success');
      }

      aiProvider = aiRes.provider;
      aiModel = aiRes.model;
      aiOverallRemark = aiRes.data.overallRemark || '';
      isAiEvaluated = true;

      const aiByKey = new Map(
        (aiRes.data.evaluations || []).map((row) => [String(row.questionKey), row])
      );

      for (const item of subjectiveItems) {
        const evalRow = aiByKey.get(item.questionKey);
        const rawAwarded = Number(evalRow?.awardedMarks ?? 0);
        const clamped = round2(Math.max(0, Math.min(item.maxMarks, rawAwarded)));
        const hasVerifiedScheme =
          Boolean(item.modelAnswer && item.modelAnswer.trim().length > 0) ||
          Boolean(item.markingScheme && item.markingScheme.length > 0);
        const isAiEstimated = !hasVerifiedScheme || !evalRow?.usedVerifiedScheme;

        evaluatedMap.set(item.questionKey, {
          questionKey: item.questionKey,
          questionId: item.questionId,
          questionType: item.questionType,
          unitNumber: item.unitNumber,
          maxMarks: item.maxMarks,
          marksAwarded: clamped,
          isCorrect: clamped >= item.maxMarks * 0.6,
          evaluationMethod: 'ai_step_marking',
          isAiEstimated,
          feedback: evalRow?.feedback || '',
          strengths: Array.isArray(evalRow?.strengths) ? evalRow.strengths : [],
          improvements: Array.isArray(evalRow?.improvements) ? evalRow.improvements : [],
          stepBreakdown: Array.isArray(evalRow?.stepBreakdown) ? evalRow.stepBreakdown : []
        });
      }
    }

    const answersRevealed = canRevealAnswersNow(revealAnswersAt);
    let totalMarks = 0;
    let marksObtained = 0;

    const results = items.map((item) => {
      const graded = evaluatedMap.get(item.questionKey) || {
        questionKey: item.questionKey,
        maxMarks: item.maxMarks,
        marksAwarded: 0,
        isCorrect: false,
        evaluationMethod: 'pending',
        isAiEstimated: false,
        feedback: ''
      };
      totalMarks = round2(totalMarks + item.maxMarks);
      marksObtained = round2(marksObtained + Number(graded.marksAwarded || 0));

      return {
        ...graded,
        correctAnswer: answersRevealed ? item.correctAnswer || '' : null,
        modelAnswer: answersRevealed ? item.modelAnswer || '' : null,
        explanation: answersRevealed ? item.explanation || '' : null
      };
    });

    const percentage = totalMarks > 0 ? round2((marksObtained / totalMarks) * 100) : 0;

    if (attemptId && dbClient) {
      await dbClient
        .from('mock_test_attempts')
        .update({
          status: 'evaluated',
          marks_obtained: marksObtained,
          total_marks: totalMarks,
          percentage,
          is_ai_evaluated: isAiEvaluated,
          evaluation_summary_json: {
            overallRemark: aiOverallRemark,
            provider: aiProvider,
            model: aiModel,
            answersRevealed
          }
        })
        .eq('id', attemptId)
        .eq('user_id', auth.user.id);

      for (const row of results) {
        await dbClient
          .from('mock_test_answers')
          .update({
            marks_awarded: Number(row.marksAwarded || 0),
            is_correct: Boolean(row.isCorrect),
            is_ai_estimated: Boolean(row.isAiEstimated),
            evaluation_method: String(row.evaluationMethod || 'programmatic'),
            evaluation_json: row,
            feedback_en: language === 'en' ? String(row.feedback || '') : '',
            feedback_ta: language === 'ta' ? String(row.feedback || '') : ''
          })
          .eq('attempt_id', attemptId)
          .eq('question_key', String(row.questionKey))
          .eq('user_id', auth.user.id);
      }
    }

    return jsonResponse(
      {
        ok: true,
        attemptId: attemptId || null,
        provider: aiProvider,
        model: aiModel,
        isAiEvaluated,
        answersRevealed,
        revealAnswersAt,
        totalMarks,
        marksObtained,
        percentage,
        overallRemark: aiOverallRemark,
        results
      },
      200
    );
  };
}
