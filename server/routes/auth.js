/**
 * Accountify AI — Authentication API Routes
 * Handles registration, student login, role-verified admin login, password reset,
 * email confirmation resend, and session validation through Supabase Auth.
 */

import express from 'express';
import {
  createAnonSupabaseClient,
  createUserSupabaseClient,
  createServiceSupabaseClient
} from '../lib/supabase.js';
import { asyncHandler, rateLimitAuth } from '../middleware/auth.js';

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function isStrongPassword(password) {
  const v = String(password || '');
  return v.length >= 8 && /[A-Z]/.test(v) && /[a-z]/.test(v) && /[0-9]/.test(v);
}

function mapAuthErrorMessage(err) {
  const msg = String((err && err.message) || '').toLowerCase();
  if (msg.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please verify your credentials and try again.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Your email address has not been confirmed yet. Please check your inbox and click the verification link.';
  }
  if (msg.includes('user already registered')) {
    return 'An account with this email address already exists. Please sign in or reset your password.';
  }
  if (msg.includes('rate limit') || msg.includes('too many')) {
    return 'Too many requests. Please wait a moment before trying again.';
  }
  return (err && err.message) || 'Authentication request failed.';
}

async function logLoginAudit(client, user, role, userAgent) {
  if (!client || !user || !user.id) return;
  try {
    await client.from('login_history').insert({
      user_id: user.id,
      user_email: String(user.email || '').slice(0, 120),
      role: role || 'student',
      user_agent: String(userAgent || '').slice(0, 200)
    });
    await client
      .from('profiles')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', user.id);
  } catch (_) {
    // Audit logging should not block login if optional schema table differs
  }
}

