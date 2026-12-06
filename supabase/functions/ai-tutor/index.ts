/**
 * Accountify AI — Edge Function Entrypoint: ai-tutor
 */

import { authenticateRequest, verifyConversationOwnership } from '../_shared/auth.ts';
import { createSupabaseUsageStore } from '../_shared/rate-limit.ts';
import { callConfiguredAiJson } from '../_shared/ai-provider.ts';
import { createAiTutorHandler } from './handler.ts';

const handler = createAiTutorHandler({
  authenticateRequest,
  verifyConversationOwnership,
  createSupabaseUsageStore,
  callGeminiJson: callConfiguredAiJson
});

Deno.serve(handler);
