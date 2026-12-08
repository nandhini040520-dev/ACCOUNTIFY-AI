/**
 * Accountify AI — Edge Function Entrypoint: ai-exam-evaluator
 */

import { authenticateRequest } from '../_shared/auth.ts';
import { createSupabaseUsageStore } from '../_shared/rate-limit.ts';
import { callConfiguredAiJson } from '../_shared/ai-provider.ts';
import { createExamEvaluatorHandler } from './handler.ts';

const handler = createExamEvaluatorHandler({
  authenticateRequest,
  createSupabaseUsageStore,
  callConfiguredAiJson
});

Deno.serve(handler);
