/**
 * Accountify AI — Comprehensive Phase 5 Verification Suite
 * Executes offline/mocked unit & integration checks via Node native test runner:
 *  1. `ai-exam-evaluator` handler: auth, ownership, objective grading, AI step-marking, mark clamping, blank short-circuit, `reveal_answers_at` gating, DB persistence
 *  2. `ai-paper-extractor` handler: strict `role === 'admin'` guard, validation, admin-review sanitization
 *  3. Bilingual 10-Subject Exam Bank (`js/exam-data.js`): 10 subjects, 50 units, 9 question types, academic transparency
 *  4. Timed Exam Builder & Refresh Timer Math (`js/mock-tests.js`)
 *  5. Real-Data Analytics Engine (`js/content-service.js`): zero fake defaults + accurate unit/subject metrics
 *  6. SQL Migration & Schema Integrity: RLS, FKs, `exam-papers` storage bucket, extended `mock_tests`, Realtime
 *  7. HTML DOM Bindings, Navigation & Security Secret Scan
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import {
  gradeObjectiveExamAnswer,
  canRevealAnswersNow,
  createExamEvaluatorHandler
} from '../supabase/functions/ai-exam-evaluator/handler.ts';
import {
  sanitizeExtractedQuestions,
  createPaperExtractorHandler
} from '../supabase/functions/ai-paper-extractor/handler.ts';
import {
  computeStudentExamAnalytics,
  computeRemainingSecondsFromExpiry,
  buildQuestionPoolFromCatalog
} from '../js/exam-helpers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function loadBrowserScript(relPath) {
  const context = {
    window: {},
    document: { addEventListener: () => {} },
    console
  };
  context.window = context;
  vm.createContext(context);
  const code = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  vm.runInContext(code, context, { filename: relPath });
  return context;
}

function createFakeExamDb({ role = 'student', attemptOwnerId = 'user-1' } = {}) {
  const updatedAttempts = [];
  const updatedAnswers = [];
  const updatedPapers = [];

  const client = {
    from(table) {
      let currentFilters = {};
      const q = {
        select() { return q; },
        eq(col, val) {
          currentFilters[col] = val;
          return q;
        },
        neq() { return q; },
        gte() { return q; },
        insert(row) {
          return {
            select() { return { single: async () => ({ data: { id: 'usage-1', ...row }, error: null }) }; }
          };
        },
        update(payload) {
          return {
            eq(c1, v1) {
              if (table === 'mock_test_attempts') updatedAttempts.push({ payload, where: { [c1]: v1 } });
              if (table === 'mock_test_answers') updatedAnswers.push({ payload, where: { [c1]: v1 } });
              if (table === 'exam_papers') updatedPapers.push({ payload, where: { [c1]: v1 } });
              return {
                eq() {
                  return {
                    eq: async () => ({ data: null, error: null }),
                    then(resolve) { resolve({ data: null, error: null }); }
                  };
                },
                then(resolve) { resolve({ data: null, error: null }); }
              };
            }
          };
        },
        maybeSingle: async () => {
          if (table === 'profiles') return { data: { role, subscription_tier: 'free', subscription_status: 'inactive' }, error: null };
          if (table === 'mock_test_attempts') return { data: { id: 'att-1', user_id: attemptOwnerId }, error: null };
          return { data: null, error: null };
        },
        then(resolve) {
          resolve({ count: 0, data: null, error: null });
        }
      };
      return q;
    }
  };

  return { client, updatedAttempts, updatedAnswers, updatedPapers };
}

test('1. `ai-exam-evaluator` rejects unauthenticated calls & forbids cross-user attempt access', async () => {
  const db = createFakeExamDb({ attemptOwnerId: 'other-user-99' });
  const handler = createExamEvaluatorHandler({
    authenticateRequest: async (req) => {
      if (!req.headers.get('Authorization')) {
        return { ok: false, status: 401, code: 'UNAUTHORIZED', message: 'Auth required' };
      }
      return {
        ok: true,
        user: { id: 'user-1', email: 'student@college.edu' },
        supabaseUserClient: db.client,
        serviceClient: db.client
      };
    },
    createSupabaseUsageStore: () => null,
    callConfiguredAiJson: async () => ({ ok: false, status: 500, code: 'UNUSED', message: 'unused', provider: 'gemini' })
  });

  const unauthRes = await handler(new Request('https://fn.local', { method: 'POST', body: JSON.stringify({ items: [] }) }));
  assert.equal(unauthRes.status, 401);

  const crossUserRes = await handler(new Request('https://fn.local', {
    method: 'POST',
    headers: { Authorization: 'Bearer valid-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      attemptId: 'att-1',
      items: [{ questionKey: 'q1', questionType: 'mcq', maxMarks: 1, questionText: 'Q', studentAnswer: 'A', correctAnswer: 'A' }]
    })
  }));
  assert.equal(crossUserRes.status, 403);
});

test('2. `ai-exam-evaluator` grades objectives deterministically, evaluates subjective answers via AI step-marking & enforces reveal_answers_at', async () => {
  const db = createFakeExamDb({ attemptOwnerId: 'user-1' });
  let aiCallCount = 0;

  const handler = createExamEvaluatorHandler({
    authenticateRequest: async () => ({
      ok: true,
      user: { id: 'user-1', email: 'student@college.edu' },
      supabaseUserClient: db.client,
      serviceClient: db.client
    }),
    createSupabaseUsageStore: () => null,
    callConfiguredAiJson: async () => {
      aiCallCount += 1;
      return {
        ok: true,
        provider: 'gemini',
        model: 'gemini-3.8-flash',
        data: {
          overallRemark: 'Good journal format and correct working note.',
          evaluations: [
            {
              questionKey: 'q-journal',
              awardedMarks: 8, // Should be clamped cleanly to maxMarks = 5!
              usedVerifiedScheme: false,
              feedback: 'Correct debit & credit treatment.',
              strengths: ['Accrual applied'],
              improvements: ['Add narration'],
              stepBreakdown: [{ step: 'Journal Entry', maxMarks: 5, awardedMarks: 5 }]
            }
          ]
        }
      };
    }
  });

  const futureReveal = new Date(Date.now() + 86400000).toISOString();
  const res = await handler(new Request('https://fn.local', {
    method: 'POST',
    headers: { Authorization: 'Bearer valid-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      attemptId: 'att-1',
      subjectName: 'Financial Accounting',
      language: 'en',
      revealAnswersAt: futureReveal,
      items: [
        {
          questionKey: 'q-fill',
          questionType: 'fill_blank',
          unitNumber: 3,
          maxMarks: 2,
          questionText: 'Compute SLM depreciation',
          studentAnswer: '₹20000',
          correctAnswer: '20000',
          modelAnswer: 'Annual depreciation Rs. 20,000'
        },
        {
          questionKey: 'q-journal',
          questionType: 'journal_entry',
          unitNumber: 1,
          maxMarks: 5,
          questionText: 'Pass machinery journal entry',
          studentAnswer: 'Machinery A/c Dr 50000 To Cash 50000',
          modelAnswer: ''
        },
        {
          questionKey: 'q-blank-essay',
          questionType: 'long_answer',
          unitNumber: 5,
          maxMarks: 10,
          questionText: 'Explain Single Entry',
          studentAnswer: '   '
        }
      ]
    })
  }));

  assert.equal(res.status, 200);
  const payload = await res.json();
  assert.equal(aiCallCount, 1); // Blank essay skipped without calling AI!
  assert.equal(payload.totalMarks, 17);
  assert.equal(payload.marksObtained, 7); // 2 (fill) + 5 (clamped from 8 -> 5) + 0 (blank)
  assert.equal(payload.answersRevealed, false);
  assert.equal(payload.results[0].correctAnswer, null); // Locked until reveal_answers_at
  assert.equal(payload.results[1].isAiEstimated, true);
  assert.equal(payload.results[2].marksAwarded, 0);
  assert.ok(db.updatedAttempts.length >= 1);

  assert.equal(gradeObjectiveExamAnswer('₹1,250.00', '1250', 2).isCorrect, true);
  assert.equal(canRevealAnswersNow(futureReveal), false);
  assert.equal(canRevealAnswersNow(null), true);
});

test('3. `ai-paper-extractor` strictly requires admin role and marks extracted PYQs pending review', async () => {
  const studentDb = createFakeExamDb({ role: 'student' });
  const studentHandler = createPaperExtractorHandler({
    authenticateRequest: async () => ({
      ok: true,
      user: { id: 'stu-1' },
      supabaseUserClient: studentDb.client,
      serviceClient: studentDb.client
    }),
    createSupabaseUsageStore: () => null,
    callConfiguredAiJson: async () => ({ ok: false, status: 500, code: 'UNUSED', message: 'unused', provider: 'gemini' })
  });

  const deniedRes = await studentHandler(new Request('https://fn.local', {
    method: 'POST',
    headers: { Authorization: 'Bearer tok' },
    body: JSON.stringify({ rawText: 'Sample paper', subjectName: 'Auditing' })
  }));
  assert.equal(deniedRes.status, 403);

  const adminDb = createFakeExamDb({ role: 'admin' });
  const adminHandler = createPaperExtractorHandler({
    authenticateRequest: async () => ({
      ok: true,
      user: { id: 'adm-1' },
      supabaseUserClient: adminDb.client,
      serviceClient: adminDb.client
    }),
    createSupabaseUsageStore: () => null,
    callConfiguredAiJson: async () => ({
      ok: true,
      provider: 'gemini',
      model: 'gemini-3.8-flash',
      data: {
        detectedTitle: 'Corporate Accounting Nov 2024',
        extractionWarnings: ['Section C Q15 slightly faded'],
        extractedQuestions: [
          { unitNumber: 1, questionType: 'short_answer', marks: 5, questionText: 'Explain pro-rata allotment with an example.', confidence: 'high' }
        ]
      }
    })
  });

  const okRes = await adminHandler(new Request('https://fn.local', {
    method: 'POST',
    headers: { Authorization: 'Bearer tok' },
    body: JSON.stringify({ paperId: 'paper-1', rawText: 'Q1 Explain pro-rata allotment...', subjectName: 'Corporate Accounting' })
  }));
  assert.equal(okRes.status, 200);
  const body = await okRes.json();
  assert.equal(body.requiresAdminReview, true);
  assert.equal(body.extractedQuestions[0].is_verified, false);
  assert.equal(body.extractedQuestions[0].source_type, 'ai_generated_review');
  assert.equal(adminDb.updatedPapers.length, 1);
  assert.equal(sanitizeExtractedQuestions([{ questionText: 'hi' }]).length, 0);
});

test('4. Bilingual 10-Subject Exam Bank (`js/exam-data.js`) completeness & integrity', () => {
  const ctx = loadBrowserScript('js/exam-data.js');
  const bank = ctx.AccountifyExamBank;
  assert.ok(bank);

  const expectedSubjects = [
    'financial-accounting', 'corporate-accounting', 'cost-accounting',
    'management-accounting', 'partnership-accounting', 'advanced-accounting',
    'taxation-gst', 'financial-management', 'auditing', 'banking-finance'
  ];
  assert.equal(bank.EXAM_SUBJECTS.length, 10);
  expectedSubjects.forEach((id) => {
    const subj = bank.EXAM_SUBJECTS.find((s) => s.id === id);
    assert.ok(subj, `Missing exam subject ${id}`);
    assert.ok(subj.title_ta && subj.intro_ta, `Missing Tamil fields on ${id}`);
    const subjUnits = bank.EXAM_UNITS.filter((u) => u.subject_id === id);
    assert.equal(subjUnits.length, 5, `Expected 5 units for ${id}`);
  });

  const requiredTypes = [
    'mcq', 'true_false', 'fill_blank', 'short_answer', 'long_answer',
    'numerical', 'journal_entry', 'ledger', 'financial_statement'
  ];
  const presentTypes = new Set(bank.EXAM_QUESTIONS.map((q) => q.question_type));
  requiredTypes.forEach((t) => assert.ok(presentTypes.has(t), `Missing question type: ${t}`));

  // Practice bank must never impersonate verified official university PYQs
  bank.EXAM_QUESTIONS.forEach((q) => {
    assert.equal(q.is_verified, false);
    assert.equal(q.source_type, 'practice_bank');
  });
});

test('5. Refresh timer recovery & custom pattern question pool builder (`js/mock-tests.js`)', () => {
  const ctx = loadBrowserScript('js/exam-data.js');
  const bank = ctx.AccountifyExamBank;

  const now = 1_700_000_000_000;
  assert.equal(computeRemainingSecondsFromExpiry(new Date(now + 125_000).toISOString(), now), 125);
  assert.equal(computeRemainingSecondsFromExpiry(new Date(now - 5_000).toISOString(), now), 0);

  const unitPool = buildQuestionPoolFromCatalog(bank.EXAM_QUESTIONS, {
    subjectId: 'financial-accounting',
    unitNumber: 3,
    maxQuestions: 5
  });
  assert.ok(unitPool.length >= 1);
  unitPool.forEach((q) => assert.equal(q.subject_id, 'financial-accounting'));

  const patternPool = buildQuestionPoolFromCatalog(bank.EXAM_QUESTIONS, {
    subjectId: 'financial-accounting',
    pattern: bank.EXAM_PATTERNS[0] // Quick Unit Assessment
  });
  assert.ok(patternPool.length >= 2);
});

test('6. Real-Data Exam Analytics Engine (`computeStudentExamAnalytics`) prevents fake defaults & flags weak units', () => {
  const ctx = loadBrowserScript('js/exam-data.js');
  const subjects = ctx.AccountifyExamBank.EXAM_SUBJECTS;

  const emptyStats = computeStudentExamAnalytics({ subjects, attempts: [], answers: [] });
  assert.equal(emptyStats.completedCount, 0);
  assert.equal(emptyStats.averageScore, 0);
  assert.equal(emptyStats.highestScore, 0);
  assert.equal(emptyStats.recommendations[0].type, 'no_attempts');

  const realStats = computeStudentExamAnalytics({
    subjects,
    attempts: [
      { id: 'a1', subject_id: 'cost-accounting', test_title: 'Cost Sheet Test', status: 'evaluated', marks_obtained: 8, total_marks: 10, percentage: 80, time_taken_seconds: 600, duration_minutes: 20, created_at: '2026-12-01T10:00:00Z' },
      { id: 'a2', subject_id: 'taxation-gst', test_title: 'GST Mock', status: 'evaluated', marks_obtained: 4, total_marks: 10, percentage: 40, time_taken_seconds: 900, duration_minutes: 20, created_at: '2026-12-02T10:00:00Z' }
    ],
    answers: [
      { attempt_id: 'a1', unit_number: 1, marks_awarded: 8, max_marks: 10, is_correct: true },
      { attempt_id: 'a2', unit_number: 5, marks_awarded: 4, max_marks: 10, is_correct: false }
    ]
  });

  assert.equal(realStats.completedCount, 2);
  assert.equal(realStats.averageScore, 60);
  assert.equal(realStats.highestScore, 80);
  assert.equal(realStats.weakUnits[0].subjectId, 'taxation-gst');
  assert.equal(realStats.weakUnits[0].unitNumber, 5);
  assert.equal(realStats.strongUnits[0].subjectId, 'cost-accounting');
});

test('7. Phase 5 SQL Migration, Schema, DOM Bindings & Secret Security Scan', () => {
  const migrationSql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/20261207_phase5_exam_platform.sql'), 'utf8');
  const fullSql = fs.readFileSync(path.join(ROOT, 'supabase/schema.sql'), 'utf8');

  [
    'exam_subjects', 'exam_syllabus', 'exam_units', 'exam_papers', 'exam_questions',
    'mock_test_attempts', 'mock_test_answers', 'revision_plans', 'revision_progress',
    'reveal_answers_at', 'maximum_marks', 'exam-papers', 'ai-exam-evaluator', 'ai-paper-extractor',
    'ENABLE ROW LEVEL SECURITY', 'public.is_admin()', 'auth.uid() = user_id'
  ].forEach((token) => {
    assert.ok(migrationSql.includes(token), `Migration SQL missing: ${token}`);
    assert.ok(fullSql.includes(token), `Master schema.sql missing: ${token}`);
  });

  const pages = [
    { file: 'exam-preparation.html', markers: ['examPrepKpiGrid', 'examTabSubjects', 'examTabQuestions', 'examTabPapers', 'examTabAssistant', 'js/exam-data.js'] },
    { file: 'mock-tests.html', markers: ['customMockBuilderForm', 'testRunnerView', 'testResultsView', 'resumeActiveExamBtn', 'js/exam-data.js'] },
    { file: 'exam-analytics.html', markers: ['analyticsKpiGrid', 'analyticsSubjectChart', 'analyticsUnitBreakdown', 'js/exam-analytics.js'] },
    { file: 'revision-planner.html', markers: ['revisionPlanForm', 'revisionPlansContainer', 'js/revision-planner.js'] },
    { file: 'admin.html', markers: ['adminTabsNav', 'js/exam-data.js', 'js/admin.js'] }
  ];

  pages.forEach(({ file, markers }) => {
    const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
    markers.forEach((m) => assert.ok(html.includes(m), `${file} missing marker: ${m}`));
  });

  const phase5Files = [
    'js/exam-data.js', 'js/exam-preparation.js', 'js/mock-tests.js',
    'js/exam-analytics.js', 'js/revision-planner.js', 'js/admin.js',
    'js/content-service.js', 'supabase/functions/ai-exam-evaluator/handler.ts',
    'supabase/functions/ai-paper-extractor/handler.ts'
  ];
  const secretRegex = /(AIza[0-9A-Za-z\-_]{35}|service_role.*eyJ|nandhu@45gmail\.com)/i;
  phase5Files.forEach((rel) => {
    const txt = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal(secretRegex.test(txt), false, `Potential secret or hardcoded credential in ${rel}`);
  });
});
