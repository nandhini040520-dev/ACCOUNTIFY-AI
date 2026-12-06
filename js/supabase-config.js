/**
 * Accountify AI — Supabase Client Configuration (Phase 2)
 * Uses official @supabase/supabase-js v2 via ES Modules.
 *
 * SECURITY:
 * - Only configure your public SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (anon/publishable key).
 * - NEVER put your Supabase service_role key, secret key, or database password in frontend code.
 */

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

export const SUPABASE_URL = 'YOUR_SUPABASE_URL';
export const SUPABASE_PUBLISHABLE_KEY = 'YOUR_SUPABASE_PUBLISHABLE_KEY';

export const REMEMBER_EMAIL_STORAGE_KEY = 'accountify_remembered_email_v1';
export const LEGACY_PREVIEW_STORAGE_KEY = 'accountify_preview_profile_v1';
export const RUNTIME_CONFIG_STORAGE_KEY = 'accountify_supabase_runtime_v1';
export const EDGE_FUNCTIONS_URL = 'YOUR_EDGE_FUNCTIONS_URL';
export const RUNTIME_EDGE_URL_STORAGE_KEY = 'accountify_edge_functions_url_v1';

let supabaseInstance = null;
let lastInstanceSignature = '';

function isValidSupabaseTuple(url, key) {
  const cleanUrl = String(url || '').trim();
  const cleanKey = String(key || '').trim();
  if (!cleanUrl || !cleanKey) return false;
  if (cleanUrl.includes('YOUR_SUPABASE') || cleanKey.includes('YOUR_SUPABASE')) return false;
  return /^https?:\/\/.+/.test(cleanUrl) && cleanKey.length >= 20;
}

/**
 * Resolves Supabase credentials from file constants first, then optional browser runtime config.
 */
export function getActiveSupabaseConfig() {
  if (isValidSupabaseTuple(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)) {
    return {
      url: String(SUPABASE_URL).trim(),
      key: String(SUPABASE_PUBLISHABLE_KEY).trim(),
      source: 'file'
    };
  }

  try {
    const raw = localStorage.getItem(RUNTIME_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && isValidSupabaseTuple(parsed.url, parsed.key)) {
        return {
          url: String(parsed.url).trim(),
          key: String(parsed.key).trim(),
          source: 'runtime'
        };
      }
    }
  } catch (_) {
    // Ignore storage errors
  }

  return { url: '', key: '', source: 'none' };
}

/**
 * Checks whether valid non-placeholder Supabase credentials are configured.
 */
export function isSupabaseConfigured() {
  return getActiveSupabaseConfig().source !== 'none';
}

/**
 * Saves public Supabase URL and Publishable Key in browser storage for quick setup.
 */
export function saveRuntimeSupabaseConfig(url, key) {
  if (!isValidSupabaseTuple(url, key)) {
    return { ok: false, error: 'Enter a valid https://... Supabase Project URL and Publishable/Anon Key.' };
  }
  try {
    localStorage.setItem(RUNTIME_CONFIG_STORAGE_KEY, JSON.stringify({
      url: String(url).trim(),
      key: String(key).trim()
    }));
    supabaseInstance = null;
    lastInstanceSignature = '';
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err && err.message) || 'Could not save config in browser storage.' };
  }
}

export function clearRuntimeSupabaseConfig() {
  try {
    localStorage.removeItem(RUNTIME_CONFIG_STORAGE_KEY);
  } catch (_) {
    // Ignore storage error
  }
  supabaseInstance = null;
  lastInstanceSignature = '';
}

/**
 * Returns a helpful setup message when Supabase placeholders have not been configured.
 */
export function getConfigurationError() {
  return 'Supabase is not configured yet. Enter your SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY below (or in js/supabase-config.js) to enable student login & database sync.';
}

/**
 * Returns the shared Supabase client instance, or null if not yet configured.
 */
export function getSupabaseClient() {
  const cfg = getActiveSupabaseConfig();
  if (cfg.source === 'none') return null;
  const sig = `${cfg.url}|${cfg.key}`;
  if (!supabaseInstance || lastInstanceSignature !== sig) {
    supabaseInstance = createClient(cfg.url, cfg.key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
    lastInstanceSignature = sig;
  }
  return supabaseInstance;
}

/**
 * Tests live Supabase Auth connectivity and verifies schema.sql deployment.
 */
export async function testSupabaseConnection() {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, message: getConfigurationError() };
  }
  try {
    const { error: authErr } = await supabase.auth.getSession();
    if (authErr) {
      return { ok: false, message: `Auth check failed: ${authErr.message}` };
    }

    const { error: dbErr } = await supabase
      .from('learning_subjects')
      .select('id', { count: 'exact', head: true });

    if (dbErr && /does not exist|relation|schema cache/i.test(String(dbErr.message || ''))) {
      return {
        ok: true,
        schemaMissing: true,
        message: 'Connected to Supabase Auth, but database tables are missing. Run supabase/schema.sql in your Supabase SQL Editor.'
      };
    }

    return {
      ok: true,
      schemaMissing: false,
      message: 'Connected to your Supabase Project (Auth + PostgreSQL Database) successfully!'
    };
  } catch (err) {
    return {
      ok: false,
      message: (err && err.message) || 'Network error contacting Supabase URL.'
    };
  }
}

/**
 * Clears any legacy Phase 1 preview profile data from localStorage.
 */
export function clearLocalAccountifyState() {
  try {
    localStorage.removeItem(LEGACY_PREVIEW_STORAGE_KEY);
  } catch (_) {
    // Ignore restricted storage errors
  }
}

/**
 * Resolves the Supabase Edge Functions base URL:
 * 1) Explicit non-placeholder EDGE_FUNCTIONS_URL constant
 * 2) Optional browser runtime override (e.g. local `supabase functions serve`)
 * 3) Derived automatically from active SUPABASE_URL: <url>/functions/v1
 */
export function getEdgeFunctionsBaseUrl() {
  const staticEdgeUrl = String(EDGE_FUNCTIONS_URL || '').trim();
  if (/^https?:\/\/.+/.test(staticEdgeUrl) && !staticEdgeUrl.includes('YOUR_')) {
    return staticEdgeUrl.replace(/\/+$/, '');
  }

  try {
    const runtimeOverride = localStorage.getItem(RUNTIME_EDGE_URL_STORAGE_KEY);
    if (runtimeOverride && /^https?:\/\/.+/.test(runtimeOverride.trim())) {
      return runtimeOverride.trim().replace(/\/+$/, '');
    }
  } catch (_) {
    // Ignore storage errors
  }

  const cfg = getActiveSupabaseConfig();
  if (!cfg.url) return '';
  return `${cfg.url.replace(/\/+$/, '')}/functions/v1`;
}
