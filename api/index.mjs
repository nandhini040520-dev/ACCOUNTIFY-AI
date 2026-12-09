/**
 * Accountify AI — Vercel Serverless Entry Point
 * Wraps the unified Express application (`server/app.js`) for Vercel Node functions.
 */

import { createApp } from '../server/app.js';

const app = createApp();

export default app;
