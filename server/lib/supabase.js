/**
 * Accountify AI — Centralized Supabase Server Clients & Connectivity Verification
 */

import { createClient } from '@supabase/supabase-js';
import { getServerConfig, getSafeEnvironmentReport } from '../config/env.js';

let anonSingleton = null;
let lastAnonSig = '';
let serviceSingleton = null;
let lastServiceSig = '';

export function createAnonSupabaseClient() {
  const cfg = getServerConfig();
  if (!cfg.hasSupabasePublic) return null;
  const sig = `${cfg.supabaseUrl}|${cfg.supabasePublishableKey}`;
  if (!anonSingleton || lastAnonSig !== sig) {
    anonSingleton = createClient(cfg.supabaseUrl, cfg.supabasePublishableKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
    lastAnonSig = sig;
  }
  return anonSingleton;
}

export function createUserSupabaseClient(accessToken) {
  const cfg = getServerConfig();
  if (!cfg.hasSupabasePublic || !accessToken) return null;
  return createClient(cfg.supabaseUrl, cfg.supabasePublishableKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

export function createServiceSupabaseClient() {
  const cfg = getServerConfig();
  if (!cfg.hasServiceRole) return null;
  const sig = `${cfg.supabaseUrl}|${cfg.supabaseServiceRoleKey}`;
  if (!serviceSingleton || lastServiceSig !== sig) {
    serviceSingleton = createClient(cfg.supabaseUrl, cfg.supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
    lastServiceSig = sig;
  }
  return serviceSingleton;
}

export async function verifySupabaseHealth(deps = {}) {
  const cfg = typeof deps.getConfig === 'function' ? deps.getConfig() : getServerConfig();
  if (!cfg.hasSupabasePublic) {
    const report = getSafeEnvironmentReport();
    return {
      ok: false,
      configured: false,
      schemaReady: false,
      missingKeys: report.missingRequired,
      message: 'Centralized Supabase credentials are not configured in server environment (.env).'
    };
  }

  const client = typeof deps.createAnonClient === 'function'
    ? deps.createAnonClient()
    : createAnonSupabaseClient();
  try {
    const { error: authErr } = await client.auth.getSession();
    if (authErr) {
      return {
        ok: false,
        configured: true,
        schemaReady: false,
        message: `Supabase Auth check failed: ${authErr.message}`
      };
    }

    // Catalog tables intentionally deny anonymous reads; probe with server credentials.
    const serviceClient = typeof deps.createServiceClient === 'function'
      ? deps.createServiceClient()
      : createServiceSupabaseClient();
    const databaseClient = serviceClient || client;
    const { error: dbErr, status: dbStatus } = await databaseClient
      .from('learning_subjects')
      .select('id')
      .limit(1);

    if (dbErr) {
      const msg = String(dbErr.message || '');
      const code = String(dbErr.code || '');
      if (
        !serviceClient &&
        (dbStatus === 401 || dbStatus === 403 || code === '42501' || /permission denied/i.test(msg))
      ) {
        return {
          ok: true,
          configured: true,
          schemaReady: true,
          serviceRoleConfigured: false,
          aiConfigured: cfg.hasGeminiKey || cfg.aiProvider === 'ollama',
          message: 'Connected to Supabase Auth & Database (anonymous access blocked by RLS/grants; set SUPABASE_SERVICE_ROLE_KEY on server for admin operations).'
        };
      }
      if (
        dbStatus === 404 ||
        code === 'PGRST205' ||
        /does not exist|relation|schema cache|could not find the table/i.test(msg)
      ) {
        return {
          ok: true,
          configured: true,
          schemaReady: false,
          serviceRoleConfigured: cfg.hasServiceRole,
          aiConfigured: cfg.hasGeminiKey || cfg.aiProvider === 'ollama',
          message: 'Connected to Supabase Auth, but core tables are missing. Run supabase/schema.sql in Supabase SQL Editor.'
        };
      }
      if (serviceClient && (code === '42501' || /permission denied/i.test(msg))) {
        return {
          ok: false,
          configured: true,
          schemaReady: false,
          serviceRoleConfigured: cfg.hasServiceRole,
          message: 'Supabase database check failed: permission denied for table learning_subjects (verify SUPABASE_SERVICE_ROLE_KEY is your Supabase service_role/secret key, not the publishable anon key).'
        };
      }
      return {
        ok: false,
        configured: true,
        schemaReady: false,
        message: `Supabase database check failed: ${msg || `HTTP ${dbStatus}`}`
      };
    }

    return {
      ok: true,
      configured: true,
      schemaReady: true,
      serviceRoleConfigured: cfg.hasServiceRole,
      aiConfigured: cfg.hasGeminiKey || cfg.aiProvider === 'ollama',
      message: 'Connected to Supabase Auth & PostgreSQL Database.'
    };
  } catch (err) {
    return {
      ok: false,
      configured: true,
      schemaReady: false,
      message: (err && err.message) || 'Network error reaching Supabase.'
    };
  }
}
