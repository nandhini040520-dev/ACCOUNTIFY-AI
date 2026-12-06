/**
 * Accountify AI — Edge Function Entrypoint: ai-error-detective
 */

import { authenticateRequest } from '../_shared/auth.ts';
import { createSupabaseUsageStore } from '../_shared/rate-limit.ts';
import { callConfiguredAiJson } from '../_shared/ai-provider.ts';
import { createErrorDetectiveHandler } from './handler.ts';

const handler = createErrorDetectiveHandler({
  authenticateRequest,
  createSupabaseUsageStore,
  callGeminiJson: callConfiguredAiJson
});

Deno.serve(handler);
