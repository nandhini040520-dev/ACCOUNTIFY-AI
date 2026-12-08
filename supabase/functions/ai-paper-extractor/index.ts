/**
 * Accountify AI — Edge Function Entrypoint: ai-paper-extractor
 */

import { authenticateRequest } from '../_shared/auth.ts';
import { createSupabaseUsageStore } from '../_shared/rate-limit.ts';
import { callConfiguredAiJson } from '../_shared/ai-provider.ts';
import { createPaperExtractorHandler } from './handler.ts';

const handler = createPaperExtractorHandler({
  authenticateRequest,
  createSupabaseUsageStore,
  callConfiguredAiJson
});

Deno.serve(handler);
