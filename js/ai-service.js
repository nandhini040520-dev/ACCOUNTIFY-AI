/**
 * Accountify AI — Frontend AI Edge Function & Conversation History Service (Phase 3)
 *
 * SECURITY:
 * - Never holds any Gemini API key or Supabase service_role key.
 * - Authenticates every Edge Function call with the user's live Supabase JWT.
 * - Reads/manages student conversations & messages strictly under Supabase RLS.
 */

import {
  ensureSupabaseInitialized,
  getSupabaseClient,
  getActiveSupabaseConfig,
  isSupabaseConfigured,
  isBackendServerAvailable,
  getEdgeFunctionsBaseUrl
} from './supabase-config.js';

export const ALLOWED_SCANNER_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png']);
export const MAX_SCANNER_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Resolves a fresh authenticated access token from the active Supabase session.
 */
async function getFreshSessionToken() {
  await ensureSupabaseInitialized();
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      status: 400,
      code: 'SUPABASE_NOT_CONFIGURED',
      message: 'Supabase is not configured. Configure SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY first.'
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      status: 400,
      code: 'SUPABASE_NOT_CONFIGURED',
      message: 'Supabase client is unavailable.'
    };
  }

  const { data, error } = await supabase.auth.getSession();
  let session = data && data.session;

  if (error || !session || !session.access_token) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Your student session is missing or expired. Please sign in again.'
    };
  }

  // Refresh token if expiring within 60 seconds
  const nowSec = Math.floor(Date.now() / 1000);
  if (session.expires_at && session.expires_at - nowSec < 60) {
    const { data: refreshed, error: refErr } = await supabase.auth.refreshSession();
    if (!refErr && refreshed && refreshed.session && refreshed.session.access_token) {
      session = refreshed.session;
    }
  }

  return {
    ok: true,
    token: session.access_token,
    user: session.user,
    supabase
  };
}

/**
 * Invokes one of the Accountify AI Supabase Edge Functions with timeout & error normalization.
 */
