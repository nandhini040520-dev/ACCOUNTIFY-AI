/**
 * Accountify AI — Node.js Express Backend Entrypoint
 * Start locally with `npm start` or `node server/index.js`
 */

import { getServerConfig, getSafeEnvironmentReport } from './config/env.js';
import { verifySupabaseHealth } from './lib/supabase.js';
import { createApp } from './app.js';

const cfg = getServerConfig();
const app = createApp();

const host = String(process.env.HOST || '0.0.0.0').trim() || '0.0.0.0';
const server = app.listen(cfg.port, host, async () => {
  console.log(`[Accountify AI] Backend Server running at http://${host === '0.0.0.0' ? 'localhost' : host}:${cfg.port} (${cfg.nodeEnv})`);
  const envReport = getSafeEnvironmentReport();
  console.log(
    `[Accountify AI] Env Files Loaded: ${envReport.loadedEnvFiles.length ? envReport.loadedEnvFiles.join(', ') : 'none (using host process env only)'}`
  );
  const health = await verifySupabaseHealth();
  if (health.ok) {
    console.log(`[Accountify AI] Supabase Status: ${health.message}`);
  } else {
    console.warn(`[Accountify AI] Supabase Warning: ${health.message}`);
    if (envReport.missingRequired.length) {
      console.warn(
        `[Accountify AI] Missing/placeholder env variables: ${envReport.missingRequired.join(', ')} (configure in ${envReport.expectedEnvFile} or host environment)`
      );
    }
  }
});

function shutdownGracefully(signal) {
  console.log(`[Accountify AI] Received ${signal}, shutting down HTTP server cleanly...`);
  server.close(() => {
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGTERM', () => shutdownGracefully('SIGTERM'));
process.on('SIGINT', () => shutdownGracefully('SIGINT'));
