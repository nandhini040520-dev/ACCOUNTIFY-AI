/**
 * Accountify AI — Centralized Server Environment Configuration
 * Loads `.env` and `.env.local` layers cleanly from the project root before
 * any Supabase client or route initializes, without overriding host env vars.
 * Never exposes service_role keys, GEMINI_API_KEY, or admin credentials to clients.
 */

import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_DIR = path.resolve(__dirname, '..');
const ROOT_DIR = path.resolve(__dirname, '../..');

let loadedEnvFiles = [];
let envInitialized = false;

export function loadServerEnvironment(forceReload = false) {
  if (envInitialized && !forceReload) {
    return loadedEnvFiles;
  }

  const runtimeEnv = String(process.env.NODE_ENV || 'development').trim().toLowerCase() || 'development';
  const candidatePaths = [
    path.join(ROOT_DIR, `.env.${runtimeEnv}.local`),
    path.join(ROOT_DIR, '.env.local'),
    path.join(ROOT_DIR, `.env.${runtimeEnv}`),
    path.join(ROOT_DIR, '.env'),
    path.join(SERVER_DIR, '.env')
  ];

  const loaded = [];
  for (const filePath of candidatePaths) {
    if (!fs.existsSync(filePath)) continue;
    dotenv.config({ path: filePath, override: false, quiet: true });
    loaded.push(path.relative(ROOT_DIR, filePath).replace(/\\/g, '/') || '.env');
  }

  loadedEnvFiles = loaded;
  envInitialized = true;
  return loadedEnvFiles;
}

loadServerEnvironment();

function isRealValue(val, placeholderPrefix = 'YOUR_') {
  const clean = String(val || '').trim();
  if (!clean) return false;
  if (clean.includes(placeholderPrefix)) return false;
  if (/your[-_]?(project|supabase|publishable|anon|service|gemini|api)|placeholder|replace[-_]/i.test(clean)) {
    return false;
  }
  return true;
}

function classifyUrlStatus(rawVal) {
  const clean = String(rawVal || '').trim();
  if (!clean) return { available: false, status: 'missing' };
  if (!isRealValue(clean)) return { available: false, status: 'placeholder' };
  if (!/^https?:\/\/.+/.test(clean)) return { available: false, status: 'invalid_format' };
  return { available: true, status: 'configured' };
}

function classifyKeyStatus(rawVal, minLen = 20) {
  const clean = String(rawVal || '').trim();
  if (!clean) return { available: false, status: 'missing' };
  if (!isRealValue(clean)) return { available: false, status: 'placeholder' };
  if (clean.length < minLen) return { available: false, status: 'invalid_format' };
  return { available: true, status: 'configured' };
}

function pickFirstReal(...candidates) {
  for (const val of candidates) {
    const clean = String(val || '').trim();
    if (clean) return clean;
  }
  return '';
}

export function getServerConfig() {
  loadServerEnvironment();

  const port = Number(process.env.PORT || 8080);
  const nodeEnv = String(process.env.NODE_ENV || 'development').trim();
  const corsOrigin = String(process.env.CORS_ORIGIN || '').trim();

  const rawSupabaseUrl = pickFirstReal(
    process.env.SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.VITE_SUPABASE_URL
  ).replace(/\/+$/, '');

  const rawPublishableKey = pickFirstReal(
    process.env.SUPABASE_PUBLISHABLE_KEY,
    process.env.SUPABASE_ANON_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    process.env.VITE_SUPABASE_ANON_KEY
  );

  const rawServiceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const rawGeminiApiKey = String(process.env.GEMINI_API_KEY || '').trim();
  const geminiModel = String(process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim();
  const aiProvider = String(process.env.AI_PROVIDER || 'gemini').trim().toLowerCase();
  const adminEmail = String(process.env.ADMIN_EMAIL || 'nandhu@45gamil.com').trim().toLowerCase();

  const urlCheck = classifyUrlStatus(rawSupabaseUrl);
  const pubCheck = classifyKeyStatus(rawPublishableKey, 20);
  const srvCheck = classifyKeyStatus(rawServiceRoleKey, 20);
  const gemCheck = classifyKeyStatus(rawGeminiApiKey, 16);

  const hasSupabasePublic = urlCheck.available && pubCheck.available;
  const hasServiceRole = hasSupabasePublic && srvCheck.available;
  const hasGeminiKey = gemCheck.available;

  return {
    rootDir: ROOT_DIR,
    expectedEnvFile: path.join(ROOT_DIR, '.env'),
    loadedEnvFiles: [...loadedEnvFiles],
    port: Number.isFinite(port) && port > 0 ? port : 8080,
    nodeEnv,
    corsOrigin,
    supabaseUrl: hasSupabasePublic ? rawSupabaseUrl : '',
    supabasePublishableKey: hasSupabasePublic ? rawPublishableKey : '',
    supabaseServiceRoleKey: hasServiceRole ? rawServiceRoleKey : '',
    geminiApiKey: hasGeminiKey ? rawGeminiApiKey : '',
    geminiModel,
    aiProvider,
    adminEmail,
    hasSupabasePublic,
    hasServiceRole,
    hasGeminiKey,
    _checks: {
      SUPABASE_URL: urlCheck,
      SUPABASE_PUBLISHABLE_KEY: pubCheck,
      SUPABASE_SERVICE_ROLE_KEY: srvCheck,
      GEMINI_API_KEY: gemCheck
    }
  };
}

/**
 * Returns non-sensitive boolean/status diagnostics for required configuration.
 * Never returns credential values, partial tokens, or secret lengths.
 */
export function getSafeEnvironmentReport() {
  const cfg = getServerConfig();
  const missingRequired = ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'].filter(
    (name) => !cfg._checks[name].available
  );

  return {
    expectedEnvFile: cfg.expectedEnvFile,
    loadedEnvFiles: cfg.loadedEnvFiles,
    variables: {
      SUPABASE_URL: cfg._checks.SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY: cfg._checks.SUPABASE_PUBLISHABLE_KEY,
      SUPABASE_SERVICE_ROLE_KEY: cfg._checks.SUPABASE_SERVICE_ROLE_KEY,
      GEMINI_API_KEY: cfg._checks.GEMINI_API_KEY
    },
    missingRequired,
    readyForAuth: cfg.hasSupabasePublic,
    readyForAdminSetup: cfg.hasServiceRole,
    readyForAi: cfg.hasGeminiKey || cfg.aiProvider === 'ollama'
  };
}

export function getPublicConfig() {
  const cfg = getServerConfig();
  const report = getSafeEnvironmentReport();
  return {
    configured: cfg.hasSupabasePublic,
    supabaseUrl: cfg.supabaseUrl,
    supabasePublishableKey: cfg.supabasePublishableKey,
    aiConfigured: cfg.hasGeminiKey || cfg.aiProvider === 'ollama',
    missingKeys: report.missingRequired,
    mode: 'node-express'
  };
}
