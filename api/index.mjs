/**
 * Accountify AI — Vercel Serverless Entry Point
 * Wraps the unified Express application (`server/app.js`) for Vercel Node functions
 * and restores the original `/api/*` or `/vendor/*` route path from `vercel.json`.
 */

import { createApp } from '../server/app.js';

const app = createApp();

export default function vercelExpressHandler(req, res) {
  const parsed = new URL(req.url || '/', 'http://localhost');
  const forwardedPath = parsed.searchParams.get('__path');
  if (forwardedPath && forwardedPath.startsWith('/')) {
    parsed.searchParams.delete('__path');
    const qs = parsed.searchParams.toString();
    req.url = qs ? `${forwardedPath}?${qs}` : forwardedPath;
  }
  return app(req, res);
}
