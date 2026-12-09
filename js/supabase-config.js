/**
 * Accountify AI — Centralized Supabase Client Configuration
 * Automatically fetches public SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY
 * from the centralized backend endpoint `/api/config/public` (configured in server `.env`),
 * or reads static public constants when hosted purely statically.
 * Loads `@supabase/supabase-js` dynamically (local `/vendor/supabase-js.min.js` first, CDN fallback)
 * so auth form listeners never stall or break on module import.
 *
 * SECURITY:
 * - Only public SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY exist in browser memory.
 * - NEVER put private service role tokens, AI secret keys, or passwords in frontend JS.
 */

const CDN_SUPABASE_ESM_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const LOCAL_SUPABASE_UMD_URL = '/vendor/supabase-js.min.js';

let cachedCreateClient = null;
let sdkLoadPromise = null;

function resolveGlobalCreateClient() {
  if (typeof globalThis !== 'undefined' && globalThis.supabase && typeof globalThis.supabase.createClient === 'function') {
    return globalThis.supabase.createClient;
  }
  if (typeof cachedCreateClient === 'function') return cachedCreateClient;
  return null;
}

function loadClassicScript(src, timeoutMs = 4500) {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve(false);
      return;
    }
    const existing = document.querySelector(`script[data-supabase-sdk="local"]`);
    if (existing) {
      if (resolveGlobalCreateClient()) {
        resolve(true);
        return;
      }
      existing.addEventListener('load', () => resolve(Boolean(resolveGlobalCreateClient())), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.dataset.supabaseSdk = 'local';

    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(ok);
    };

    const timer = setTimeout(() => finish(false), timeoutMs);
    script.addEventListener('load', () => finish(Boolean(resolveGlobalCreateClient())), { once: true });
    script.addEventListener('error', () => finish(false), { once: true });
    (document.head || document.documentElement).appendChild(script);
  });
}

export async function ensureSupabaseSdkLoaded() {
  const existing = resolveGlobalCreateClient();
  if (existing) return existing;
  if (sdkLoadPromise) return sdkLoadPromise;

  sdkLoadPromise = (async () => {
    if (typeof window === 'undefined') return null;

    // 1. Prefer locally hosted UMD bundle from Express server (`/vendor/supabase-js.min.js`)
    if (window.location && /^https?:$/i.test(window.location.protocol)) {
      const loadedLocal = await loadClassicScript(LOCAL_SUPABASE_UMD_URL, 4500);
      if (loadedLocal && resolveGlobalCreateClient()) {
        return resolveGlobalCreateClient();
      }
    }

    // 2. Fallback to ESM CDN for static hosting without Express server
    try {
      const mod = await Promise.race([
        import(CDN_SUPABASE_ESM_URL),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Supabase SDK CDN load timeout')), 6000))
      ]);
      if (mod && typeof mod.createClient === 'function') {
        cachedCreateClient = mod.createClient;
        return cachedCreateClient;
      }
    } catch (_) {
      // Handled gracefully by callers / backend `/api/auth/*` endpoints
    }
    return resolveGlobalCreateClient();
  })();

  return sdkLoadPromise;
}

export const SUPABASE_URL = 'YOUR_SUPABASE_URL';
export const SUPABASE_PUBLISHABLE_KEY = 'YOUR_SUPABASE_PUBLISHABLE_KEY';
export const EDGE_FUNCTIONS_URL = 'YOUR_EDGE_FUNCTIONS_URL';

export const REMEMBER_EMAIL_STORAGE_KEY = 'accountify_remembered_email_v1';
export const LEGACY_PREVIEW_STORAGE_KEY = 'accountify_preview_profile_v1';
export const RUNTIME_EDGE_URL_STORAGE_KEY = 'accountify_edge_functions_url_v1';

let supabaseInstance = null;
let lastInstanceSignature = '';
let serverPublicConfig = null;
let bootstrapPromise = null;
let backendAvailable = false;
let backendStatusInfo = {
  checked: false,
  healthy: false,
  schemaReady: false,
  missingKeys: [],
  message: ''
};

function isValidSupabaseTuple(url, key) {
  const cleanUrl = String(url || '').trim();
  const cleanKey = String(key || '').trim();
  if (!cleanUrl || !cleanKey) return false;
  if (/your[-_]?(project|supabase|publishable|anon|api)|placeholder/i.test(`${cleanUrl} ${cleanKey}`)) {
    return false;
  }
  return /^https?:\/\/.+/.test(cleanUrl) && cleanKey.length >= 25;
}

/**
 * Fetches centralized configuration and startup health from `/api/config/public`.
 * Safe to call repeatedly; caches bootstrap attempt once per session.
 */
