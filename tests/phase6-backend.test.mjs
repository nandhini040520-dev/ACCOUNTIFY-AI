/**
 * Accountify AI — Comprehensive Master Backend, Auth, Security & Integration Test Suite
 * Spawns real Express HTTP server (`createApp`) over an ephemeral port and verifies:
 *  1. Clean login/auth HTML (zero Supabase credential input boxes)
 *  2. Centralized `/api/health` and `/api/config/public` (never exposes secrets)
 *  3. Static HTTP blocking of `/server`, `/.env`, `/supabase`, `/tests`, `/package.json`
 *  4. Registration, Login, Email Verification, Invalid Credentials & Admin Role Enforcement
 *  5. Protected routes (401 unauth), Cross-User Storage Blocking (403), Profile Role Escalation Prevention
 *  6. Backend AI Tutor bridge & Missing-Key enforcement
 *  7. SQL `user_roles`, practice evaluation tables, views & `student-documents` Storage RLS
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import { fileURLToPath } from 'node:url';

import { createApp } from '../server/app.js';
import { getServerConfig, getSafeEnvironmentReport } from '../server/config/env.js';

function dispatchApp(app, { method = 'GET', url = '/', headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const socket = new PassThrough();
    socket.remoteAddress = '127.0.0.1';
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = url;
    req.headers = {};
    Object.entries(headers || {}).forEach(([k, v]) => {
      req.headers[k.toLowerCase()] = String(v);
    });

    const rawBody = body === null || body === undefined
      ? ''
      : (typeof body === 'string' ? body : JSON.stringify(body));

    if (rawBody && !req.headers['content-length']) {
      req.headers['content-length'] = String(Buffer.byteLength(rawBody));
    }

    const res = new http.ServerResponse(req);
    const chunks = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), typeof encoding === 'string' ? encoding : 'utf8'));
      const done = typeof encoding === 'function' ? encoding : cb;
      if (typeof done === 'function') process.nextTick(done);
      return true;
    };
    res.end = (chunk, encoding, cb) => {
      if (chunk && typeof chunk !== 'function') {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), typeof encoding === 'string' ? encoding : 'utf8'));
      }
      const text = Buffer.concat(chunks).toString('utf8');
      resolve({
        status: res.statusCode,
        headers: res.getHeaders(),
        text,
        json: async () => JSON.parse(text)
      });
      return origEnd(chunk, encoding, cb);
    };
    res.on('error', reject);

    app(req, res);
    process.nextTick(() => {
      if (rawBody) req.push(Buffer.from(rawBody));
      req.push(null);
    });
  });
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function makeMockSupabaseFactory() {
  const usersByToken = new Map([
    ['student-token-123456789012345', { id: 'stu-uuid-1', email: 'student@college.edu' }],
    ['admin-token-1234567890123456', { id: 'adm-uuid-1', email: 'nandhu@45gmail.com' }]
  ]);

  const profiles = new Map([
    ['stu-uuid-1', { id: 'stu-uuid-1', full_name: 'Karthik', role: 'student', subscription_tier: 'free', account_status: 'active' }],
    ['adm-uuid-1', { id: 'adm-uuid-1', full_name: 'Admin', role: 'admin', subscription_tier: 'free', account_status: 'active' }]
  ]);

  const roles = new Map([
    ['stu-uuid-1', { user_id: 'stu-uuid-1', role: 'student' }],
    ['adm-uuid-1', { user_id: 'adm-uuid-1', role: 'admin' }]
  ]);

  const registeredEmails = new Set(['student@college.edu', 'nandhu@45gmail.com']);
  const lastProfileUpdates = [];

  function makeDbClient(userId) {
    return {
      auth: {
        getSession: async () => ({ data: { session: null }, error: null }),
        signOut: async () => ({ error: null })
      },
      rpc: async (fn) => {
        if (fn === 'admin_get_platform_stats') {
          return { data: { total_students: 1, total_admins: 1 }, error: null };
        }
        return { data: null, error: null };
      },
      storage: {
        from: (bucket) => ({
          createSignedUrl: async (objectPath) => ({
            data: { signedUrl: `https://example.supabase.co/storage/v1/object/sign/${bucket}/${objectPath}?token=mock` },
            error: null
          })
        })
      },
      from(table) {
        let eqCol = '';
        let eqVal = '';
        let pendingUpdate = null;
        let pendingInsert = null;
        const q = {
          select() { return q; },
          eq(c, v) { eqCol = c; eqVal = v; return q; },
          neq() { return q; },
          gte() { return q; },
          order() { return q; },
          limit() { return q; },
          insert(row) { pendingInsert = row; return q; },
          upsert(row) { pendingInsert = row; return q; },
          update(payload) { pendingUpdate = payload; return q; },
          maybeSingle: async () => {
            if (table === 'profiles') return { data: profiles.get(eqVal) || null, error: null };
            if (table === 'user_roles') return { data: roles.get(eqVal) || null, error: null };
            return { data: null, error: null };
          },
          single: async () => {
            if (table === 'profiles' && pendingUpdate) {
              lastProfileUpdates.push({ id: eqVal || userId, updates: pendingUpdate });
              const updated = { ...(profiles.get(eqVal || userId) || {}), ...pendingUpdate };
              profiles.set(eqVal || userId, updated);
              return { data: updated, error: null };
            }
            if (table === 'ai_conversations' && pendingInsert) {
              return { data: { id: '11111111-1111-4111-8111-111111111111', ...pendingInsert }, error: null };
            }
            return { data: { id: 'row-1', ...(pendingInsert || {}) }, error: null };
          },
          then(resolve) {
            if (table === 'learning_subjects') resolve({ count: 14, data: [], error: null });
            else if (table === 'profiles') resolve({ data: [...profiles.values()], error: null });
            else resolve({ data: [], error: null });
          }
        };
        return q;
      }
    };
  }

  const anonClient = {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      getUser: async (token) => {
        const user = usersByToken.get(token);
        if (!user) return { data: { user: null }, error: { message: 'Invalid token' } };
        return { data: { user }, error: null };
      },
      signUp: async ({ email, options }) => {
        if (registeredEmails.has(email)) {
          return { data: { user: { id: 'dup', identities: [] }, session: null }, error: null };
        }
        registeredEmails.add(email);
        const newId = 'new-stu-uuid-1';
        profiles.set(newId, { id: newId, full_name: options?.data?.full_name || '', role: 'student', account_status: 'active' });
        roles.set(newId, { user_id: newId, role: 'student' });
        return { data: { user: { id: newId, email, identities: [{ id: 'id-1' }] }, session: null }, error: null };
      },
      signInWithPassword: async ({ email, password }) => {
        if (email === 'unverified@college.edu') {
          return { data: { user: null, session: null }, error: { message: 'Email not confirmed' } };
        }
        if (email === 'student@college.edu' && password === 'Student@123') {
          return {
            data: {
              user: usersByToken.get('student-token-123456789012345'),
              session: { access_token: 'student-token-123456789012345', refresh_token: 'ref-1' }
            },
            error: null
          };
        }
        if (email === 'nandhu@45gmail.com' && password === 'AdminPass@123') {
          return {
            data: {
              user: usersByToken.get('admin-token-1234567890123456'),
              session: { access_token: 'admin-token-1234567890123456', refresh_token: 'ref-adm' }
            },
            error: null
          };
        }
        return { data: { user: null, session: null }, error: { message: 'Invalid login credentials' } };
      },
      resetPasswordForEmail: async () => ({ error: null }),
      resend: async () => ({ error: null })
    },
    from: makeDbClient(null).from
  };

  return {
    anonClient,
    createAnonSupabaseClient: () => anonClient,
    createUserSupabaseClient: (token) => makeDbClient((usersByToken.get(token) || {}).id),
    createServiceSupabaseClient: () => makeDbClient('service'),
    verifySupabaseHealth: async () => ({
      ok: true,
      configured: true,
      schemaReady: true,
      message: 'Connected to Supabase Auth & PostgreSQL Database.'
    }),
    getPublicConfig: () => ({
      configured: true,
      supabaseUrl: 'https://demo-project.supabase.co',
      supabasePublishableKey: 'pk_test_demo_key_123456789012345',
      aiConfigured: true,
      mode: 'node-express'
    }),
    aiCaller: {
      callGeminiJson: async () => ({
        ok: true,
        model: 'gemini-3.8-flash',
        rawText: '{}',
        data: {
          title: 'Debit vs Credit',
          summary: 'Summary',
          explanation: 'Explanation',
          steps: ['Step 1'],
          formulasUsed: [],
          practicalExample: 'Cash A/c Dr. 1000',
          clarifyingQuestions: [],
          followUpSuggestions: []
        }
      }),
      callConfiguredAiJson: async () => ({
        ok: true,
        provider: 'gemini',
        model: 'gemini-3.8-flash',
        data: {
          title: 'Debit vs Credit',
          summary: 'Summary',
          explanation: 'Explanation',
          steps: ['Step 1'],
          formulasUsed: [],
          practicalExample: 'Cash A/c Dr. 1000',
          clarifyingQuestions: [],
          followUpSuggestions: []
        }
      })
    },
    lastProfileUpdates
  };
}

test('1. Student Login & Auth pages contain ZERO Supabase credential setup inputs', () => {
  ['login.html', 'register.html', 'forgot-password.html', 'reset-password.html', 'admin-login.html'].forEach((file) => {
    const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.equal(html.includes('cfgSupabaseUrl'), false, `${file} must NOT render SUPABASE_URL input`);
    assert.equal(html.includes('cfgSupabaseKey'), false, `${file} must NOT render SUPABASE_PUBLISHABLE_KEY input`);
    assert.equal(html.includes('cfgSaveConnectBtn'), false, `${file} must NOT render Save & Connect button`);
    assert.equal(html.includes('supabaseConfigBanner'), false, `${file} must NOT contain supabaseConfigBanner`);
  });

  const loginHtml = fs.readFileSync(path.join(ROOT, 'login.html'), 'utf8');
  assert.ok(loginHtml.includes('id="loginEmail"'));
  assert.ok(loginHtml.includes('id="loginPassword"'));
  assert.ok(loginHtml.includes('id="rememberMe"'));
  assert.ok(loginHtml.includes('id="loginSubmitBtn"'));
  assert.ok(loginHtml.includes('forgot-password.html'));
  assert.ok(loginHtml.includes('register.html'));
});

test('2. Express Server routes, security headers, static file blocking & public config', async () => {
  const mockDeps = makeMockSupabaseFactory();
  const app = createApp(mockDeps);

  const healthRes = await dispatchApp(app, { url: '/api/health' });
  assert.equal(healthRes.status, 200);
  const healthJson = await healthRes.json();
  assert.equal(healthJson.ok, true);

  const cfgRes = await dispatchApp(app, { url: '/api/config/public' });
  assert.equal(cfgRes.status, 200);
  const cfgText = cfgRes.text;
  const cfgJson = JSON.parse(cfgText);
  assert.equal(cfgJson.configured, true);
  assert.equal(cfgText.includes('SERVICE_ROLE'), false);
  assert.equal(cfgText.includes('GEMINI_API_KEY'), false);

  // Block sensitive directories & files over HTTP
  for (const blockedPath of ['/.env', '/.env.example', '/server/index.js', '/supabase/schema.sql', '/package.json', '/tests/phase6-backend.test.mjs']) {
    const res = await dispatchApp(app, { url: blockedPath });
    assert.equal(res.status, 404, `Sensitive path ${blockedPath} must return 404`);
  }

  // Frontend HTML is served normally
  const loginPage = await dispatchApp(app, { url: '/login.html' });
  assert.equal(loginPage.status, 200);
});

test('3. Registration, Login, Admin Role Enforcement, Escalation Blocking & Storage ACLs', async () => {
  const mockDeps = makeMockSupabaseFactory();
  const app = createApp(mockDeps);

  // Register validation & duplicate blocking
  const weakRes = await dispatchApp(app, {
    method: 'POST',
    url: '/api/auth/register',
    headers: { 'Content-Type': 'application/json' },
    body: {
      fullName: 'Divya', email: 'divya@college.edu', password: 'weak', confirmPassword: 'weak',
      collegeName: 'Presidency College', degree: 'B.Com', department: 'Commerce', academicYear: '2nd Year', currentSemester: 'Semester 3'
    }
  });
  assert.equal(weakRes.status, 400);

  const dupRes = await dispatchApp(app, {
    method: 'POST',
    url: '/api/auth/register',
    headers: { 'Content-Type': 'application/json' },
    body: {
      fullName: 'Existing', email: 'student@college.edu', password: 'Password@123', confirmPassword: 'Password@123',
      collegeName: 'MCC', degree: 'B.Com', department: 'Commerce', academicYear: '2nd Year', currentSemester: 'Semester 3'
    }
  });
  assert.equal(dupRes.status, 409);

  const newRegRes = await dispatchApp(app, {
    method: 'POST',
    url: '/api/auth/register',
    headers: { 'Content-Type': 'application/json' },
    body: {
      fullName: 'Divya R', email: 'divya@college.edu', password: 'Password@123', confirmPassword: 'Password@123',
      collegeName: 'MCC', degree: 'B.Com', department: 'Commerce', academicYear: '2nd Year', currentSemester: 'Semester 3'
    }
  });
  assert.equal(newRegRes.status, 201);

  // Invalid, unverified & valid logins
  const badLogin = await dispatchApp(app, {
    method: 'POST',
    url: '/api/auth/login',
    headers: { 'Content-Type': 'application/json' },
    body: { email: 'student@college.edu', password: 'WrongPassword' }
  });
  assert.equal(badLogin.status, 401);

  const unverifiedLogin = await dispatchApp(app, {
    method: 'POST',
    url: '/api/auth/login',
    headers: { 'Content-Type': 'application/json' },
    body: { email: 'unverified@college.edu', password: 'Password@123' }
  });
  assert.equal(unverifiedLogin.status, 403);
  assert.equal((await unverifiedLogin.json()).unverified, true);

  const okLogin = await dispatchApp(app, {
    method: 'POST',
    url: '/api/auth/login',
    headers: { 'Content-Type': 'application/json' },
    body: { email: 'student@college.edu', password: 'Student@123' }
  });
  assert.equal(okLogin.status, 200);

  // Student blocked from Admin Login & Admin APIs
  const studentAdminTry = await dispatchApp(app, {
    method: 'POST',
    url: '/api/auth/admin-login',
    headers: { 'Content-Type': 'application/json' },
    body: { email: 'student@college.edu', password: 'Student@123' }
  });
  assert.equal(studentAdminTry.status, 403);

  const unauthStats = await dispatchApp(app, { url: '/api/admin/stats' });
  assert.equal(unauthStats.status, 401);

  const studentStats = await dispatchApp(app, {
    url: '/api/admin/stats',
    headers: { Authorization: 'Bearer student-token-123456789012345' }
  });
  assert.equal(studentStats.status, 403);

  const adminStats = await dispatchApp(app, {
    url: '/api/admin/stats',
    headers: { Authorization: 'Bearer admin-token-1234567890123456' }
  });
  assert.equal(adminStats.status, 200);

  // Profile update strips protected role/subscription escalation fields
  const escRes = await dispatchApp(app, {
    method: 'PUT',
    url: '/api/student/profile',
    headers: {
      Authorization: 'Bearer student-token-123456789012345',
      'Content-Type': 'application/json'
    },
    body: {
      full_name: 'Karthik M',
      role: 'admin',
      subscription_tier: 'premium',
      account_status: 'active'
    }
  });
  assert.equal(escRes.status, 200);
  const saved = mockDeps.lastProfileUpdates.at(-1);
  assert.equal(saved.updates.full_name, 'Karthik M');
  assert.equal(saved.updates.role, undefined);
  assert.equal(saved.updates.subscription_tier, undefined);

  // Cross-user student-documents signed URL access denied
  const crossDoc = await dispatchApp(app, {
    method: 'POST',
    url: '/api/storage/signed-url',
    headers: {
      Authorization: 'Bearer student-token-123456789012345',
      'Content-Type': 'application/json'
    },
    body: { bucket: 'student-documents', storagePath: 'other-student-uuid/notes.pdf' }
  });
  assert.equal(crossDoc.status, 403);

  // AI Tutor endpoint requires auth & returns structured output
  const aiRes = await dispatchApp(app, {
    method: 'POST',
    url: '/api/ai/tutor',
    headers: {
      Authorization: 'Bearer student-token-123456789012345',
      'Content-Type': 'application/json'
    },
    body: { question: 'Explain Debit and Credit', subject: 'Financial Accounting', language: 'en' }
  });
  assert.equal(aiRes.status, 200);
  const aiJson = await aiRes.json();
  assert.equal(aiJson.ok, true);

  // Unauthenticated AI Tutor fails cleanly with 401
  const unauthAiRes = await dispatchApp(app, {
    method: 'POST',
    url: '/api/ai/tutor',
    headers: { 'Content-Type': 'application/json' },
    body: { question: 'Explain Debit' }
  });
  assert.equal(unauthAiRes.status, 401);
});

test('4. Phase 6 SQL migration, master schema, user_roles & Secret Hygiene Scan', () => {
  const phase6Sql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/20261208_phase6_master_backend.sql'), 'utf8');
  const fullSql = fs.readFileSync(path.join(ROOT, 'supabase/schema.sql'), 'utf8');

  [
    'user_roles', 'marking_schemes', 'practice_answers', 'answer_evaluations',
    'student_performance', 'CREATE OR REPLACE VIEW public.books',
    'CREATE OR REPLACE VIEW public.question_bank', 'CREATE OR REPLACE VIEW public.bookmarks',
    'student-documents', 'ENABLE ROW LEVEL SECURITY', 'public.is_admin()'
  ].forEach((token) => {
    assert.ok(phase6Sql.includes(token), `Phase 6 SQL missing: ${token}`);
    assert.ok(fullSql.includes(token), `schema.sql missing: ${token}`);
  });

  // Ensure no frontend file leaks sensitive keys or hardcoded admin credentials
  const jsFiles = fs.readdirSync(path.join(ROOT, 'js')).map((f) => path.join(ROOT, 'js', f));
  const htmlFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html')).map((f) => path.join(ROOT, f));

  [...jsFiles, ...htmlFiles].forEach((file) => {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(/SUPABASE_SERVICE_ROLE_KEY/i.test(content), false, `Secret env reference in frontend file ${file}`);
    assert.equal(/AIza[0-9A-Za-z\-_]{30,}/.test(content), false, `API key pattern in ${file}`);
    assert.equal(content.includes('nandhu@45gmail.com'), false, `Hardcoded admin email in frontend file ${file}`);
  });

  // Ensure lowercase placeholder templates are safely rejected
  const savedKeys = [
    'SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL', 'VITE_SUPABASE_URL',
    'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_ANON_KEY',
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'VITE_SUPABASE_PUBLISHABLE_KEY', 'VITE_SUPABASE_ANON_KEY'
  ];
  const prevVals = Object.fromEntries(savedKeys.map((k) => [k, process.env[k]]));
  try {
    savedKeys.forEach((k) => delete process.env[k]);
    process.env.SUPABASE_URL = 'https://your-project.supabase.co';
    process.env.SUPABASE_PUBLISHABLE_KEY = 'your-publishable-key';
    const cfgCheck = getServerConfig();
    assert.equal(cfgCheck.hasSupabasePublic, false);
  } finally {
    savedKeys.forEach((k) => {
      if (prevVals[k] !== undefined) process.env[k] = prevVals[k];
      else delete process.env[k];
    });
  }
});

test('5. Local Supabase SDK vendor route & Synchronous Sign In Flow (validation, loading reset, role redirect)', async () => {
  const supabaseCfgSrc = fs.readFileSync(path.join(ROOT, 'js/supabase-config.js'), 'utf8');
  assert.equal(/^import\s+\{[^}]*\}\s+from\s+['"]https:\/\/cdn\.jsdelivr\.net/m.test(supabaseCfgSrc), false,
    'supabase-config.js must NOT use blocking top-level CDN ESM imports');

  const mockDeps = makeMockSupabaseFactory();
  const app = createApp(mockDeps);

  // Verify /vendor/supabase-js.min.js loads locally while /node_modules remains blocked
  const vendorRes = await dispatchApp(app, { url: '/vendor/supabase-js.min.js' });
  assert.equal(vendorRes.status, 200);
  const blockedNm = await dispatchApp(app, { url: '/node_modules/@supabase/supabase-js/dist/umd/supabase.js' });
  assert.equal(blockedNm.status, 404);

  // Verify /api/auth/login returns verified role cleanly
  const studentLogin = await dispatchApp(app, {
    method: 'POST',
    url: '/api/auth/login',
    headers: { 'Content-Type': 'application/json' },
    body: { email: 'student@college.edu', password: 'Student@123' }
  });
  assert.equal(studentLogin.status, 200);
  assert.equal((await studentLogin.json()).role, 'student');

  const adminLogin = await dispatchApp(app, {
    method: 'POST',
    url: '/api/auth/login',
    headers: { 'Content-Type': 'application/json' },
    body: { email: 'nandhu@45gmail.com', password: 'AdminPass@123' }
  });
  assert.equal(adminLogin.status, 200);
  assert.equal((await adminLogin.json()).role, 'admin');

  // Exercise actual frontend js/auth.js + js/supabase-config.js through in-memory Express dispatchApp
  const prevDescriptors = {};
  for (const k of ['window', 'document', 'localStorage', 'fetch', 'supabase']) {
    prevDescriptors[k] = Object.getOwnPropertyDescriptor(globalThis, k);
  }
  function setGlobal(k, val) {
    Object.defineProperty(globalThis, k, { configurable: true, writable: true, value: val });
  }

  try {
    function makeEl(id, tag = 'div') {
      const listeners = {};
      const classes = new Set();
      return {
        id,
        tagName: tag.toUpperCase(),
        value: '',
        textContent: '',
        innerHTML: '',
        checked: false,
        disabled: false,
        dataset: {},
        className: '',
        classList: {
          add: (...c) => c.forEach((x) => classes.add(x)),
          remove: (...c) => c.forEach((x) => classes.delete(x)),
          contains: (c) => classes.has(c)
        },
        hasAttribute: () => false,
        querySelector: () => null,
        addEventListener: (type, fn) => {
          listeners[type] = listeners[type] || [];
          listeners[type].push(fn);
        },
        dispatch: async (type, eventObj = {}) => {
          for (const fn of listeners[type] || []) {
            await fn(eventObj);
          }
        }
      };
    }

    const els = {
      loginForm: makeEl('loginForm', 'form'),
      loginEmail: makeEl('loginEmail', 'input'),
      loginPassword: makeEl('loginPassword', 'input'),
      rememberMe: makeEl('rememberMe', 'input'),
      loginEmailError: makeEl('loginEmailError'),
      loginPasswordError: makeEl('loginPasswordError'),
      loginFeedback: makeEl('loginFeedback'),
      loginSubmitBtn: makeEl('loginSubmitBtn', 'button'),
      resendConfirmBtn: makeEl('resendConfirmBtn', 'button')
    };

    const redirects = [];
    const store = new Map();
    let activeApp = app;

    let setSessionCalls = 0;
    mockDeps.anonClient.auth.setSession = async () => {
      setSessionCalls += 1;
      return { data: { session: {} }, error: null };
    };

    setGlobal('supabase', { createClient: () => mockDeps.anonClient });
    setGlobal('localStorage', {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k)
    });
    setGlobal('window', {
      location: {
        protocol: 'http:',
        href: 'http://localhost:8080/login.html',
        search: '',
        hash: '',
        replace: (url) => redirects.push(url)
      },
      addEventListener: () => {},
      AccountifyUI: { initPasswordToggles: () => {} }
    });
    setGlobal('document', {
      readyState: 'complete',
      getElementById: (id) => els[id] || null,
      querySelector: () => null,
      addEventListener: () => {}
    });
    const origFetch = prevDescriptors.fetch ? prevDescriptors.fetch.value : globalThis.fetch;
    setGlobal('fetch', async (url, opts = {}) => {
      const pathOnly = String(url).replace(/^https?:\/\/[^/]+/, '');
      const dispatched = await dispatchApp(activeApp, {
        method: opts.method || 'GET',
        url: pathOnly,
        headers: opts.headers || {},
        body: opts.body || null
      });
      return {
        status: dispatched.status,
        ok: dispatched.status >= 200 && dispatched.status < 300,
        text: async () => dispatched.text,
        json: async () => JSON.parse(dispatched.text)
      };
    });
    void origFetch;

    await import(`../js/auth.js?test=${Date.now()}`);

    // 1. Empty email & password immediately validated synchronously without backend call
    let defaultPrevented = false;
    await els.loginForm.dispatch('submit', { preventDefault: () => { defaultPrevented = true; } });
    assert.equal(defaultPrevented, true, 'Submit listener must prevent default immediately');
    assert.ok(els.loginEmailError.textContent.length > 0);
    assert.ok(els.loginPasswordError.textContent.length > 0);
    assert.equal(els.loginSubmitBtn.disabled, false);

    // 2. Invalid credentials shows error feedback and resets disabled button in finally
    els.loginEmail.value = 'student@college.edu';
    els.loginPassword.value = 'WrongPassword123';
    await els.loginForm.dispatch('submit', { preventDefault: () => {} });
    assert.ok(els.loginFeedback.className.includes('error'));
    assert.match(els.loginFeedback.textContent, /incorrect email or password/i);
    assert.equal(els.loginSubmitBtn.disabled, false);

    // 3. Valid student login captures loading indicator in-flight and redirects to dashboard.html
    let sawLoadingIndicator = false;
    const origSignIn = mockDeps.anonClient.auth.signInWithPassword;
    mockDeps.anonClient.auth.signInWithPassword = async (creds) => {
      if (els.loginSubmitBtn.disabled && els.loginSubmitBtn.innerHTML.includes('Signing In...')) {
        sawLoadingIndicator = true;
      }
      return origSignIn(creds);
    };
    els.loginEmail.value = 'student@college.edu';
    els.loginPassword.value = 'Student@123';
    els.rememberMe.checked = true;
    await els.loginForm.dispatch('submit', { preventDefault: () => {} });
    assert.equal(sawLoadingIndicator, true, 'Submit button must enter loading state while authenticating');
    assert.equal(setSessionCalls, 1);
    assert.equal(redirects.at(-1), 'dashboard.html');
    assert.equal(els.loginSubmitBtn.disabled, false);

    // 4. Valid admin login redirects to admin.html
    els.loginEmail.value = 'nandhu@45gmail.com';
    els.loginPassword.value = 'AdminPass@123';
    await els.loginForm.dispatch('submit', { preventDefault: () => {} });
    assert.equal(setSessionCalls, 2);
    assert.equal(redirects.at(-1), 'admin.html');
    assert.equal(els.loginSubmitBtn.disabled, false);

    // 5. Connection / Supabase 503 failure surfaces clear error and resets loading state
    activeApp = createApp({
      ...mockDeps,
      createAnonSupabaseClient: () => null
    });
    els.loginEmail.value = 'student@college.edu';
    els.loginPassword.value = 'Student@123';
    await els.loginForm.dispatch('submit', { preventDefault: () => {} });
    assert.ok(els.loginFeedback.className.includes('error'));
    assert.match(els.loginFeedback.textContent, /unavailable|supabase/i);
    assert.equal(els.loginSubmitBtn.disabled, false);
  } finally {
    Object.entries(prevDescriptors).forEach(([k, desc]) => {
      if (desc) Object.defineProperty(globalThis, k, desc);
      else delete globalThis[k];
    });
  }
});

test('6. Safe Environment Health Check detects availability without leaking secrets & blocks dotenv variants', async () => {
  const prevEnv = {
    SUPABASE_URL: process.env.SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    VITE_SUPABASE_PUBLISHABLE_KEY: process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    VITE_SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY
  };

  try {
    Object.keys(prevEnv).forEach((k) => delete process.env[k]);

    const missingReport = getSafeEnvironmentReport();
    assert.equal(missingReport.readyForAuth, false);
    assert.equal(missingReport.variables.SUPABASE_URL.status, 'missing');
    assert.equal(missingReport.variables.SUPABASE_PUBLISHABLE_KEY.status, 'missing');
    assert.deepEqual(missingReport.missingRequired, ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY']);

    // Verify NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY aliases resolve cleanly
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://alias-check.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_alias_valid_test_key_12345';
    const aliasReport = getSafeEnvironmentReport();
    assert.equal(aliasReport.readyForAuth, true);
    assert.deepEqual(aliasReport.missingRequired, []);
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    process.env.SUPABASE_URL = 'https://sample-ref-check.supabase.co';
    process.env.SUPABASE_ANON_KEY = 'anon_sample_valid_test_key_over_25_chars';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'srv_secret_sample_key_never_expose_in_health';
    process.env.GEMINI_API_KEY = 'AIzaFakeSecretNeverExposeInHealthOutput12345';

    const okReport = getSafeEnvironmentReport();
    assert.equal(okReport.readyForAuth, true);
    assert.equal(okReport.readyForAdminSetup, true);
    assert.equal(okReport.readyForAi, true);
    assert.equal(okReport.variables.SUPABASE_URL.status, 'configured');
    assert.equal(okReport.variables.SUPABASE_PUBLISHABLE_KEY.status, 'configured');
    assert.equal(okReport.variables.SUPABASE_SERVICE_ROLE_KEY.status, 'configured');
    assert.deepEqual(okReport.missingRequired, []);

    const reportText = JSON.stringify(okReport);
    assert.equal(reportText.includes('sample-ref-check'), false, 'Safe report must not print SUPABASE_URL value');
    assert.equal(reportText.includes('anon_sample_valid_test_key'), false, 'Safe report must not print key values');
    assert.equal(reportText.includes('srv_secret_sample_key'), false, 'Safe report must not print service_role value');
    assert.equal(reportText.includes('AIzaFakeSecret'), false, 'Safe report must not print Gemini key');

    const mockDeps = makeMockSupabaseFactory();
    const app = createApp(mockDeps);
    const healthRes = await dispatchApp(app, { url: '/api/health' });
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.text.includes('srv_secret_sample_key'), false);
    assert.equal(healthRes.text.includes('AIzaFakeSecret'), false);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.configCheck.readyForAuth, true);

    for (const dotenvPath of ['/.env', '/.env.local', '/.env.development', '/.env.production']) {
      const blockedRes = await dispatchApp(app, { url: dotenvPath });
      assert.equal(blockedRes.status, 404, `${dotenvPath} must return 404`);
    }
  } finally {
    Object.entries(prevEnv).forEach(([k, v]) => {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    });
  }
});

test('7. Phase 1-3 Regression: No silent wrong-project fallback, recovery flows, protected routes, own storage & auth-guard', async () => {
  const mockDeps = makeMockSupabaseFactory();
  const app = createApp(mockDeps);

  // A. Forgot password & email verification resend contracts
  const badForgot = await dispatchApp(app, {
    method: 'POST',
    url: '/api/auth/forgot-password',
    headers: { 'Content-Type': 'application/json' },
    body: { email: 'not-an-email' }
  });
  assert.equal(badForgot.status, 400);

  const okForgot = await dispatchApp(app, {
    method: 'POST',
    url: '/api/auth/forgot-password',
    headers: { 'Content-Type': 'application/json' },
    body: { email: 'student@college.edu', redirectTo: 'http://localhost:8080/reset-password.html' }
  });
  assert.equal(okForgot.status, 200);

  const okResend = await dispatchApp(app, {
    method: 'POST',
    url: '/api/auth/resend-verification',
    headers: { 'Content-Type': 'application/json' },
    body: { email: 'student@college.edu' }
  });
  assert.equal(okResend.status, 200);

  // B. Protected student routes enforce 401 when unauthenticated & 200 for verified student
  assert.equal((await dispatchApp(app, { url: '/api/student/profile' })).status, 401);
  assert.equal((await dispatchApp(app, { url: '/api/student/dashboard' })).status, 401);

  const okProf = await dispatchApp(app, {
    url: '/api/student/profile',
    headers: { Authorization: 'Bearer student-token-123456789012345' }
  });
  assert.equal(okProf.status, 200);
  const okProfJson = await okProf.json();
  assert.equal(okProfJson.profile.id, 'stu-uuid-1');
  assert.equal(okProfJson.role, 'student');

  const okDash = await dispatchApp(app, {
    url: '/api/student/dashboard',
    headers: { Authorization: 'Bearer student-token-123456789012345' }
  });
  assert.equal(okDash.status, 200);
  assert.equal((await okDash.json()).ok, true);

  // C. Own student-documents storage signed URL succeeds while foreign path stays 403
  const ownDoc = await dispatchApp(app, {
    method: 'POST',
    url: '/api/storage/signed-url',
    headers: {
      Authorization: 'Bearer student-token-123456789012345',
      'Content-Type': 'application/json'
    },
    body: { bucket: 'student-documents', storagePath: 'stu-uuid-1/ledger-notes.pdf' }
  });
  assert.equal(ownDoc.status, 200);
  assert.ok((await ownDoc.json()).url.includes('stu-uuid-1/ledger-notes.pdf'));

  // D. Unconfigured backend returns 503 with troubleshooting & no silent fallback URL in frontend
  const failingApp = createApp({
    ...mockDeps,
    getPublicConfig: () => ({
      configured: false,
      supabaseUrl: '',
      supabasePublishableKey: '',
      aiConfigured: false,
      missingKeys: ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'],
      mode: 'node-express'
    }),
    verifySupabaseHealth: async () => ({
      ok: false,
      configured: false,
      schemaReady: false,
      missingKeys: ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'],
      message: 'Centralized Supabase credentials are not configured in server environment (.env).'
    })
  });
  const unconfHealth = await dispatchApp(failingApp, { url: '/api/health' });
  assert.equal(unconfHealth.status, 503);
  const unconfHealthJson = await unconfHealth.json();
  assert.equal(unconfHealthJson.supabase.configured, false);

  // E. Verify frontend config never falls back silently to another project & auth-guard enforces auth redirect
  const prevDescriptors = {};
  for (const k of ['window', 'document', 'localStorage', 'fetch', 'supabase', 'CustomEvent']) {
    prevDescriptors[k] = Object.getOwnPropertyDescriptor(globalThis, k);
  }
  const setGlobal = (k, val) => Object.defineProperty(globalThis, k, { configurable: true, writable: true, value: val });

  try {
    const dispatchedEvents = [];
    const redirects = [];
    const bodyClasses = new Set(['auth-pending']);
    const overlayClasses = new Set();

    setGlobal('supabase', { createClient: () => mockDeps.anonClient });
    setGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} });
    setGlobal('CustomEvent', class {
      constructor(type, init = {}) {
        this.type = type;
        this.detail = init.detail;
      }
    });
    setGlobal('window', {
      location: {
        protocol: 'http:',
        pathname: '/dashboard.html',
        href: 'http://localhost:8080/dashboard.html',
        search: '',
        hash: '',
        replace: (url) => redirects.push(url)
      },
      addEventListener: () => {},
      dispatchEvent: (ev) => dispatchedEvents.push(ev),
      AccountifyUI: { refreshShellAuth: () => {} }
    });
    setGlobal('document', {
      readyState: 'complete',
      body: {
        getAttribute: () => null,
        classList: { remove: (c) => bodyClasses.delete(c) }
      },
      getElementById: (id) => (id === 'authGateOverlay' ? { classList: { add: (c) => overlayClasses.add(c) } } : null),
      querySelector: () => null,
      addEventListener: () => {}
    });
    setGlobal('fetch', async (url, opts = {}) => {
      const pathOnly = String(url).replace(/^https?:\/\/[^/]+/, '');
      const res = await dispatchApp(failingApp, { method: opts.method || 'GET', url: pathOnly, headers: opts.headers || {}, body: opts.body || null });
      return { status: res.status, ok: res.status >= 200 && res.status < 300, text: async () => res.text, json: async () => JSON.parse(res.text) };
    });

    const cfgMod = await import(`../js/supabase-config.js?reg=${Date.now()}`);
    await cfgMod.ensureSupabaseInitialized(true);
    assert.equal(cfgMod.getActiveSupabaseConfig().source, 'none', 'Must NEVER fall back to another project URL');
    assert.equal(cfgMod.getSupabaseClient(), null);

    await import(`../js/auth-guard.js?unauth=${Date.now()}`);
    assert.ok(redirects.some((r) => String(r).startsWith('login.html?')), 'Protected page must redirect to login.html when unconfigured/unauth');
  } finally {
    Object.entries(prevDescriptors).forEach(([k, desc]) => {
      if (desc) Object.defineProperty(globalThis, k, desc);
      else delete globalThis[k];
    });
  }
});

test('8. Admin Panel Login Flow (admin-login.html), Admin API Authorization & 24/7 Liveness Probe', async () => {
  const mockDeps = makeMockSupabaseFactory();
  const basePublicCfg = mockDeps.getPublicConfig();
  mockDeps.getPublicConfig = () => ({
    ...basePublicCfg,
    supabaseUrl: 'https://admin-panel-test.supabase.co'
  });
  const app = createApp(mockDeps);

  // Liveness endpoint returns 200 and deployment manifests remain blocked from HTTP downloads
  const liveRes = await dispatchApp(app, { url: '/api/live' });
  assert.equal(liveRes.status, 200);
  assert.equal((await liveRes.json()).ok, true);

  for (const infraPath of ['/render.yaml', '/railway.json', '/vercel.json', '/api/index.mjs', '/procfile']) {
    const blocked = await dispatchApp(app, { url: infraPath });
    assert.equal(blocked.status, 404, `${infraPath} must stay blocked (404)`);
  }

  const vercelJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  assert.equal(vercelJson.outputDirectory, 'public');
  assert.ok(
    Array.isArray(vercelJson.rewrites) &&
      vercelJson.rewrites.some((r) => r.source === '/api/(.*)' && String(r.destination).includes('/api/index.mjs'))
  );

  // Verify all 12 images from D:\accountancy ai\images\ exist and are wired into css/style.css backgrounds
  const styleCss = fs.readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
  const imageFiles = fs.readdirSync(path.join(ROOT, 'images')).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
  assert.equal(imageFiles.length, 12, 'Expected all 12 images in images/ folder');
  for (const imgName of imageFiles) {
    assert.ok(
      styleCss.includes(encodeURI(imgName).replace(/,/g, '%2C')),
      `css/style.css must reference background image ${imgName}`
    );
  }
  const { default: vercelApp } = await import('../api/index.mjs');
  const vercelLive = await dispatchApp(vercelApp, { url: '/api/index.mjs?__path=/api/live&probe=1' });
  assert.equal(vercelLive.status, 200);
  assert.equal((await vercelLive.json()).ok, true);

  // Exercise actual frontend adminLoginForm in js/auth.js
  const prevDescriptors = {};
  for (const k of ['window', 'document', 'localStorage', 'fetch', 'supabase']) {
    prevDescriptors[k] = Object.getOwnPropertyDescriptor(globalThis, k);
  }
  const setGlobal = (k, val) => Object.defineProperty(globalThis, k, { configurable: true, writable: true, value: val });

  try {
    function makeEl(id, tag = 'div') {
      const listeners = {};
      const classes = new Set();
      return {
        id,
        tagName: tag.toUpperCase(),
        value: '',
        textContent: '',
        innerHTML: '',
        disabled: false,
        dataset: {},
        className: '',
        classList: {
          add: (...c) => c.forEach((x) => classes.add(x)),
          remove: (...c) => c.forEach((x) => classes.delete(x)),
          contains: (c) => classes.has(c)
        },
        hasAttribute: () => false,
        querySelector: () => null,
        addEventListener: (type, fn) => {
          listeners[type] = listeners[type] || [];
          listeners[type].push(fn);
        },
        dispatch: async (type, eventObj = {}) => {
          for (const fn of listeners[type] || []) await fn(eventObj);
        }
      };
    }

    const els = {
      adminLoginForm: makeEl('adminLoginForm', 'form'),
      adminEmail: makeEl('adminEmail', 'input'),
      adminPassword: makeEl('adminPassword', 'input'),
      adminEmailError: makeEl('adminEmailError'),
      adminPasswordError: makeEl('adminPasswordError'),
      adminLoginFeedback: makeEl('adminLoginFeedback'),
      adminLoginSubmitBtn: makeEl('adminLoginSubmitBtn', 'button')
    };

    const redirects = [];
    let setSessionCalls = 0;
    mockDeps.anonClient.auth.setSession = async () => {
      setSessionCalls += 1;
      return { data: { session: {} }, error: null };
    };

    setGlobal('supabase', { createClient: () => mockDeps.anonClient });
    setGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} });
    setGlobal('window', {
      location: {
        protocol: 'http:',
        href: 'http://localhost:8080/admin-login.html',
        search: '',
        hash: '',
        replace: (url) => redirects.push(url)
      },
      addEventListener: () => {},
      AccountifyUI: { initPasswordToggles: () => {} }
    });
    setGlobal('document', {
      readyState: 'complete',
      getElementById: (id) => els[id] || null,
      querySelector: () => null,
      addEventListener: () => {}
    });
    setGlobal('fetch', async (url, opts = {}) => {
      const pathOnly = String(url).replace(/^https?:\/\/[^/]+/, '');
      const dispatched = await dispatchApp(app, {
        method: opts.method || 'GET',
        url: pathOnly,
        headers: opts.headers || {},
        body: opts.body || null
      });
      return {
        status: dispatched.status,
        ok: dispatched.status >= 200 && dispatched.status < 300,
        text: async () => dispatched.text,
        json: async () => JSON.parse(dispatched.text)
      };
    });

    const cfgMod = await import('../js/supabase-config.js');
    await cfgMod.ensureSupabaseInitialized(true);
    await import(`../js/auth.js?adminTest=${Date.now()}`);

    // 1. Standard student rejected from admin login form
    els.adminEmail.value = 'student@college.edu';
    els.adminPassword.value = 'Student@123';
    await els.adminLoginForm.dispatch('submit', { preventDefault: () => {} });
    assert.ok(els.adminLoginFeedback.className.includes('error'));
    assert.match(els.adminLoginFeedback.textContent, /administrator|denied/i);
    assert.equal(redirects.length, 0);
    assert.equal(els.adminLoginSubmitBtn.disabled, false);

    // 2. Authorized admin verified & redirected to admin.html
    els.adminEmail.value = 'nandhu@45gmail.com';
    els.adminPassword.value = 'AdminPass@123';
    await els.adminLoginForm.dispatch('submit', { preventDefault: () => {} });
    assert.equal(setSessionCalls, 1);
    assert.equal(redirects.at(-1), 'admin.html');
    assert.equal(els.adminLoginSubmitBtn.disabled, false);

    // 3. Admin Panel backend endpoints allow verified admin & block student
    const stuStudents = await dispatchApp(app, {
      url: '/api/admin/students',
      headers: { Authorization: 'Bearer student-token-123456789012345' }
    });
    assert.equal(stuStudents.status, 403);

    const admStudents = await dispatchApp(app, {
      url: '/api/admin/students',
      headers: { Authorization: 'Bearer admin-token-1234567890123456' }
    });
    assert.equal(admStudents.status, 200);
    assert.equal((await admStudents.json()).ok, true);
  } finally {
    Object.entries(prevDescriptors).forEach(([k, desc]) => {
      if (desc) Object.defineProperty(globalThis, k, desc);
      else delete globalThis[k];
    });
  }
});

test('9. Protected Routes Enforce Server-Validated getUser(), Admin Route Redirection & View security_invoker', async () => {
  const fullSql = fs.readFileSync(path.join(ROOT, 'supabase/schema.sql'), 'utf8');
  const phase7Sql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/20261209_phase7_views_security_invoker.sql'), 'utf8');

  for (const viewName of ['subjects', 'youtube_videos', 'test_results', 'books', 'question_bank', 'bookmarks']) {
    assert.ok(
      fullSql.includes(`CREATE OR REPLACE VIEW public.${viewName} WITH (security_invoker = true)`),
      `schema.sql must set security_invoker=true on ${viewName}`
    );
    assert.ok(
      phase7Sql.includes(`CREATE OR REPLACE VIEW public.${viewName} WITH (security_invoker = true)`),
      `Phase 7 migration must set security_invoker=true on ${viewName}`
    );
  }

  const mockDeps = makeMockSupabaseFactory();
  const baseCfg = mockDeps.getPublicConfig();
  let guardStep = 0;
  mockDeps.getPublicConfig = () => ({ ...baseCfg, supabaseUrl: `https://guard-test-${guardStep}.supabase.co` });
  const app = createApp(mockDeps);

  const prevDescriptors = {};
  for (const k of ['window', 'document', 'localStorage', 'fetch', 'supabase', 'CustomEvent']) {
    prevDescriptors[k] = Object.getOwnPropertyDescriptor(globalThis, k);
  }
  const setGlobal = (k, val) => Object.defineProperty(globalThis, k, { configurable: true, writable: true, value: val });

  try {
    async function runGuard({ pathname, requireAdmin = false, token = 'bad-stale-token-1234567890' }) {
      guardStep += 1;
      const redirects = [];
      let signOutCalls = 0;
      const bodyClasses = new Set(['auth-pending']);
      const adminDeniedClasses = new Set(['hidden']);
      const adminWorkspaceClasses = new Set();
      let readyDetail = null;

      const client = {
        ...mockDeps.anonClient,
        from: mockDeps.createUserSupabaseClient(token).from,
        auth: {
          ...mockDeps.anonClient.auth,
          getSession: async () => ({
            data: {
              session: {
                access_token: token,
                user: { id: 'forged-user', email: 'forged@example.com' }
              }
            },
            error: null
          }),
          signOut: async () => {
            signOutCalls += 1;
            return { error: null };
          },
          onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } })
        }
      };

      setGlobal('supabase', { createClient: () => client });
      setGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} });
      setGlobal('CustomEvent', class {
        constructor(type, init = {}) {
          this.type = type;
          this.detail = init.detail;
        }
      });
      setGlobal('window', {
        location: {
          protocol: 'http:',
          pathname,
          href: `http://localhost:8080${pathname}`,
          search: '',
          hash: '',
          replace: (url) => redirects.push(url)
        },
        addEventListener: () => {},
        dispatchEvent: (ev) => {
          if (ev.type === 'accountify:auth-ready') readyDetail = ev.detail;
        },
        AccountifyUI: { refreshShellAuth: () => {} }
      });
      setGlobal('document', {
        readyState: 'complete',
        body: {
          getAttribute: (attr) => (attr === 'data-require-admin' && requireAdmin ? 'true' : null),
          classList: { remove: (c) => bodyClasses.delete(c) }
        },
        getElementById: (id) => {
          if (id === 'authGateOverlay') return { classList: { add: () => {} } };
          if (id === 'adminAccessDenied') return { classList: { remove: (c) => adminDeniedClasses.delete(c) } };
          if (id === 'adminWorkspace') return { classList: { add: (c) => adminWorkspaceClasses.add(c) } };
          return null;
        },
        querySelector: () => null,
        addEventListener: () => {}
      });
      setGlobal('fetch', async (url, opts = {}) => {
        const pathOnly = String(url).replace(/^https?:\/\/[^/]+/, '');
        const dispatched = await dispatchApp(app, {
          method: opts.method || 'GET',
          url: pathOnly,
          headers: opts.headers || {},
          body: opts.body || null
        });
        return {
          status: dispatched.status,
          ok: dispatched.status >= 200 && dispatched.status < 300,
          text: async () => dispatched.text,
          json: async () => JSON.parse(dispatched.text)
        };
      });

      const cfgMod = await import('../js/supabase-config.js');
      await cfgMod.ensureSupabaseInitialized(true);
      await import(`../js/auth-guard.js?guardCase=${Date.now()}_${Math.random()}`);
      await new Promise((r) => setTimeout(r, 25));

      return { redirects, signOutCalls, bodyClasses, adminDeniedClasses, adminWorkspaceClasses, readyDetail };
    }

    // 1. Stale/forged localStorage session rejected by server getUser() on dashboard.html
    const forgedDash = await runGuard({ pathname: '/dashboard.html', token: 'forged-token-123456789012345' });
    assert.equal(forgedDash.signOutCalls, 1);
    assert.ok(forgedDash.redirects.some((r) => String(r).startsWith('login.html?reason=auth_required')));
    assert.equal(forgedDash.readyDetail, null);

    // 2. Stale/forged session on admin.html redirects specifically to admin-login.html
    const forgedAdmin = await runGuard({ pathname: '/admin.html', requireAdmin: true, token: 'forged-token-123456789012345' });
    assert.equal(forgedAdmin.signOutCalls, 1);
    assert.ok(forgedAdmin.redirects.some((r) => String(r).startsWith('admin-login.html?reason=auth_required')));

    // 3. Valid student token opens dashboard.html cleanly with verified role='student'
    const validDash = await runGuard({ pathname: '/dashboard.html', token: 'student-token-123456789012345' });
    assert.equal(validDash.redirects.length, 0);
    assert.equal(validDash.readyDetail.isAdmin, false);
    assert.equal(validDash.readyDetail.role, 'student');
    assert.equal(validDash.bodyClasses.has('auth-pending'), false);

    // 4. Valid student token visiting admin.html is blocked from adminWorkspace and shown adminAccessDenied
    const studentOnAdmin = await runGuard({ pathname: '/admin.html', requireAdmin: true, token: 'student-token-123456789012345' });
    assert.equal(studentOnAdmin.readyDetail.isAdmin, false);
    assert.equal(studentOnAdmin.adminWorkspaceClasses.has('hidden'), true);
    assert.equal(studentOnAdmin.adminDeniedClasses.has('hidden'), false);
  } finally {
    Object.entries(prevDescriptors).forEach(([k, desc]) => {
      if (desc) Object.defineProperty(globalThis, k, desc);
      else delete globalThis[k];
    });
  }
});

test('10. verifySupabaseHealth treats anon permission denied on learning_subjects as healthy when service_role is absent, but flags invalid service_role keys', async () => {
  const { verifySupabaseHealth } = await import('../server/lib/supabase.js');

  const makeMockClient = (dbResult) => ({
    auth: {
      getSession: async () => ({ data: { session: null }, error: null })
    },
    from: () => ({
      select: () => ({
        limit: async () => dbResult
      })
    })
  });

  // Case A: Only anon/publishable key present (e.g. Vercel without SUPABASE_SERVICE_ROLE_KEY)
  const anonOnly = await verifySupabaseHealth({
    getConfig: () => ({ hasSupabasePublic: true, hasServiceRole: false, hasGeminiKey: false, aiProvider: 'gemini' }),
    createAnonClient: () => makeMockClient({ status: 401, error: { code: '42501', message: 'permission denied for table learning_subjects' } }),
    createServiceClient: () => null
  });
  assert.equal(anonOnly.ok, true);
  assert.equal(anonOnly.schemaReady, true);
  assert.equal(anonOnly.serviceRoleConfigured, false);

  // Case B: service_role key configured, yet Postgres returns 42501 permission denied (likely anon key pasted in SUPABASE_SERVICE_ROLE_KEY)
  const wrongSrvKey = await verifySupabaseHealth({
    getConfig: () => ({ hasSupabasePublic: true, hasServiceRole: true, hasGeminiKey: false, aiProvider: 'gemini' }),
    createAnonClient: () => makeMockClient({ status: 200, error: null }),
    createServiceClient: () => makeMockClient({ status: 403, error: { code: '42501', message: 'permission denied for table learning_subjects' } })
  });
  assert.equal(wrongSrvKey.ok, false);
  assert.match(wrongSrvKey.message, /service_role\/secret key/i);
});
