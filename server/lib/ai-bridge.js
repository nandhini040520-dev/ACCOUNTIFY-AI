/**
 * Accountify AI — Server-Side AI Handler Bridge
 * Adapts shared Edge Function AI handlers (`ai-tutor`, `ai-accounting-solver`, `ai-question-scanner`,
 * `ai-error-detective`, `ai-practice-evaluator`, `ai-exam-evaluator`, `ai-paper-extractor`)
 * to run securely inside Node.js Express (both local Node and Vercel Serverless) using `process.env.GEMINI_API_KEY`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { getServerConfig } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_DIR = path.resolve(__dirname, '..');
const GENERATED_DIR = path.join(SERVER_DIR, 'generated-ai');
const FUNCTIONS_DIR = path.resolve(SERVER_DIR, '..', 'supabase', 'functions');

let modulesPromise = null;

async function importAiSubmodule(relBase) {
  const compiledPath = path.join(GENERATED_DIR, `${relBase}.mjs`);
  if (fs.existsSync(compiledPath)) {
    return import(pathToFileURL(compiledPath).href);
  }
  const tsPath = path.join(FUNCTIONS_DIR, `${relBase}.ts`);
  return import(pathToFileURL(tsPath).href);
}

async function loadAiModules() {
  if (!modulesPromise) {
    modulesPromise = (async () => {
      const [
        rateLimitMod,
        geminiMod,
        providerMod,
        tutorMod,
        solverMod,
        scannerMod,
        detectiveMod,
        practiceMod,
        examMod,
        paperMod
      ] = await Promise.all([
        importAiSubmodule('_shared/rate-limit'),
        importAiSubmodule('_shared/gemini'),
        importAiSubmodule('_shared/ai-provider'),
        importAiSubmodule('ai-tutor/handler'),
        importAiSubmodule('ai-accounting-solver/handler'),
        importAiSubmodule('ai-question-scanner/handler'),
        importAiSubmodule('ai-error-detective/handler'),
        importAiSubmodule('ai-practice-evaluator/handler'),
        importAiSubmodule('ai-exam-evaluator/handler'),
        importAiSubmodule('ai-paper-extractor/handler')
      ]);

      return {
        createSupabaseUsageStore: rateLimitMod.createSupabaseUsageStore,
        callGeminiJson: geminiMod.callGeminiJson,
        callConfiguredAiJson: providerMod.callConfiguredAiJson,
        createAiTutorHandler: tutorMod.createAiTutorHandler,
        createSolverHandler: solverMod.createSolverHandler,
        createScannerHandler: scannerMod.createScannerHandler,
        createErrorDetectiveHandler: detectiveMod.createErrorDetectiveHandler,
        createPracticeEvaluatorHandler: practiceMod.createPracticeEvaluatorHandler,
        createExamEvaluatorHandler: examMod.createExamEvaluatorHandler,
        createPaperExtractorHandler: paperMod.createPaperExtractorHandler
      };
    })().catch((err) => {
      modulesPromise = null;
      throw err;
    });
  }
  return modulesPromise;
}

function buildServerAiCaller(customCaller) {
  if (customCaller) return customCaller;

  return {
    callGeminiJson: async (options) => {
      const cfg = getServerConfig();
      const mods = await loadAiModules();
      return mods.callGeminiJson({
        ...options,
        apiKeyOverride: options.apiKeyOverride ?? cfg.geminiApiKey,
        modelOverride: options.modelOverride ?? cfg.geminiModel
      });
    },
    callConfiguredAiJson: async (options) => {
      const cfg = getServerConfig();
      const mods = await loadAiModules();
      return mods.callConfiguredAiJson({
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

  const makeExpressAdapter = (factoryKey) => {
    return async (req, res) => {
      if (!req.auth || !req.auth.user) {
        return res.status(401).json({
          ok: false,
          error: { code: 'UNAUTHORIZED', message: 'Authentication required.' }
        });
      }

      const mods = await loadAiModules();
      const storeFactory = deps.createSupabaseUsageStore || mods.createSupabaseUsageStore;
      const factory = mods[factoryKey];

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
    tutor: makeExpressAdapter('createAiTutorHandler'),
    solver: makeExpressAdapter('createSolverHandler'),
    scanner: makeExpressAdapter('createScannerHandler'),
    detective: makeExpressAdapter('createErrorDetectiveHandler'),
    practiceEvaluator: makeExpressAdapter('createPracticeEvaluatorHandler'),
    examEvaluator: makeExpressAdapter('createExamEvaluatorHandler'),
    paperExtractor: makeExpressAdapter('createPaperExtractorHandler')
  };
}
