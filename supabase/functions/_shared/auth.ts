/**
 * Accountify AI — Shared Supabase Authentication & Ownership Verification
 * Security Rules:
 * - Always verify JWT via supabaseUserClient.auth.getUser(token).
 * - Never trust any user_id supplied in the request body.
 * - Validate conversation ownership against auth.uid() before reading or appending.
 */

import { createClient } from 'npm:@supabase/supabase-js@2';

export interface AuthContextResult {
  ok: true;
  user: { id: string; email?: string };
  supabaseUserClient: ReturnType<typeof createClient>;
  serviceClient: ReturnType<typeof createClient> | null;
}

export interface AuthErrorResult {
  ok: false;
  status: number;
  code: string;
  message: string;
}

function getEnv(name: string): string {
  const denoGlobal = (globalThis as { Deno?: { env?: { get(key: string): string | undefined } } }).Deno;
  return (denoGlobal?.env?.get(name) || '').trim();
}

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function authenticateRequest(
  req: Request
): Promise<AuthContextResult | AuthErrorResult> {
  const authHeader = req.headers.get('Authorization') || req.headers.get('authorization') || '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Authentication required. Please sign in to access Accountify AI.'
    };
  }

  const token = authHeader.slice(7).trim();
  if (!token || token.length < 20) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Invalid authentication token. Please sign in again.'
    };
  }

  const supabaseUrl = getEnv('SUPABASE_URL');
  const supabaseAnonKey = getEnv('SUPABASE_ANON_KEY') || getEnv('SUPABASE_PUBLISHABLE_KEY');
  const serviceRoleKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');

  if (!supabaseUrl || !supabaseAnonKey) {
    return {
      ok: false,
      status: 500,
      code: 'SUPABASE_ENV_MISSING',
      message: 'Server Supabase configuration is incomplete.'
    };
  }

  const supabaseUserClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`
      }
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });

  const { data, error } = await supabaseUserClient.auth.getUser(token);
  if (error || !data?.user?.id) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Your session is invalid or expired. Please sign in again.'
    };
  }

  const serviceClient = serviceRoleKey
    ? createClient(supabaseUrl, serviceRoleKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false
        }
      })
    : null;

  return {
    ok: true,
    user: {
      id: data.user.id,
      email: data.user.email
    },
    supabaseUserClient,
    serviceClient
  };
}

export async function verifyConversationOwnership(
  supabaseUserClient: ReturnType<typeof createClient>,
  conversationId: string,
  userId: string
): Promise<{
  ok: true;
  conversation: { id: string; user_id: string; title: string; language: string; subject: string; mode: string };
} | {
  ok: false;
  status: number;
  code: string;
  message: string;
}> {
  if (!UUID_REGEX.test(conversationId)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_CONVERSATION_ID',
      message: 'Invalid conversation identifier.'
    };
  }

  const { data, error } = await supabaseUserClient
    .from('ai_conversations')
    .select('id, user_id, title, language, subject, mode')
    .eq('id', conversationId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      status: 500,
      code: 'CONVERSATION_LOOKUP_FAILED',
      message: 'Unable to verify conversation access.'
    };
  }

  if (!data || data.user_id !== userId) {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN_CONVERSATION',
      message: 'You do not have access to this conversation.'
    };
  }

  return { ok: true, conversation: data };
}
