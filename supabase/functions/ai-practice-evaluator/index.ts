/**
 * Accountify AI — Edge Function Entrypoint: ai-practice-evaluator
 */

import { authenticateRequest } from '../_shared/auth.ts';
import { createSupabaseUsageStore } from '../_shared/rate-limit.ts';
import { callConfiguredAiJson } from '../_shared/ai-provider.ts';
import { createPracticeEvaluatorHandler } from './handler.ts';

const handler = createPracticeEvaluatorHandler({
  authenticateRequest,
  createSupabaseUsageStore,
  callConfiguredAiJson
});

Deno.serve(handler);
