/**
 * Accountify AI — Server-Side AI Handler Bridge
 * Adapts shared Edge Function AI handlers (`ai-tutor`, `ai-accounting-solver`, `ai-question-scanner`,
 * `ai-error-detective`, `ai-practice-evaluator`, `ai-exam-evaluator`, `ai-paper-extractor`)
 * to run securely inside the Node.js Express backend using `process.env.GEMINI_API_KEY`.
 */

import { getServerConfig } from '../config/env.js';
import { createSupabaseUsageStore } from '../../supabase/functions/_shared/rate-limit.ts';
import { callGeminiJson } from '../../supabase/functions/_shared/gemini.ts';
import { callConfiguredAiJson } from '../../supabase/functions/_shared/ai-provider.ts';

import { createAiTutorHandler } from '../../supabase/functions/ai-tutor/handler.ts';
import { createSolverHandler } from '../../supabase/functions/ai-accounting-solver/handler.ts';
import { createScannerHandler } from '../../supabase/functions/ai-question-scanner/handler.ts';
import { createErrorDetectiveHandler } from '../../supabase/functions/ai-error-detective/handler.ts';
import { createPracticeEvaluatorHandler } from '../../supabase/functions/ai-practice-evaluator/handler.ts';
import { createExamEvaluatorHandler } from '../../supabase/functions/ai-exam-evaluator/handler.ts';
import { createPaperExtractorHandler } from '../../supabase/functions/ai-paper-extractor/handler.ts';

function buildServerAiCaller(customCaller) {
  if (customCaller) return customCaller;

  return {
    callGeminiJson: (options) => {
      const cfg = getServerConfig();
      return callGeminiJson({
        ...options,
        apiKeyOverride: options.apiKeyOverride ?? cfg.geminiApiKey,
        modelOverride: options.modelOverride ?? cfg.geminiModel
      });
    },
    callConfiguredAiJson: (options) => {
      const cfg = getServerConfig();
      return callConfiguredAiJson({
        ...options,
        providerOverride: options.providerOverride ?? cfg.aiProvider,
        apiKeyOverride: options.apiKeyOverride ?? cfg.geminiApiKey,
        modelOverride: options.modelOverride ?? cfg.geminiModel,
        providerBaseUrlOverride:
          options.providerBaseUrlOverride ??
          (cfg.aiProvider === 'ollama' ? process.env.OLLAMA_BASE_URL : process.env.OPENAI_COMPATIBLE_BASE_URL),
        providerApiKeyOverride:
          options.providerApiKeyOverride ?? process.env.OPENAI_COMPATIBLE_API_KEY
      });
    }
  };
}

export function createAiRouteHandlers(deps = {}) {
  const aiCaller = buildServerAiCaller(deps.aiCaller);
  const storeFactory = deps.createSupabaseUsageStore || createSupabaseUsageStore;

  const makeExpressAdapter = (factory) => {
    return async (req, res) => {
      if (!req.auth || !req.auth.user) {
        return res.status(401).json({
          ok: false,
          error: { code: 'UNAUTHORIZED', message: 'Authentication required.' }
        });
      }

      const handler = factory({
        authenticateRequest: async () => ({
          ok: true,
          user: req.auth.user,
          supabaseUserClient: req.auth.supabaseUser,
          serviceClient: req.auth.serviceClient
        }),
        createSupabaseUsageStore: storeFactory,
        callGeminiJson: aiCaller.callGeminiJson,
        callConfiguredAiJson: aiCaller.callConfiguredAiJson
      });

      const webReq = new Request(`http://localhost/api/ai${req.path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: req.headers.authorization || ''
        },
        body: JSON.stringify(req.body || {})
      });

      const webRes = await handler(webReq);
      const retryAfter = webRes.headers.get('Retry-After');
      if (retryAfter) res.setHeader('Retry-After', retryAfter);

      const text = await webRes.text();
      try {
        return res.status(webRes.status).json(JSON.parse(text));
      } catch {
        return res.status(webRes.status).send(text);
      }
    };
  };

  return {
    tutor: makeExpressAdapter(createAiTutorHandler),
    solver: makeExpressAdapter(createSolverHandler),
    scanner: makeExpressAdapter(createScannerHandler),
    detective: makeExpressAdapter(createErrorDetectiveHandler),
    practiceEvaluator: makeExpressAdapter(createPracticeEvaluatorHandler),
    examEvaluator: makeExpressAdapter(createExamEvaluatorHandler),
    paperExtractor: makeExpressAdapter(createPaperExtractorHandler)
  };
}
