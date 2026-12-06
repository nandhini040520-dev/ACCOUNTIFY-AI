/**
 * Accountify AI — Edge Function Entrypoint: ai-question-scanner
 */

import { authenticateRequest } from '../_shared/auth.ts';
import { createSupabaseUsageStore } from '../_shared/rate-limit.ts';
import { callGeminiJson } from '../_shared/gemini.ts';
import { createScannerHandler } from './handler.ts';

const handler = createScannerHandler({
  authenticateRequest,
  createSupabaseUsageStore,
  callGeminiJson
});

Deno.serve(handler);
