/**
 * Accountify AI — Public Health & Safe Runtime Config Endpoints
 * Exposes ONLY public SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY; never leaks secrets.
 */

import express from 'express';
import { getPublicConfig, getSafeEnvironmentReport } from '../config/env.js';
import { verifySupabaseHealth } from '../lib/supabase.js';
import { asyncHandler } from '../middleware/auth.js';

export function createHealthRouter(deps = {}) {
  const router = express.Router();
  const checkHealth = deps.verifySupabaseHealth || verifySupabaseHealth;
  const readPublicCfg = deps.getPublicConfig || getPublicConfig;
  const readSafeReport = deps.getSafeEnvironmentReport || getSafeEnvironmentReport;

  router.get('/live', (_req, res) => {
    res.status(200).json({
      ok: true,
      service: 'accountify-ai-backend',
      uptimeSeconds: Math.round(process.uptime())
    });
  });

  router.get('/health', asyncHandler(async (_req, res) => {
    const status = await checkHealth();
    const configCheck = readSafeReport();
    const troubleshooting = !configCheck.readyForAuth
      ? [
          `Create .env at ${configCheck.expectedEnvFile} (copy from .env.example).`,
          `Configure non-placeholder values for: ${configCheck.missingRequired.join(', ')}.`,
          'Configure SUPABASE_SERVICE_ROLE_KEY and GEMINI_API_KEY (server-side only).',
          'Restart node server/index.js and verify GET /api/health returns HTTP 200.'
        ]
      : [];
    res.status(status.ok ? 200 : 503).json({
      ok: status.ok,
      service: 'accountify-ai-backend',
      timestamp: new Date().toISOString(),
      supabase: status,
      configCheck: {
        ...configCheck,
        ...(troubleshooting.length ? { troubleshooting } : {})
      }
    });
  }));

  router.get('/config/public', asyncHandler(async (_req, res) => {
    const cfg = readPublicCfg();
    const health = await checkHealth();
    const report = readSafeReport();
    res.status(200).json({
      ok: true,
      ...cfg,
      missingKeys: Array.isArray(cfg.missingKeys) ? cfg.missingKeys : report.missingRequired,
      backendHealthy: Boolean(health.ok),
      schemaReady: Boolean(health.schemaReady),
      healthMessage: health.message || ''
    });
  }));

  return router;
}
