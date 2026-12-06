/**
 * Accountify AI — Edge Function Entrypoint: ai-accounting-solver
 */

import { authenticateRequest, verifyConversationOwnership } from '../_shared/auth.ts';
import { createSupabaseUsageStore } from '../_shared/rate-limit.ts';
import { callConfiguredAiJson } from '../_shared/ai-provider.ts';
import { createSolverHandler } from './handler.ts';

const handler = createSolverHandler({
  authenticateRequest,
  verifyConversationOwnership,
  createSupabaseUsageStore,
  callGeminiJson: callConfiguredAiJson
});

Deno.serve(handler);