export async function invokeAiEdgeFunction(functionName, payload, options = {}) {
  const authRes = await getFreshSessionToken();
  if (!authRes.ok) {
    return authRes;
  }

  const cfg = getActiveSupabaseConfig();
  const useNodeBackend = isBackendServerAvailable();
  const backendRouteMap = {
    'ai-tutor': '/api/ai/tutor',
    'ai-accounting-solver': '/api/ai/accounting-solver',
    'ai-question-scanner': '/api/ai/question-scanner',
    'ai-error-detective': '/api/ai/error-detective',
    'ai-practice-evaluator': '/api/ai/practice-evaluator',
    'ai-exam-evaluator': '/api/ai/exam-evaluator',
    'ai-paper-extractor': '/api/ai/paper-extractor'
  };
  const baseUrl = getEdgeFunctionsBaseUrl();
  if (!useNodeBackend && (!baseUrl || !cfg.key)) {
    return {
      ok: false,
      status: 400,
      code: 'EDGE_URL_MISSING',
      message: 'Backend AI service URL could not be resolved.'
    };
  }

  const endpoint = useNodeBackend && backendRouteMap[functionName]
    ? backendRouteMap[functionName]
    : `${baseUrl}/${encodeURIComponent(functionName)}`;
  const timeoutMs = Number(options.timeoutMs || 55000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authRes.token}`,
        apikey: cfg.key
      },
      body: JSON.stringify(payload || {}),
      signal: controller.signal
    });

    const json = await response.json().catch(() => null);

    if (!response.ok || !json || json.ok === false) {
      const errObj = (json && json.error) || {};
      const retryAfterHeader = response.headers.get('Retry-After');
      return {
        ok: false,
        status: response.status || 500,
        code: errObj.code || (response.status === 404 ? 'EDGE_FUNCTION_NOT_DEPLOYED' : 'AI_REQUEST_FAILED'),
        message:
          errObj.message ||
          (response.status === 404
            ? `Edge Function "${functionName}" is not deployed yet on your Supabase project.`
            : response.status === 401
              ? 'Unauthorized request. Please sign in again.'
              : `Request failed (HTTP ${response.status}).`),
        retryAfterSeconds:
          errObj.retryAfterSeconds || (retryAfterHeader ? Number(retryAfterHeader) : undefined)
      };
    }

    return json;
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return {
        ok: false,
        status: 504,
        code: 'CLIENT_TIMEOUT',
        message: 'The AI request timed out while waiting for a response. Please try again.'
      };
    }
    return {
      ok: false,
      status: 0,
      code: 'NETWORK_ERROR',
      message:
        'Could not reach Supabase Edge Functions. Check your internet connection and verify the Edge Functions are deployed.'
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetches authenticated student's AI conversations from public.ai_conversations (RLS enforced).
 */
export async function fetchAiConversations(modeFilter = '') {
  const authRes = await getFreshSessionToken();
  if (!authRes.ok) return { ok: false, items: [], error: authRes.message };

  let query = authRes.supabase
    .from('ai_conversations')
    .select('id, title, language, subject, mode, created_at, updated_at')
    .order('updated_at', { ascending: false })
    .limit(40);

  if (modeFilter) {
    query = query.eq('mode', modeFilter);
  }

  const { data, error } = await query;
  if (error) {
    return { ok: false, items: [], error: error.message };
  }
  return { ok: true, items: data || [] };
}

/**
 * Fetches messages for a specific conversation (RLS verifies parent conversation ownership).
 */
export async function fetchConversationMessages(conversationId) {
  if (!conversationId) return { ok: true, items: [] };
  const authRes = await getFreshSessionToken();
  if (!authRes.ok) return { ok: false, items: [], error: authRes.message };

  const { data, error } = await authRes.supabase
    .from('ai_messages')
    .select('id, conversation_id, role, question, response, language, metadata, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  if (error) {
    return { ok: false, items: [], error: error.message };
  }
  return { ok: true, items: data || [] };
}

/**
 * Creates a new conversation owned by the authenticated user.
 */
export async function createAiConversation({
  title = 'New Study Session',
  language = 'en',
  subject = 'General Accountancy',
  mode = 'tutor'
} = {}) {
  const authRes = await getFreshSessionToken();
  if (!authRes.ok) return { ok: false, error: authRes.message };

  const { data, error } = await authRes.supabase
    .from('ai_conversations')
    .insert({
      user_id: authRes.user.id,
      title: String(title || 'New Study Session').slice(0, 120),
      language: language === 'ta' ? 'ta' : 'en',
      subject: String(subject || 'General Accountancy').slice(0, 120),
      mode
    })
    .select('id, title, language, subject, mode, created_at, updated_at')
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, conversation: data };
}

/**
 * Clears all messages in a conversation without deleting the conversation thread itself.
 */
export async function clearConversationMessages(conversationId) {
  if (!conversationId) return { ok: true };
  const authRes = await getFreshSessionToken();
  if (!authRes.ok) return { ok: false, error: authRes.message };

  const { error } = await authRes.supabase
    .from('ai_messages')
    .delete()
    .eq('conversation_id', conversationId);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/**
 * Deletes an entire AI conversation (messages cascade via FK).
 */
export async function deleteAiConversation(conversationId) {
  if (!conversationId) return { ok: true };
  const authRes = await getFreshSessionToken();
  if (!authRes.ok) return { ok: false, error: authRes.message };

  const { error } = await authRes.supabase
    .from('ai_conversations')
    .delete()
    .eq('id', conversationId);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/**
 * Reads today's AI usage count for the authenticated student (read-only via RLS).
 */
export async function fetchTodayAiUsageCount() {
  const authRes = await getFreshSessionToken();
  if (!authRes.ok) return { ok: false, count: 0 };

  const sinceIso = new Date(Date.now() - 86_400_000).toISOString();
  const { count, error } = await authRes.supabase
    .from('ai_usage')
    .select('id', { count: 'exact', head: true })
    .neq('status', 'rate_limited')
    .gte('created_at', sinceIso);

  if (error) return { ok: false, count: 0 };
  return { ok: true, count: Number(count || 0) };
}

/**
 * Validates and converts an uploaded JPG/JPEG/PNG File into base64 + preview Data URL.
 */
export function validateAndReadScannerImage(file) {
  return new Promise((resolve) => {
    if (!file) {
      resolve({ ok: false, message: 'No image file selected.' });
      return;
    }

    const mimeType = String(file.type || '').toLowerCase();
    const fileNameLower = String(file.name || '').toLowerCase();
    const looksLikeJpgOrPng =
      ALLOWED_SCANNER_TYPES.has(mimeType) ||
      (!mimeType && /\.(jpe?g|png)$/i.test(fileNameLower));

    if (!looksLikeJpgOrPng) {
      resolve({
        ok: false,
        message: 'Unsupported file format. Please upload a JPG, JPEG, or PNG image.'
      });
      return;
    }

    if (file.size <= 0) {
      resolve({ ok: false, message: 'The selected image file appears to be empty.' });
      return;
    }

    if (file.size > MAX_SCANNER_IMAGE_BYTES) {
      resolve({
        ok: false,
        message: 'Image file size exceeds 5 MB. Please crop or compress the photo before uploading.'
      });
      return;
    }

    const normalizedMime =
      mimeType === 'image/png' || (!mimeType && fileNameLower.endsWith('.png'))
        ? 'image/png'
        : 'image/jpeg';

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const commaIdx = dataUrl.indexOf(',');
      const base64 = commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : '';
      if (!base64) {
        resolve({ ok: false, message: 'Could not read image contents.' });
        return;
      }
      resolve({
        ok: true,
        fileName: file.name || 'captured-question.jpg',
        mimeType: normalizedMime,
        byteLength: file.size,
        dataUrl,
        base64
      });
    };
    reader.onerror = () => {
      resolve({ ok: false, message: 'Failed to read the selected image file.' });
    };
    reader.readAsDataURL(file);
  });
}

export function formatFileSize(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
