/**
 * Accountify AI — Safe Environment Configuration CLI Check
 * Usage:
 *   npm run check:env
 *   npm run check:env -- --strict
 * Reports variable availability cleanly without ever printing secret values.
 */

import { getSafeEnvironmentReport } from '../config/env.js';

const strictMode = process.argv.includes('--strict');
const report = getSafeEnvironmentReport();

console.log('[Accountify AI] Environment Configuration Diagnostic (Non-Secret)');
console.log(JSON.stringify(report, null, 2));

if (!report.readyForAuth) {
  console.warn('\n[Troubleshooting] Centralized Supabase Auth is NOT configured yet:');
  console.warn(`  1. Copy .env.example to ${report.expectedEnvFile}`);
  console.warn(`  2. Set real non-placeholder values for: ${report.missingRequired.join(', ')}`);
  console.warn('  3. Also configure SUPABASE_SERVICE_ROLE_KEY and GEMINI_API_KEY (server-side only)');
  console.warn('  4. Restart the server (`npm start` or `node server/index.js`) and check GET /api/health');
  if (strictMode) {
    process.exit(1);
  }
}
