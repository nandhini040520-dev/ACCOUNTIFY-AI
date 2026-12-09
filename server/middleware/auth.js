/**
 * Accountify AI — Authentication, Role Authorization & Error Middleware
 * Security rules:
 * - Always verify Supabase JWT via `auth.getUser(token)`.
 * - Derive user identity strictly from verified auth context (never from body).
 * - Enforce `profiles.role === 'admin'` or `user_roles.role === 'admin'` for admin routes.
 */

import {
  createAnonSupabaseClient,
  createUserSupabaseClient,
  createServiceSupabaseClient
} from '../lib/supabase.js';

export function createAuthMiddleware(deps = {}) {
  const getAnon = deps.createAnonSupabaseClient || createAnonSupabaseClient;
  const getUserClient = deps.createUserSupabaseClient || createUserSupabaseClient;
  const getService = deps.createServiceSupabaseClient || createServiceSupabaseClient;

  async function requireAuth(req, res, next) {
    try {
      const authHeader = String(req.headers.authorization || '').trim();
      if (!authHeader.toLowerCase().startsWith('bearer ')) {
        return res.status(401).json({
          ok: false,
          error: { code: 'UNAUTHORIZED', message: 'Authentication required. Please sign in.' }
        });
      }

      const token = authHeader.slice(7).trim();
      if (!token || token.length < 20) {
        return res.status(401).json({
          ok: false,
          error: { code: 'UNAUTHORIZED', message: 'Invalid session token.' }
        });
      }

      const anonClient = getAnon();
      if (!anonClient) {
        return res.status(503).json({
          ok: false,
          error: {
            code: 'SUPABASE_NOT_CONFIGURED',
            message: 'Backend Supabase configuration is incomplete. Contact project administrator.'
          }
        });
      }

      const { data, error } = await anonClient.auth.getUser(token);
      if (error || !data || !data.user || !data.user.id) {
        return res.status(401).json({
          ok: false,
          error: { code: 'UNAUTHORIZED', message: 'Session is invalid or expired. Please sign in again.' }
        });
      }

      const supabaseUser = getUserClient(token);
      const serviceClient = getService();
      const readerClient = serviceClient || supabaseUser;

      let profile = null;
      let userRole = 'student';
      if (readerClient) {
        const { data: profRow } = await readerClient
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .maybeSingle();
        profile = profRow || null;

        const { data: roleRow } = await readerClient
          .from('user_roles')
          .select('role')
          .eq('user_id', data.user.id)
          .maybeSingle();

        if (profile && profile.account_status === 'suspended') {
          return res.status(403).json({
            ok: false,
            error: { code: 'ACCOUNT_SUSPENDED', message: 'Your account has been suspended by an administrator.' }
          });
        }

        if ((profile && profile.role === 'admin') || (roleRow && roleRow.role === 'admin')) {
          userRole = 'admin';
        }
      }

      req.auth = {
        token,
        user: { id: data.user.id, email: data.user.email || '' },
        supabaseUser,
        serviceClient,
        profile,
        role: userRole
      };
      next();
    } catch (err) {
      next(err);
    }
  }

  async function requireAdmin(req, res, next) {
    if (!req.auth || !req.auth.user) {
      return res.status(401).json({
        ok: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required.' }
      });
    }
    if (req.auth.role !== 'admin') {
      return res.status(403).json({
        ok: false,
        error: { code: 'ADMIN_REQUIRED', message: 'Administrator authorization required for this resource.' }
      });
    }
    next();
  }

  return { requireAuth, requireAdmin };
}

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

// Simple per-IP / per-route abuse throttle for unauthenticated auth endpoints
const authBuckets = new Map();
export function rateLimitAuth(maxRequests = 30, windowMs = 60_000) {
  return (req, res, next) => {
    const key = `${req.ip || 'local'}:${req.path}`;
    const now = Date.now();
    const hits = (authBuckets.get(key) || []).filter((ts) => ts > now - windowMs);
    if (hits.length >= maxRequests) {
      return res.status(429).json({
        ok: false,
        error: { code: 'RATE_LIMITED', message: 'Too many authentication requests. Please wait a minute and retry.' }
      });
    }
    hits.push(now);
    authBuckets.set(key, hits);
    next();
  };
}
