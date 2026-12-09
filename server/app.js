/**
 * Accountify AI — Main Express Application Factory
 * Integrates API routes (`/api/*`), security headers, CORS, request size limits,
 * and safe static file serving (blocking server/env/git directories).
 */

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'node:path';
import { createRequire } from 'node:module';
import { getServerConfig } from './config/env.js';
import { createAuthMiddleware } from './middleware/auth.js';
import { createHealthRouter } from './routes/health.js';
import { createAuthRouter } from './routes/auth.js';
import {
  createStudentRouter,
  createLearningRouter,
  createStorageRouter
} from './routes/student.js';
import { createAiRouter } from './routes/ai.js';
import { createExamsRouter } from './routes/exams.js';
import { createAdminRouter } from './routes/admin.js';

const require = createRequire(import.meta.url);

const BLOCKED_STATIC_PREFIXES = [
  '/__blocked',
  '/server',
  '/supabase',
  '/tests',
  '/node_modules',
  '/.git',
  '/.env',
  '/package.json',
  '/package-lock.json',
  '/render.yaml',
  '/railway.json',
  '/vercel.json',
  '/api/index.mjs',
  '/procfile'
];

export function createApp(deps = {}) {
  const cfg = getServerConfig();
  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
  }));

  const vercelOrigins = [
    process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
    process.env.VERCEL_BRANCH_URL && `https://${process.env.VERCEL_BRANCH_URL}`,
    process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  ].filter(Boolean);

  const allowedOrigins = cfg.corsOrigin
    ? [...new Set([...cfg.corsOrigin.split(',').map((o) => o.trim()).filter(Boolean), ...vercelOrigins])]
    : null;

  app.use(cors({
    origin(origin, callback) {
      if (!origin || !allowedOrigins || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not permitted by CORS'));
    },
    credentials: false
  }));

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  const authMiddleware = createAuthMiddleware(deps);

  // API Routers
  app.use('/api', createHealthRouter(deps));
  app.use('/api/auth', createAuthRouter(deps));
  app.use('/api/student', createStudentRouter(authMiddleware));
  app.use('/api/learning', createLearningRouter(authMiddleware));
  app.use('/api/storage', createStorageRouter(authMiddleware));
  app.use('/api/ai', createAiRouter(authMiddleware, deps));
  app.use('/api/exams', createExamsRouter(authMiddleware));
  app.use('/api/admin', createAdminRouter(authMiddleware));

  // Serve prebuilt browser UMD bundle locally so auth never stalls on external CDNs
  let vendorBundlePath = path.join(cfg.rootDir, 'node_modules', '@supabase', 'supabase-js', 'dist', 'umd', 'supabase.js');
  try {
    vendorBundlePath = require.resolve('@supabase/supabase-js/dist/umd/supabase.js');
  } catch (_) {
    // Fallback to repository root node_modules path
  }
  app.get('/vendor/supabase-js.min.js', (_req, res) => {
    res.type('application/javascript');
    res.sendFile(vendorBundlePath);
  });

  // Protect backend & secret files from static HTTP access
  app.use((req, res, next) => {
    const lower = String(req.path || '').toLowerCase();
    if (
      lower.startsWith('/.env') ||
      BLOCKED_STATIC_PREFIXES.some((prefix) => lower === prefix || lower.startsWith(`${prefix}/`))
    ) {
      return res.status(404).json({ ok: false, error: { code: 'NOT_FOUND', message: 'Resource not found.' } });
    }
    return next();
  });

  // Serve public frontend assets & HTML pages cleanly
  app.use(express.static(cfg.rootDir, {
    index: 'index.html',
    extensions: ['html']
  }));

  app.get('/api/*', (_req, res) => {
    res.status(404).json({ ok: false, error: { code: 'ENDPOINT_NOT_FOUND', message: 'API route not found.' } });
  });

  // Global safe error handler (never exposes stack traces or environment keys)
  app.use((err, req, res, _next) => {
    const status = Number(err && err.status) || (err && err.code === 'LIMIT_FILE_SIZE' ? 413 : 500);
    const code = (err && err.code) || 'INTERNAL_SERVER_ERROR';
    const message =
      err && err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the maximum allowed size.'
        : (err && err.message) || 'An unexpected server error occurred.';

    if (req.path.startsWith('/api/')) {
      return res.status(status).json({
        ok: false,
        error: { code, message: status >= 500 ? 'Internal server error processing request.' : message }
      });
    }
    return res.status(status).send(status >= 500 ? 'Server error' : message);
  });

  return app;
}