export async function ensureSupabaseInitialized(forceRefresh = false) {
  if (!forceRefresh && bootstrapPromise) {
    return bootstrapPromise;
  }

  bootstrapPromise = (async () => {
    const sdkPromise = ensureSupabaseSdkLoaded().catch(() => null);
    try {
      if (typeof fetch !== 'function' || typeof window === 'undefined') {
        await sdkPromise;
        return getActiveSupabaseConfig();
      }
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 7000) : null;
      try {
        const res = await fetch('/api/config/public', {
          cache: 'no-store',
          signal: controller ? controller.signal : undefined
        });
        if (res.ok) {
          const json = await res.json().catch(() => null);
          if (json && json.ok) {
            backendAvailable = true;
            backendStatusInfo = {
              checked: true,
              healthy: Boolean(json.backendHealthy),
              schemaReady: Boolean(json.schemaReady),
              missingKeys: Array.isArray(json.missingKeys) ? json.missingKeys : [],
              message: String(json.healthMessage || '')
            };
            if (json.configured && isValidSupabaseTuple(json.supabaseUrl, json.supabasePublishableKey)) {
              serverPublicConfig = {
                url: String(json.supabaseUrl).trim(),
                key: String(json.supabasePublishableKey).trim()
              };
            } else {
              serverPublicConfig = null;
            }
          }
        }
      } finally {
        if (timer) clearTimeout(timer);
      }
    } catch (_) {
      backendAvailable = false;
    }
    await sdkPromise;
    return getActiveSupabaseConfig();
  })();

  return bootstrapPromise;
}

export function isBackendServerAvailable() {
  return backendAvailable;
}

export function getBackendHealthStatus() {
  return backendStatusInfo;
}

/**
 * Resolves public Supabase credentials from static constants or centralized backend config.
 */
export function getActiveSupabaseConfig() {
  if (isValidSupabaseTuple(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)) {
    return {
      url: String(SUPABASE_URL).trim(),
      key: String(SUPABASE_PUBLISHABLE_KEY).trim(),
      source: 'file'
    };
  }

  if (serverPublicConfig && isValidSupabaseTuple(serverPublicConfig.url, serverPublicConfig.key)) {
    return {
      url: serverPublicConfig.url,
      key: serverPublicConfig.key,
      source: 'server'
    };
  }

  return { url: '', key: '', source: 'none' };
}

export function isSupabaseConfigured() {
  return getActiveSupabaseConfig().source !== 'none';
}

export function getConfigurationError() {
  if (backendStatusInfo.checked && backendStatusInfo.message) {
    const missing = Array.isArray(backendStatusInfo.missingKeys) && backendStatusInfo.missingKeys.length
      ? ` Missing keys: ${backendStatusInfo.missingKeys.join(', ')}.`
      : '';
    return `Service Unavailable: ${backendStatusInfo.message}${missing}`;
  }
  return 'Authentication service is temporarily unavailable. Administrator configuration in server environment (.env) is required.';
}

/**
 * Returns non-sensitive boolean status flags for frontend diagnostics.
 */
export function getSafeFrontendConfigStatus() {
  const cfg = getActiveSupabaseConfig();
  return {
    configured: cfg.source !== 'none',
    source: cfg.source,
    backendAvailable,
    sdkLoaded: Boolean(resolveGlobalCreateClient()),
    missingKeys: Array.isArray(backendStatusInfo.missingKeys) ? [...backendStatusInfo.missingKeys] : []
  };
}

/**
 * Returns the shared Supabase client instance, or null if not configured.
 */
export function getSupabaseClient() {
  const cfg = getActiveSupabaseConfig();
  if (cfg.source === 'none') return null;
  const createClientFn = resolveGlobalCreateClient();
  if (typeof createClientFn !== 'function') return null;
  const sig = `${cfg.url}|${cfg.key}`;
  if (!supabaseInstance || lastInstanceSignature !== sig) {
    supabaseInstance = createClientFn(cfg.url, cfg.key, {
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
 * Verifies backend & Supabase connectivity at application startup.
 */
export async function testSupabaseConnection() {
  await ensureSupabaseInitialized();

  if (backendAvailable && backendStatusInfo.checked) {
    if (!isSupabaseConfigured() || !backendStatusInfo.healthy) {
      return {
        ok: false,
        schemaMissing: false,
        message: backendStatusInfo.message || getConfigurationError()
      };
    }
    return {
      ok: true,
      schemaMissing: !backendStatusInfo.schemaReady,
      message: backendStatusInfo.message || 'Connected to backend and Supabase successfully.'
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, message: getConfigurationError() };
  }

  try {
    const { error: authErr } = await supabase.auth.getSession();
    if (authErr) {
      return { ok: false, message: `Authentication check failed: ${authErr.message}` };
    }

    const { error: dbErr, status: dbStatus } = await supabase
      .from('learning_subjects')
      .select('id')
      .limit(1);

    if (
      dbErr &&
      (dbStatus === 404 ||
        dbErr.code === 'PGRST205' ||
        /does not exist|relation|schema cache|could not find the table/i.test(String(dbErr.message || '')))
    ) {
      return {
        ok: true,
        schemaMissing: true,
        message: 'Connected to Supabase Auth, but core tables are missing. Run supabase/schema.sql.'
      };
    }

    return {
      ok: true,
      schemaMissing: false,
      message: 'Connected to Supabase Auth and PostgreSQL Database.'
    };
  } catch (err) {
    return {
      ok: false,
      message: (err && err.message) || 'Network error contacting authentication server.'
    };
  }
}

export function clearLocalAccountifyState() {
  try {
    localStorage.removeItem(LEGACY_PREVIEW_STORAGE_KEY);
  } catch (_) {
    // Ignore storage restrictions
  }
}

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