export function createAuthRouter(deps = {}) {
  const router = express.Router();
  const getAnon = deps.createAnonSupabaseClient || createAnonSupabaseClient;
  const getUserClient = deps.createUserSupabaseClient || createUserSupabaseClient;
  const getService = deps.createServiceSupabaseClient || createServiceSupabaseClient;

  router.use(rateLimitAuth(40, 60_000));

  function ensureAnonOr503(res) {
    const anon = getAnon();
    if (!anon) {
      res.status(503).json({
        ok: false,
        error: {
          code: 'SUPABASE_NOT_CONFIGURED',
          message: 'Authentication service is unavailable until Supabase is configured by an administrator.'
        }
      });
      return null;
    }
    return anon;
  }

  router.post('/register', asyncHandler(async (req, res) => {
    const anon = ensureAnonOr503(res);
    if (!anon) return;

    const body = req.body || {};
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const confirmPassword = String(body.confirmPassword || '');
    const collegeName = String(body.collegeName || '').trim();
    const degree = String(body.degree || '').trim();
    const department = String(body.department || '').trim();
    const academicYear = String(body.academicYear || '').trim();
    const currentSemester = String(body.currentSemester || '').trim();
    const preferredLanguage = body.preferredLanguage === 'ta' ? 'ta' : 'en';
    const emailRedirectTo = body.emailRedirectTo ? String(body.emailRedirectTo) : undefined;

    if (fullName.length < 2) {
      return res.status(400).json({ ok: false, error: { code: 'INVALID_NAME', message: 'Enter your full name (minimum 2 characters).' } });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ ok: false, error: { code: 'INVALID_EMAIL', message: 'Enter a valid email address.' } });
    }
    if (!isStrongPassword(password)) {
      return res.status(400).json({
        ok: false,
        error: { code: 'WEAK_PASSWORD', message: 'Password must be at least 8 characters and include uppercase, lowercase, and a number.' }
      });
    }
    if (confirmPassword && password !== confirmPassword) {
      return res.status(400).json({ ok: false, error: { code: 'PASSWORD_MISMATCH', message: 'Passwords do not match.' } });
    }
    if (collegeName.length < 2 || !degree || department.length < 2 || !academicYear || !currentSemester) {
      return res.status(400).json({
        ok: false,
        error: {
          code: 'MISSING_ACADEMIC_DETAILS',
          message: 'Please provide college name, degree, department, academic year, and current semester.'
        }
      });
    }

    const { data, error } = await anon.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo,
        data: {
          full_name: fullName,
          college_name: collegeName,
          degree,
          department,
          academic_year: academicYear,
          current_semester: currentSemester,
          preferred_language: preferredLanguage
        }
      }
    });

    if (error) {
      return res.status(400).json({
        ok: false,
        error: { code: 'REGISTRATION_FAILED', message: mapAuthErrorMessage(error) }
      });
    }

    // Prevent phantom success when Supabase returns obfuscated existing user with empty identities
    if (data && data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return res.status(409).json({
        ok: false,
        error: {
          code: 'EMAIL_EXISTS',
          message: 'An account with this email already exists. Sign in or reset your password.'
        }
      });
    }

    // Ensure profile exists via service/authenticated client without duplicates
    if (data && data.user && data.user.id) {
      const writer = getService() || (data.session && getUserClient(data.session.access_token));
      if (writer) {
        await writer.from('profiles').upsert({
          id: data.user.id,
          full_name: fullName,
          college_name: collegeName,
          degree,
          department,
          academic_year: academicYear,
          current_semester: currentSemester,
          preferred_language: preferredLanguage,
          role: 'student'
        }, { onConflict: 'id', ignoreDuplicates: false });
      }
    }

    const needsVerification = Boolean(data && data.user && !data.session);
    res.status(201).json({
      ok: true,
      needsEmailVerification: needsVerification,
      session: data ? data.session : null,
      user: data && data.user ? { id: data.user.id, email: data.user.email } : null
    });
  }));

  router.post('/login', asyncHandler(async (req, res) => {
    const anon = ensureAnonOr503(res);
    if (!anon) return;

    const email = String((req.body && req.body.email) || '').trim().toLowerCase();
    const password = String((req.body && req.body.password) || '');

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({
        ok: false,
        error: { code: 'INVALID_INPUT', message: 'Valid email and password are required.' }
      });
    }

    const { data, error } = await anon.auth.signInWithPassword({ email, password });
    if (error || !data || !data.session || !data.user) {
      const rawErr = String((error && error.message) || '').toLowerCase();
      const msg = mapAuthErrorMessage(error);
      const isUnverified = /email not confirmed|not confirmed|not verified/.test(rawErr);
      return res.status(isUnverified ? 403 : 401).json({
        ok: false,
        unverified: isUnverified,
        error: { code: isUnverified ? 'EMAIL_NOT_CONFIRMED' : 'INVALID_CREDENTIALS', message: msg }
      });
    }

    const userClient = getUserClient(data.session.access_token);
    const reader = getService() || userClient;
    const { data: profile } = reader
      ? await reader.from('profiles').select('*').eq('id', data.user.id).maybeSingle()
      : { data: null };
    const { data: roleRow } = reader
      ? await reader.from('user_roles').select('role').eq('user_id', data.user.id).maybeSingle()
      : { data: null };

    if (profile && profile.account_status === 'suspended') {
      if (userClient && userClient.auth) {
        await userClient.auth.signOut().catch(() => {});
      }
      return res.status(403).json({
        ok: false,
        error: { code: 'ACCOUNT_SUSPENDED', message: 'Your student account is currently suspended.' }
      });
    }

    const resolvedRole =
      (profile && profile.role === 'admin') || (roleRow && roleRow.role === 'admin')
        ? 'admin'
        : ((profile && profile.role) || (roleRow && roleRow.role) || 'student');

    await logLoginAudit(reader, data.user, resolvedRole, req.headers['user-agent']);

    res.status(200).json({
      ok: true,
      session: data.session,
      user: { id: data.user.id, email: data.user.email },
      profile: profile || null,
      role: resolvedRole
    });
  }));

  router.post('/admin-login', asyncHandler(async (req, res) => {
    const anon = ensureAnonOr503(res);
    if (!anon) return;

    const email = String((req.body && req.body.email) || '').trim().toLowerCase();
    const password = String((req.body && req.body.password) || '');
    if (!isValidEmail(email) || !password) {
      return res.status(400).json({
        ok: false,
        error: { code: 'INVALID_INPUT', message: 'Administrator email and password are required.' }
      });
    }

    const { data, error } = await anon.auth.signInWithPassword({ email, password });
    if (error || !data || !data.session || !data.user) {
      return res.status(401).json({
        ok: false,
        error: { code: 'INVALID_CREDENTIALS', message: mapAuthErrorMessage(error) }
      });
    }

    const userClient = getUserClient(data.session.access_token);
    const reader = getService() || userClient;

    const { data: profile } = await reader
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();

    const { data: roleRow } = await reader
      .from('user_roles')
      .select('role')
      .eq('user_id', data.user.id)
      .maybeSingle();

    const isAdmin =
      ((profile && profile.role === 'admin') || (roleRow && roleRow.role === 'admin')) &&
      (!profile || profile.account_status !== 'suspended');

    if (!isAdmin) {
      await userClient.auth.signOut().catch(() => {});
      return res.status(403).json({
        ok: false,
        error: {
          code: 'ADMIN_REQUIRED',
          message: 'Access denied. Only authorized administrator accounts may open the Admin Dashboard.'
        }
      });
    }

    await logLoginAudit(reader, data.user, 'admin', req.headers['user-agent']);

    res.status(200).json({
      ok: true,
      session: data.session,
      user: { id: data.user.id, email: data.user.email },
      profile: profile || null
    });
  }));

  router.post('/forgot-password', asyncHandler(async (req, res) => {
    const anon = ensureAnonOr503(res);
    if (!anon) return;

    const email = String((req.body && req.body.email) || '').trim().toLowerCase();
    const redirectTo = req.body && req.body.redirectTo ? String(req.body.redirectTo) : undefined;
    if (!isValidEmail(email)) {
      return res.status(400).json({ ok: false, error: { code: 'INVALID_EMAIL', message: 'Enter a valid registered email.' } });
    }

    const { error } = await anon.auth.resetPasswordForEmail(email, redirectTo ? { redirectTo } : undefined);
    if (error) {
      return res.status(400).json({ ok: false, error: { code: 'RESET_FAILED', message: mapAuthErrorMessage(error) } });
    }
    res.status(200).json({
      ok: true,
      message: 'Password reset instructions sent if the account exists.'
    });
  }));

  router.post('/resend-verification', asyncHandler(async (req, res) => {
    const anon = ensureAnonOr503(res);
    if (!anon) return;

    const email = String((req.body && req.body.email) || '').trim().toLowerCase();
    const emailRedirectTo = req.body && req.body.emailRedirectTo ? String(req.body.emailRedirectTo) : undefined;
    if (!isValidEmail(email)) {
      return res.status(400).json({ ok: false, error: { code: 'INVALID_EMAIL', message: 'Enter a valid email address.' } });
    }

    const { error } = await anon.auth.resend({
      type: 'signup',
      email,
      options: emailRedirectTo ? { emailRedirectTo } : undefined
    });
    if (error) {
      return res.status(400).json({ ok: false, error: { code: 'RESEND_FAILED', message: mapAuthErrorMessage(error) } });
    }
    res.status(200).json({ ok: true, message: 'Verification email resent cleanly.' });
  }));

  return router;
}
