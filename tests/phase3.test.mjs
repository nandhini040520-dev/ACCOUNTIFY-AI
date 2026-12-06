/**
 * Accountify AI — Phase 3 Comprehensive Automated Verification Suite
 * Uses Node.js v26 native test runner (`node:test`) and native TypeScript stripping.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  parseAccountingNumber,
  validateAccountingTable,
  validateSlmDepreciation,
  validateGstBreakdown,
  validateSolverOutput
} from '../supabase/functions/_shared/accounting-validator.ts';

import {
  DEFAULT_GEMINI_MODEL,
  getGeminiConfiguration,
  normalizeBase64AndCheckImage,
  extractJsonFromModelText,
  callGeminiJson
} from '../supabase/functions/_shared/gemini.ts';

import {
  checkMemoryBurstLimit,
  resetMemoryBurstBucketsForTest,
  enforceRateLimit
} from '../supabase/functions/_shared/rate-limit.ts';

import {
  SOLVER_CATEGORIES,
  buildTutorPrompt,
  buildSolverPrompt,
  buildScannerPrompt,
  buildErrorDetectivePrompt,
  TUTOR_RESPONSE_SCHEMA,
  SOLVER_RESPONSE_SCHEMA,
  SCANNER_RESPONSE_SCHEMA,
  ERROR_DETECTIVE_RESPONSE_SCHEMA
} from '../supabase/functions/_shared/prompts.ts';

import { corsHeaders, handleCorsPreflight, errorResponse } from '../supabase/functions/_shared/cors.ts';
import { createAiTutorHandler } from '../supabase/functions/ai-tutor/handler.ts';
import { createSolverHandler } from '../supabase/functions/ai-accounting-solver/handler.ts';
import { createScannerHandler } from '../supabase/functions/ai-question-scanner/handler.ts';
import { createErrorDetectiveHandler } from '../supabase/functions/ai-error-detective/handler.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const VALID_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const VALID_JPEG_BYTES = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
  0x01, 0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00, 0xff, 0xd9
]);
const VALID_JPEG_BASE64 = VALID_JPEG_BYTES.toString('base64');

function createMockDbClient(seed = {}) {
  const conversations = new Map(Object.entries(seed.conversations || {}));
  const messages = [...(seed.messages || [])];
  const usageRows = [...(seed.usageRows || [])];
  const profile = seed.profile || { role: 'student', subscription_tier: 'free', subscription_status: 'inactive' };

  return {
    conversations,
    messages,
    usageRows,
    from(table) {
      if (table === 'profiles') {
        return {
          select() {
            return {
              eq() {
                return {
                  async maybeSingle() {
                    return { data: profile, error: null };
                  }
                };
              }
            };
          }
        };
      }

      if (table === 'ai_usage') {
        return {
          select() {
            const filters = {};
            const chain = {
              eq(col, val) {
                filters[col] = val;
                return chain;
              },
              neq(col, val) {
                filters[`neq_${col}`] = val;
                return chain;
              },
              gte(col, val) {
                filters[`gte_${col}`] = val;
                const matched = usageRows.filter(
                  (r) =>
                    (!filters.user_id || r.user_id === filters.user_id) &&
                    (!filters.neq_status || r.status !== filters.neq_status) &&
                    new Date(r.created_at) >= new Date(val)
                );
                return Promise.resolve({ count: matched.length, error: null });
              }
            };
            return chain;
          },
          insert(row) {
            const id = `usage-${usageRows.length + 1}`;
            const saved = { id, created_at: new Date().toISOString(), ...row };
            usageRows.push(saved);
            return {
              select() {
                return {
                  async single() {
                    return { data: { id }, error: null };
                  }
                };
              }
            };
          },
          update(patch) {
            return {
              async eq(_col, idVal) {
                const item = usageRows.find((r) => r.id === idVal);
                if (item) Object.assign(item, patch);
                return { error: null };
              }
            };
          }
        };
      }

      if (table === 'ai_conversations') {
        return {
          insert(row) {
            const id = row.id || `conv-${conversations.size + 1}`;
            const record = { id, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...row };
            conversations.set(id, record);
            return {
              select() {
                return {
                  async single() {
                    return { data: record, error: null };
                  }
                };
              }
            };
          },
          update(patch) {
            return {
              eq(col, val) {
                return {
                  async eq(_col2, userVal) {
                    const rec = conversations.get(val);
                    if (rec && rec.user_id === userVal) Object.assign(rec, patch);
                    return { error: null };
                  }
                };
              }
            };
          }
        };
      }

      if (table === 'ai_messages') {
        return {
          select() {
            const state = { convId: '', userId: '' };
            const chain = {
              eq(col, val) {
                if (col === 'conversation_id') state.convId = val;
                if (col === 'user_id') state.userId = val;
                return chain;
              },
              order() {
                return chain;
              },
              async limit(n) {
                const list = messages
                  .filter((m) => m.conversation_id === state.convId && m.user_id === state.userId)
                  .slice(0, n);
                return { data: list, error: null };
              }
            };
            return chain;
          },
          async insert(rows) {
            const arr = Array.isArray(rows) ? rows : [rows];
            for (const r of arr) {
              messages.push({ id: `msg-${messages.length + 1}`, created_at: new Date().toISOString(), ...r });
            }
            return { error: null };
          }
        };
      }

      throw new Error(`Unexpected table ${table}`);
    }
  };
}

test('1. Accounting Validator — parses numbers and verifies balanced vs unbalanced Dr/Cr tables', () => {
  assert.equal(parseAccountingNumber('Rs. 36,000'), 36000);
  assert.equal(parseAccountingNumber('(1,250.50)'), -1250.5);
  assert.equal(parseAccountingNumber('—'), null);

  const balancedJournal = {
    headers: ['Particulars', 'Dr. (Rs.)', 'Cr. (Rs.)'],
    rows: [
      ['Purchases A/c Dr.', '36,000', '—'],
      ['To Cash A/c', '—', '35,280'],
      ['To Discount Received A/c', '—', '720']
    ]
  };
  const okCheck = validateAccountingTable(balancedJournal);
  assert.equal(okCheck.checked, true);
  assert.equal(okCheck.passed, true);
  assert.ok(okCheck.checks[0].includes('36,000'));

  const imbalancedJournal = {
    headers: ['Particulars', 'Dr. (Rs.)', 'Cr. (Rs.)'],
    rows: [
      ['Purchases A/c Dr.', '36,000', '—'],
      ['To Cash A/c', '—', '30,000']
    ]
  };
  const badCheck = validateAccountingTable(imbalancedJournal);
  assert.equal(badCheck.checked, true);
  assert.equal(badCheck.passed, false);
  assert.ok(badCheck.warnings[0].includes('does not match'));
});

test('2. Accounting Validator — Balance Sheet two-sided check, SLM Depreciation, GST & 8-section solver check', () => {
  const balancedBs = {
    headers: ['Liabilities', 'Amount (Rs.)', 'Assets', 'Amount (Rs.)'],
    rows: [
      ['Capital', '3,00,000', 'Fixed Assets', '2,50,000'],
      ['Creditors', '50,000', 'Current Assets', '1,00,000'],
      ['Total', '3,50,000', 'Total', '3,50,000']
    ]
  };
  const bsCheck = validateAccountingTable(balancedBs);
  assert.equal(bsCheck.checked, true);
  assert.equal(bsCheck.passed, true);

  const slm = validateSlmDepreciation(240000, 20000, 5);
  assert.deepEqual(slm, { annualDepreciation: 44000, ratePercent: 18.33 });

  const intraGst = validateGstBreakdown(50000, 18, 'intra');
  assert.deepEqual(intraGst, { totalGst: 9000, cgst: 4500, sgst: 4500, igst: 0, invoiceTotal: 59000 });

  const solverOk = validateSolverOutput({
    needsClarification: false,
    questionAnalysis: 'Analyze trade and cash discounts.',
    givenInformation: ['List price Rs. 40,000', 'Trade discount 10%'],
    accountingConcept: 'Trade discount is omitted from books; cash discount is recorded.',
    relevantFormula: 'Net Purchase = List Price - Trade Discount',
    stepByStepCalculation: ['40,000 - 4,000 = 36,000'],
    properAccountingFormat: {
      headers: ['Particulars', 'Dr.', 'Cr.'],
      rows: [
        ['Purchases A/c Dr.', '36,000', '—'],
        ['To Cash A/c', '—', '36,000']
      ]
    },
    finalAnswer: 'Purchases debited Rs. 36,000',
    simpleExplanation: 'Deduct trade discount first.'
  });
  assert.equal(solverOk.passed, true);

  const solverIncomplete = validateSolverOutput({
    needsClarification: false,
    questionAnalysis: '',
    givenInformation: [],
    accountingConcept: 'Concept',
    relevantFormula: 'Formula',
    stepByStepCalculation: [],
    finalAnswer: '',
    simpleExplanation: ''
  });
  assert.equal(solverIncomplete.passed, false);
  assert.ok(solverIncomplete.warnings.length >= 3);
});

test('3. Gemini Configuration & Missing API Key Handling', () => {
  const missing = getGeminiConfiguration('');
  assert.equal(missing.ok, false);
  if (!missing.ok) {
    assert.equal(missing.status, 503);
    assert.equal(missing.code, 'MISSING_GEMINI_API_KEY');
  }

  const placeholder = getGeminiConfiguration('YOUR_GEMINI_API_KEY');
  assert.equal(placeholder.ok, false);

  const invalidModel = getGeminiConfiguration('AIzaSyFakeKeyForUnitTestOnly123456', 'bad model name!!');
  assert.equal(invalidModel.ok, false);
  if (!invalidModel.ok) {
    assert.equal(invalidModel.code, 'INVALID_GEMINI_MODEL');
  }

  const valid = getGeminiConfiguration('AIzaSyFakeKeyForUnitTestOnly123456', '');
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.model, DEFAULT_GEMINI_MODEL);
  }
});

test('4. Question Scanner Image Validation (JPG/PNG magic bytes, SVG rejection, 5MB limit)', () => {
  const validPng = normalizeBase64AndCheckImage(VALID_PNG_BASE64, 'image/png');
  assert.equal(validPng.ok, true);

  const validJpg = normalizeBase64AndCheckImage(`data:image/jpeg;base64,${VALID_JPEG_BASE64}`, 'image/jpg');
  assert.equal(validJpg.ok, true);
  if (validJpg.ok) {
    assert.equal(validJpg.normalizedMimeType, 'image/jpeg');
  }

  const svgRejected = normalizeBase64AndCheckImage(
    Buffer.from('<svg></svg>').toString('base64'),
    'image/svg+xml'
  );
  assert.equal(svgRejected.ok, false);
  if (!svgRejected.ok) assert.equal(svgRejected.status, 415);

  const spoofedPng = normalizeBase64AndCheckImage(
    Buffer.from('not-actually-a-png-file-payload').toString('base64'),
    'image/png'
  );
  assert.equal(spoofedPng.ok, false);
  if (!spoofedPng.ok) assert.equal(spoofedPng.code, 'INVALID_IMAGE_SIGNATURE');

  const hugePayload = Buffer.concat([VALID_JPEG_BYTES, Buffer.alloc(5 * 1024 * 1024 + 64)]).toString('base64');
  const tooLarge = normalizeBase64AndCheckImage(hugePayload, 'image/jpeg');
  assert.equal(tooLarge.ok, false);
  if (!tooLarge.ok) {
    assert.equal(tooLarge.status, 413);
    assert.equal(tooLarge.code, 'IMAGE_TOO_LARGE');
  }
});

test('5. Gemini REST Client — Mocked English, Tamil, Error & Timeout Flows', async () => {
  const seenRequests = [];
  const mockFetchOk = async (url, init) => {
    seenRequests.push({ url: String(url), headers: init.headers, body: JSON.parse(init.body) });
    return new Response(
      JSON.stringify({
        candidates: [
          {
            finishReason: 'STOP',
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    title: 'Journal Entry Solution',
                    summary: 'Deduct trade discount first.',
                    explanation: 'Purchases A/c is debited.',
                    steps: ['40,000 - 4,000 = 36,000'],
                    formulasUsed: ['Net = List - Trade Discount'],
                    practicalExample: 'Wholesale invoice discount',
                    accountingTable: null,
                    clarifyingQuestions: [],
                    followUpSuggestions: ['Explain Cash Discount']
                  })
                }
              ]
            }
          }
        ]
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  const resOk = await callGeminiJson({
    systemInstruction: buildTutorPrompt('ta', 'Financial Accounting'),
    contents: [{ role: 'user', parts: [{ text: 'வணிகத் தள்ளுபடி என்றால் என்ன?' }] }],
    responseSchema: TUTOR_RESPONSE_SCHEMA,
    apiKeyOverride: 'AIzaSyFakeKeyForUnitTestOnly123456',
    fetchImpl: mockFetchOk
  });

  assert.equal(resOk.ok, true);
  assert.equal(seenRequests.length, 1);
  assert.ok(seenRequests[0].url.includes(`/v1beta/models/${DEFAULT_GEMINI_MODEL}:generateContent`));
  assert.equal(seenRequests[0].headers['x-goog-api-key'], 'AIzaSyFakeKeyForUnitTestOnly123456');
  assert.ok(!seenRequests[0].url.includes('AIzaSyFakeKey'));
  assert.ok(seenRequests[0].body.systemInstruction.parts[0].text.includes('TAMIL MODE'));

  const resMissing = await callGeminiJson({
    systemInstruction: 'test',
    contents: [{ role: 'user', parts: [{ text: 'hi' }] }],
    apiKeyOverride: '',
    fetchImpl: mockFetchOk
  });
  assert.equal(resMissing.ok, false);
  if (!resMissing.ok) assert.equal(resMissing.status, 503);

  const res403 = await callGeminiJson({
    systemInstruction: 'test',
    contents: [{ role: 'user', parts: [{ text: 'hi' }] }],
    apiKeyOverride: 'AIzaSyFakeKeyForUnitTestOnly123456',
    fetchImpl: async () =>
      new Response(JSON.stringify({ error: { message: 'API key not valid.' } }), { status: 403 })
  });
  assert.equal(res403.ok, false);
  if (!res403.ok) {
    assert.equal(res403.code, 'GEMINI_AUTH_ERROR');
    assert.ok(!res403.message.includes('AIzaSyFakeKey'));
  }

  const resTimeout = await callGeminiJson({
    systemInstruction: 'test',
    contents: [{ role: 'user', parts: [{ text: 'hi' }] }],
    apiKeyOverride: 'AIzaSyFakeKeyForUnitTestOnly123456',
    timeoutMs: 25,
    fetchImpl: (_url, init) =>
      new Promise((_, reject) => {
        init.signal.addEventListener('abort', () => {
          const e = new Error('Aborted');
          e.name = 'AbortError';
          reject(e);
        });
      })
  });
  assert.equal(resTimeout.ok, false);
  if (!resTimeout.ok) {
    assert.equal(resTimeout.status, 504);
    assert.equal(resTimeout.code, 'GEMINI_TIMEOUT');
  }

  const fencedParsed = extractJsonFromModelText('```json\n{"extractedText":"Sample"}\n```');
  assert.equal(fencedParsed.ok, true);
});

test('6. Rate Limiting — Per-Minute Burst & Daily Free vs Premium Quotas', async () => {
  resetMemoryBurstBucketsForTest();
  const baseNow = 1_700_000_000_000;

  for (let i = 0; i < 3; i += 1) {
    const ok = checkMemoryBurstLimit('user-burst', 3, baseNow + i * 1000);
    assert.equal(ok.allowed, true);
  }
  const blockedBurst = checkMemoryBurstLimit('user-burst', 3, baseNow + 4000);
  assert.equal(blockedBurst.allowed, false);
  assert.ok(blockedBurst.retryAfterSeconds >= 1);

  resetMemoryBurstBucketsForTest();
  let insertedRows = 0;
  const mockStoreFreeAtCap = {
    async getProfileTier() {
      return { isPremiumOrAdmin: false };
    },
    async countRecentUsage(_uid, sinceIso) {
      const isMinute = Date.now() - new Date(sinceIso).getTime() < 120_000;
      return { count: isMinute ? 1 : 50, error: null };
    },
    async insertUsage() {
      insertedRows += 1;
      return { id: 'usage-1' };
    },
    async updateUsageStatus() {}
  };

  const freeDenied = await enforceRateLimit({
    userId: 'user-free',
    requestType: 'ai-accounting-solver',
    language: 'en',
    store: mockStoreFreeAtCap
  });
  assert.equal(freeDenied.allowed, false);
  assert.equal(freeDenied.status, 429);
  assert.equal(freeDenied.code, 'DAILY_QUOTA_EXCEEDED');
  assert.equal(insertedRows, 0);

  resetMemoryBurstBucketsForTest();
  const mockStorePremium = {
    ...mockStoreFreeAtCap,
    async getProfileTier() {
      return { isPremiumOrAdmin: true };
    }
  };
  const premiumAllowed = await enforceRateLimit({
    userId: 'user-prem',
    requestType: 'ai-accounting-solver',
    language: 'ta',
    store: mockStorePremium
  });
  assert.equal(premiumAllowed.allowed, true);
  assert.equal(insertedRows, 1);
});

test('7. Prompts, Schemas & CORS Preflight Contract Verification', () => {
  assert.equal(SOLVER_CATEGORIES.length, 13); // Auto-Detect + 12 required domains
  for (const domain of [
    'Journal Entries',
    'Ledger Accounts',
    'Trial Balance',
    'Trading Account',
    'Profit and Loss Account',
    'Balance Sheet',
    'Bank Reconciliation Statement',
    'Depreciation',
    'Partnership Accounting',
    'Cost Accounting',
    'Financial Ratios',
    'GST Calculations'
  ]) {
    assert.ok(SOLVER_CATEGORIES.includes(domain), `Missing solver domain: ${domain}`);
  }

  const scannerPrompt = buildScannerPrompt();
  assert.ok(scannerPrompt.includes('DO NOT solve'));
  assert.ok(!SCANNER_RESPONSE_SCHEMA.required.includes('finalAnswer'));

  const detectivePrompt = buildErrorDetectivePrompt('en', 'Journal Entries');
  assert.ok(detectivePrompt.includes('DO NOT mark correct answers as incorrect'));
  assert.ok(detectivePrompt.includes('ALTERNATIVE VALID ACCOUNTING TREATMENTS'));
  assert.ok(ERROR_DETECTIVE_RESPONSE_SCHEMA.properties.verdict.enum.includes('correct'));
  assert.ok(ERROR_DETECTIVE_RESPONSE_SCHEMA.properties.verdict.enum.includes('alternative_valid_treatment'));

  const req = SOLVER_RESPONSE_SCHEMA.required;
  for (const field of [
    'questionAnalysis',
    'givenInformation',
    'accountingConcept',
    'relevantFormula',
    'stepByStepCalculation',
    'finalAnswer',
    'simpleExplanation'
  ]) {
    assert.ok(req.includes(field), `Missing required solver field: ${field}`);
  }
  assert.ok(buildSolverPrompt('ta', 'GST Calculations').includes('TAMIL MODE'));

  const preflight = handleCorsPreflight(new Request('https://example.com', { method: 'OPTIONS' }));
  assert.ok(preflight);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), '*');
  const errRes = errorResponse(401, 'UNAUTHORIZED', 'Sign in required');
  assert.equal(errRes.status, 401);
  assert.equal(errRes.headers.get('Access-Control-Allow-Origin'), corsHeaders['Access-Control-Allow-Origin']);
});

test('8. Edge Function Handlers — ai-tutor (Auth, Ownership, Follow-Up Memory, Missing Key)', async () => {
  resetMemoryBurstBucketsForTest();
  const convId = '11111111-1111-4111-8111-111111111111';
  const db = createMockDbClient({
    conversations: {
      [convId]: { id: convId, user_id: 'student-1', title: 'GST Question', language: 'en', subject: 'Taxation and GST', mode: 'tutor' }
    },
    messages: [
      { conversation_id: convId, user_id: 'student-1', role: 'user', question: 'What is Output GST?', response: '' },
      { conversation_id: convId, user_id: 'student-1', role: 'assistant', question: 'What is Output GST?', response: 'Tax collected on sales.' }
    ]
  });

  // Unauthenticated caller rejected with 401
  const unauthHandler = createAiTutorHandler({
    authenticateRequest: async () => ({ ok: false, status: 401, code: 'UNAUTHORIZED', message: 'Sign in required' }),
    verifyConversationOwnership: async () => ({ ok: false, status: 403, code: 'FORBIDDEN', message: 'Forbidden' }),
    createSupabaseUsageStore: () => null,
    callGeminiJson
  });
  const res401 = await unauthHandler(new Request('https://fn.test/ai-tutor', { method: 'POST', body: '{}' }));
  assert.equal(res401.status, 401);

  // Cross-user conversation hijacking rejected with 403
  const forbiddenHandler = createAiTutorHandler({
    authenticateRequest: async () => ({ ok: true, user: { id: 'student-2' }, supabaseUserClient: db, serviceClient: db }),
    verifyConversationOwnership: async (_c, cid, uid) =>
      db.conversations.get(cid)?.user_id === uid
        ? { ok: true, conversation: db.conversations.get(cid) }
        : { ok: false, status: 403, code: 'FORBIDDEN_CONVERSATION', message: 'Denied' },
    createSupabaseUsageStore: () => null,
    callGeminiJson
  });
  const res403 = await forbiddenHandler(
    new Request('https://fn.test/ai-tutor', {
      method: 'POST',
      body: JSON.stringify({ question: 'Follow up', conversationId: convId })
    })
  );
  assert.equal(res403.status, 403);

  // Multi-turn follow-up passes prior conversation turns to Gemini & persists new messages
  let capturedContents = [];
  const okTutorHandler = createAiTutorHandler({
    authenticateRequest: async () => ({ ok: true, user: { id: 'student-1' }, supabaseUserClient: db, serviceClient: db }),
    verifyConversationOwnership: async (_c, cid, uid) =>
      db.conversations.get(cid)?.user_id === uid
        ? { ok: true, conversation: db.conversations.get(cid) }
        : { ok: false, status: 403, code: 'FORBIDDEN_CONVERSATION', message: 'Denied' },
    createSupabaseUsageStore: (c) => ({
      async getProfileTier() { return { isPremiumOrAdmin: false }; },
      async countRecentUsage() { return { count: 0, error: null }; },
      async insertUsage(row) {
        const res = c.from('ai_usage').insert(row);
        return (await res.select().single()).data;
      },
      async updateUsageStatus(id, s) {
        await c.from('ai_usage').update({ status: s }).eq('id', id);
      }
    }),
    callGeminiJson: async (opts) => {
      capturedContents = opts.contents;
      return {
        ok: true,
        model: DEFAULT_GEMINI_MODEL,
        rawText: '{}',
        data: {
          title: 'Input vs Output GST Follow-up',
          summary: 'Net GST = Output GST - Input Tax Credit',
          explanation: 'Set off IGST first.',
          steps: ['Compute Output GST', 'Subtract ITC'],
          formulasUsed: ['Net GST = Output GST - ITC'],
          practicalExample: '25,200 - 18,000 = 7,200',
          accountingTable: {
            headers: ['Particulars', 'Dr. (Rs.)', 'Cr. (Rs.)'],
            rows: [
              ['Output GST A/c Dr.', '25,200', '—'],
              ['To Input GST A/c', '—', '18,000'],
              ['To Electronic Cash Ledger A/c', '—', '7,200']
            ]
          },
          clarifyingQuestions: [],
          followUpSuggestions: ['Show IGST priority order']
        }
      };
    }
  });

  const resOk = await okTutorHandler(
    new Request('https://fn.test/ai-tutor', {
      method: 'POST',
      body: JSON.stringify({ question: 'How do I offset ITC against it?', conversationId: convId, language: 'ta' })
    })
  );
  assert.equal(resOk.status, 200);
  const bodyOk = await resOk.json();
  assert.equal(bodyOk.ok, true);
  assert.equal(bodyOk.programmaticVerification.passed, true);
  assert.equal(capturedContents.length, 3); // 2 prior turns + 1 follow-up
  assert.equal(db.messages.length, 4);
  assert.equal(db.usageRows[0].status, 'success');
});

test('9. Edge Function Handlers — Solver, Scanner (No Auto-Solve), Error Detective', async () => {
  resetMemoryBurstBucketsForTest();
  const db = createMockDbClient();
  const authOk = async () => ({ ok: true, user: { id: 'student-1' }, supabaseUserClient: db, serviceClient: db });
  const noopStore = () => null;

  // Scanner strictly returns confirmed: false and never solves
  const scannerHandler = createScannerHandler({
    authenticateRequest: authOk,
    createSupabaseUsageStore: noopStore,
    callGeminiJson: async () => ({
      ok: true,
      model: DEFAULT_GEMINI_MODEL,
      rawText: '{}',
      data: {
        isAccountingContent: true,
        extractedText: 'Calculate depreciation on Rs. 1,00,000 at 10% SLM.',
        detectedTablesMarkdown: '',
        detectedCategory: 'Depreciation',
        confidence: 'high',
        legibilityWarnings: []
      }
    })
  });

  const scanRes = await scannerHandler(
    new Request('https://fn.test/ai-question-scanner', {
      method: 'POST',
      body: JSON.stringify({ imageBase64: VALID_PNG_BASE64, mimeType: 'image/png', fileName: 'q1.png' })
    })
  );
  assert.equal(scanRes.status, 200);
  const scanJson = await scanRes.json();
  assert.equal(scanJson.extraction.confirmed, false);
  assert.equal(scanJson.solution, undefined);

  // Solver runs full 8 sections & programmatic verification
  const solverHandler = createSolverHandler({
    authenticateRequest: authOk,
    verifyConversationOwnership: async () => ({ ok: false, status: 403, code: 'FORBIDDEN', message: 'No' }),
    createSupabaseUsageStore: noopStore,
    callGeminiJson: async () => ({
      ok: true,
      model: DEFAULT_GEMINI_MODEL,
      rawText: '{}',
      data: {
        detectedCategory: 'Depreciation',
        needsClarification: false,
        clarificationQuestions: [],
        questionAnalysis: 'Compute annual SLM depreciation.',
        givenInformation: ['Cost = Rs. 1,00,000', 'Rate = 10% p.a.'],
        accountingConcept: 'Straight Line Method charges uniform depreciation on original cost.',
        relevantFormula: 'Annual Depreciation = Cost × Rate',
        stepByStepCalculation: ['1,00,000 × 10% = Rs. 10,000'],
        properAccountingFormat: {
          headers: ['Particulars', 'Dr. (Rs.)', 'Cr. (Rs.)'],
          rows: [
            ['Depreciation A/c Dr.', '10,000', '—'],
            ['To Machinery A/c', '—', '10,000']
          ]
        },
        finalAnswer: 'Annual Depreciation = Rs. 10,000',
        simpleExplanation: 'Same Rs. 10,000 is charged every year.'
      }
    })
  });
  const solveRes = await solverHandler(
    new Request('https://fn.test/ai-accounting-solver', {
      method: 'POST',
      body: JSON.stringify({ question: 'Calculate depreciation on Rs. 1,00,000 at 10% SLM.', category: 'Depreciation' })
    })
  );
  assert.equal(solveRes.status, 200);
  const solveJson = await solveRes.json();
  assert.equal(solveJson.programmaticVerification.passed, true);

  // Error Detective recognizes alternative valid treatments without false errors
  const detectiveHandler = createErrorDetectiveHandler({
    authenticateRequest: authOk,
    createSupabaseUsageStore: noopStore,
    callGeminiJson: async () => ({
      ok: true,
      model: DEFAULT_GEMINI_MODEL,
      rawText: '{}',
      data: {
        verdict: 'alternative_valid_treatment',
        verdictSummary: 'Your split two-entry approach is an alternative valid accounting treatment.',
        debitCreditCheck: 'All Dr/Cr postings satisfy personal and real account rules.',
        identifiedErrors: [],
        alternativeValidTreatments: ['Splitting credit sale and immediate cash receipt into two entries is valid.'],
        correctedCalculations: ['Meena Dr 20,000 / Sales Cr 20,000; Cash Dr 10,000 / Meena Cr 10,000'],
        correctedTable: null,
        correctAnswer: 'Net effect: Cash Dr. 10,000, Meena Dr. 10,000, Sales Cr. 20,000',
        learningSuggestions: ['You may also combine into a compound entry to save exam time.']
      }
    })
  });
  const detRes = await detectiveHandler(
    new Request('https://fn.test/ai-error-detective', {
      method: 'POST',
      body: JSON.stringify({
        question: 'Sold goods to Meena Rs. 20,000 and received Rs. 10,000 cash.',
        studentAnswer: 'Meena Dr 20,000 To Sales 20,000; Cash Dr 10,000 To Meena 10,000'
      })
    })
  );
  assert.equal(detRes.status, 200);
  const detJson = await detRes.json();
  assert.equal(detJson.report.verdict, 'alternative_valid_treatment');
  assert.equal(detJson.report.identifiedErrors.length, 0);
});

test('10. Security, RLS, HTML Integrity & JS Syntax Verification', () => {
  const dirsToScan = [ROOT_DIR, path.join(ROOT_DIR, 'js')];
  for (const dir of dirsToScan) {
    for (const entry of fs.readdirSync(dir)) {
      if (!entry.endsWith('.js') && !entry.endsWith('.html')) continue;
      const fullPath = path.join(dir, entry);
      const content = fs.readFileSync(fullPath, 'utf8');

      // No real Google API key or secret assignment in frontend
      assert.ok(!/AIza[0-9A-Za-z_-]{20,}/.test(content), `Found Google API key pattern in ${entry}`);
      assert.ok(!/Deno\.env\.get/.test(content), `Found Deno.env.get in frontend file ${entry}`);
      assert.ok(!/SUPABASE_SERVICE_ROLE_KEY/i.test(content), `Found service role env key in frontend ${entry}`);
      assert.ok(!/GEMINI_API_KEY\s*[:=]\s*['"][A-Za-z0-9_-]{16,}['"]/.test(content), `Found assigned GEMINI_API_KEY in ${entry}`);

      if (entry.endsWith('.js')) {
        execFileSync(process.execPath, ['--check', fullPath], { stdio: 'pipe' });
      }
    }
  }

  // Verify SQL migration defines all 3 tables with RLS, FKs, and indexes
  const sql = fs.readFileSync(
    path.join(ROOT_DIR, 'supabase', 'migrations', '20261205_phase3_ai_tables.sql'),
    'utf8'
  );
  for (const table of ['ai_conversations', 'ai_messages', 'ai_usage']) {
    assert.ok(sql.includes(`CREATE TABLE IF NOT EXISTS public.${table}`), `Missing table ${table}`);
    assert.ok(sql.includes(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`), `RLS not enabled on ${table}`);
    assert.ok(sql.includes(`REVOKE ALL ON public.${table} FROM anon`), `anon not revoked on ${table}`);
  }
  assert.ok(sql.includes('REVOKE INSERT, UPDATE, DELETE ON public.ai_usage FROM authenticated'));
  assert.ok(sql.includes('REFERENCES public.ai_conversations(id) ON DELETE CASCADE'));
  assert.ok(sql.includes('CREATE INDEX IF NOT EXISTS idx_ai_conversations_user_updated'));
  assert.ok(sql.includes('CREATE INDEX IF NOT EXISTS idx_ai_messages_conv_created'));
  assert.ok(sql.includes('CREATE INDEX IF NOT EXISTS idx_ai_usage_user_created'));

  // Verify required Phase 3 HTML pages & referenced scripts/stylesheets exist
  const requiredHtml = ['tutor.html', 'solver.html', 'question-scanner.html', 'error-detective.html'];
  for (const page of requiredHtml) {
    const htmlPath = path.join(ROOT_DIR, page);
    assert.ok(fs.existsSync(htmlPath), `Missing page ${page}`);
    const html = fs.readFileSync(htmlPath, 'utf8');
    assert.ok(html.includes('class="auth-pending"'), `${page} missing auth-pending gate`);
    assert.ok(!html.includes('data-allow-guest="true"'), `${page} should require login`);

    const refs = [...html.matchAll(/(?:src|href)="(js\/[^"]+|css\/[^"]+|assets\/[^"]+)"/g)].map((m) => m[1]);
    for (const relRef of refs) {
      assert.ok(fs.existsSync(path.join(ROOT_DIR, relRef)), `${page} references missing asset: ${relRef}`);
    }
  }
});

test('11. DOM ID Bindings & Phase 2 Accounting Engine Preservation', async () => {
  const { createRequire } = await import('node:module');
  const require = createRequire(import.meta.url);
  const engine = require('../js/accounting-engine.js');

  const journalRes = engine.generateJournalEntry({
    debitAccount: 'Cash A/c',
    creditAccount: 'Capital A/c',
    amount: 50000
  });
  assert.equal(journalRes.ok, true);

  const depRes = engine.computeDepreciationSchedule({
    method: 'SLM',
    assetCost: 100000,
    scrapValue: 10000,
    usefulLife: 5
  });
  assert.equal(depRes.ok, true);
  assert.equal(depRes.yearOneDepreciation, 18000);

  const pairs = [
    ['tutor.html', 'js/tutor.js'],
    ['solver.html', 'js/solver.js'],
    ['question-scanner.html', 'js/question-scanner.js'],
    ['error-detective.html', 'js/error-detective.js']
  ];

  for (const [htmlFile, jsFile] of pairs) {
    const html = fs.readFileSync(path.join(ROOT_DIR, htmlFile), 'utf8');
    const js = fs.readFileSync(path.join(ROOT_DIR, jsFile), 'utf8');

    const rawIds = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    const uniqueIds = new Set(rawIds);
    assert.equal(rawIds.length, uniqueIds.size, `Duplicate element ID found in ${htmlFile}`);

    for (const match of js.matchAll(/getElementById\('([^']+)'\)/g)) {
      const targetId = match[1];
      if (targetId.startsWith('retry')) continue; // dynamically injected retry buttons
      assert.ok(uniqueIds.has(targetId), `${jsFile} references missing DOM id "${targetId}" in ${htmlFile}`);
    }
  }
});

