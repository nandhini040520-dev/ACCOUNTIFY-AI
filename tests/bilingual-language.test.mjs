/**
 * Accountify AI — Bilingual Tamil & English Medium Verification Suite
 * Verifies all 15 language-system requirements:
 *  1. Pure EN vs Pure TA switching without mixed-language stacking
 *  2. Mock exam Tamil questions, options, localized titles, and Section 2 result labels
 *  3. Mid-exam language switch preserving canonical `activeAnswers`
 *  4. Formulas 10-field bilingual EN/TA metadata & numeric integrity
 *  5. Strict AI prompts (`prompts.ts`) & `ai-exam-evaluator` Tamil objective feedback
 *  6. Login/logout `preferred_language` sync & SQL bilingual migration schema
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { getLanguageDirectives } from '../supabase/functions/_shared/prompts.ts';
import { createExamEvaluatorHandler } from '../supabase/functions/ai-exam-evaluator/handler.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function loadBrowserScript(relPath, extraGlobals = {}) {
  const storage = new Map();
  const listeners = new Map();
  const domElements = extraGlobals.domElements || [];
  const context = {
    window: null,
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k)
    },
    sessionStorage: {
      getItem: (k) => null,
      setItem: () => {},
      removeItem: () => {}
    },
    document: {
      documentElement: { setAttribute: () => {}, lang: 'en' },
      addEventListener: () => {},
      querySelectorAll: (sel) => {
        if (sel === '[data-i18n]') return domElements.filter((el) => el.dataset.i18n);
        if (sel === '[data-i18n-placeholder]') return domElements.filter((el) => el.dataset.i18nPlaceholder);
        if (sel === '[data-lang-switch]') return [];
        return [];
      },
      querySelector: () => null
    },
    CustomEvent: function CustomEvent(type, init = {}) {
      return { type, detail: init.detail || {} };
    },
    dispatchEvent: (ev) => {
      const fns = listeners.get(ev.type) || [];
      fns.forEach((fn) => fn(ev));
    },
    addEventListener: (type, fn) => {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    console,
    ...extraGlobals
  };
  context.window = context;
  vm.createContext(context);
  const code = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  vm.runInContext(code, context, { filename: relPath });
  return { context, storage };
}

test('1. i18n dictionary provides pure EN and pure TA translations with no mixed nav labels', () => {
  const domEl = {
    dataset: { i18n: 'result.breakdown_title' },
    textContent: '',
    getAttribute: (k) => (k === 'data-i18n' ? 'result.breakdown_title' : null)
  };
  const { context, storage } = loadBrowserScript('js/i18n.js', { domElements: [domEl] });
  const i18n = context.AccountifyI18n;
  assert.ok(i18n, 'AccountifyI18n should initialize');

  // Verify no mixed EN+TA navigation strings remain
  const taNavOverview = i18n.TRANSLATIONS.ta['nav.overview'];
  assert.equal(taNavOverview, 'முகப்பு');
  assert.ok(!/[A-Za-z]/.test(taNavOverview), 'Tamil overview label should not mix English words');

  // Verify Section 2 critical keys exist in both EN and TA
  const criticalKeys = [
    'result.evaluated',
    'result.time_used',
    'result.marks_obtained',
    'result.objective_complete',
    'result.view_analytics',
    'result.all_mock_tests',
    'result.breakdown_title',
    'result.your_answer',
    'result.evaluation_feedback',
    'result.expected_key',
    'result.explanation',
    'exam.quick_unit_assessment',
    'practice.check_answer',
    'practice.eval_title',
    'formula.variables_meaning',
    'formula.check_answer',
    'formula.working_solution'
  ];

  for (const key of criticalKeys) {
    assert.ok(i18n.TRANSLATIONS.en[key], `Missing EN key: ${key}`);
    assert.ok(i18n.TRANSLATIONS.ta[key], `Missing TA key: ${key}`);
    assert.notEqual(i18n.TRANSLATIONS.en[key], i18n.TRANSLATIONS.ta[key], `EN and TA must differ for ${key}`);
  }

  // Switch to Tamil and check DOM update + storage persistence
  i18n.setLanguage('ta');
  assert.equal(i18n.getLanguage(), 'ta');
  assert.equal(storage.get('accountify_lang_v1'), 'ta');
  assert.equal(domEl.textContent, 'ஒவ்வொரு வினாவிற்குமான விரிவான மதிப்பீடு');

  // Switch back to English
  i18n.setLanguage('en');
  assert.equal(i18n.getLanguage(), 'en');
  assert.equal(domEl.textContent, 'Detailed Question-by-Question Breakdown');
});

test('2. Exam bank contains 10 subjects with Tamil names, Business Math/Stats questions, and Tamil options', () => {
  const { context } = loadBrowserScript('js/exam-data.js');
  const bank = context.AccountifyExamBank;
  assert.ok(bank, 'AccountifyExamBank should load');
  assert.equal(bank.EXAM_SUBJECTS.length, 10, 'Must preserve 10 core exam subjects');

  for (const subj of bank.EXAM_SUBJECTS) {
    assert.ok(subj.title && subj.title_ta, `Subject ${subj.id} must have title and title_ta`);
  }

  // Quick Unit Assessment title & description
  const quickPattern = (bank.EXAM_PATTERNS || []).find((p) => p.id === 'quick-unit-25');
  assert.ok(quickPattern && quickPattern.title_ta, 'quick-unit-25 pattern needs title_ta');
  assert.ok(quickPattern && quickPattern.description_ta, 'quick-unit-25 pattern needs description_ta');

  // Business Mathematics & Business Statistics questions exist in Tamil + English
  const mathQs = bank.EXAM_QUESTIONS.filter((q) => q.subject_id === 'business-mathematics');
  const statsQs = bank.EXAM_QUESTIONS.filter((q) => q.subject_id === 'business-statistics');
  assert.ok(mathQs.length >= 2, 'Business Mathematics bilingual questions missing');
  assert.ok(statsQs.length >= 2, 'Business Statistics bilingual questions missing');
  assert.ok(mathQs.every((q) => q.question_en && q.question_ta), 'Business Math questions need question_ta');
  assert.ok(statsQs.every((q) => q.question_en && q.question_ta), 'Business Stats questions need question_ta');

  // All MCQs / True-False have matching options_ta length & correct_answer_ta
  const objectiveQs = bank.EXAM_QUESTIONS.filter((q) => {
    const opts = q.options_json || q.options || [];
    return Array.isArray(opts) && opts.length > 0;
  });
  assert.ok(objectiveQs.length > 10, `Expected >10 objective questions, got ${objectiveQs.length}`);
  for (const q of objectiveQs) {
    const opts = q.options_json || q.options || [];
    assert.ok(q.question_ta, `Question ${q.id} missing question_ta`);
    assert.ok(Array.isArray(q.options_ta), `Question ${q.id} missing options_ta`);
    assert.equal(q.options_ta.length, opts.length, `Question ${q.id} options_ta length mismatch`);
    assert.ok(q.correct_answer_ta, `Question ${q.id} missing correct_answer_ta`);
  }
});

test('3. Curriculum mockTests provide complete Tamil questions, options, answers, and explanations', () => {
  const { context } = loadBrowserScript('js/curriculum-data.js');
  const tests = context.AccountifyCurriculum.mockTests || [];
  assert.ok(tests.length >= 3, 'Expected seeded curriculum mock tests');

  for (const t of tests) {
    for (const q of (t.questions || [])) {
      const baseOpts = q.options_json || q.options || [];
      assert.ok(q.question_ta || q.prompt_ta, `Curriculum question ${q.id} missing question_ta/prompt_ta`);
      if (baseOpts.length > 0) {
        assert.ok(Array.isArray(q.options_ta) && q.options_ta.length === baseOpts.length, `Curriculum question ${q.id} options_ta mismatch`);
        assert.ok(q.correct_answer_ta, `Curriculum question ${q.id} missing correct_answer_ta`);
      }
      assert.ok(q.explanation_ta, `Curriculum question ${q.id} missing explanation_ta`);
    }
  }
});

test('4. Formulas catalog contains 19 methods with complete Tamil explanations and preserved math values', () => {
  const { context } = loadBrowserScript('js/formulas-data.js');
  const catalog = context.AccountifyFormulasCatalog || [];
  assert.equal(catalog.length, 19, 'Expected 19 accounting formulas');

  for (const f of catalog) {
    assert.ok(f.name_en && f.name_ta, `Formula ${f.id} needs bilingual names`);
    assert.ok(f.category_ta, `Formula ${f.id} missing category_ta`);
    assert.ok(f.unit_label_ta, `Formula ${f.id} missing unit_label_ta`);
    assert.ok(f.chapter_name_ta, `Formula ${f.id} missing chapter_name_ta`);
    assert.ok(Array.isArray(f.variables_ta_json) && f.variables_ta_json.length > 0, `Formula ${f.id} missing variables_ta_json`);
    assert.ok(Array.isArray(f.steps_ta_json) && f.steps_ta_json.length > 0, `Formula ${f.id} missing steps_ta_json`);
    assert.ok(f.worked_example_ta, `Formula ${f.id} missing worked_example_ta`);
    assert.ok(f.practice_question_ta, `Formula ${f.id} missing practice_question_ta`);
    assert.ok(f.final_answer_text_ta, `Formula ${f.id} missing final_answer_text_ta`);
    assert.ok(f.practice_solution_ta, `Formula ${f.id} missing practice_solution_ta`);
    assert.equal(typeof f.practice_answer, 'number', `Formula ${f.id} numeric practice_answer must remain numeric`);
  }
});

test('5. AI prompt builder enforces strict single-language directives for Tamil and English', () => {
  const taDirective = getLanguageDirectives('ta');
  assert.match(taDirective, /Respond entirely in clear, grammatically correct Tamil\./);
  assert.match(taDirective, /Do not mix English paragraphs into the response\./);
  assert.match(taDirective, /Tamil accounting terminology/i);

  const enDirective = getLanguageDirectives('en');
  assert.match(enDirective, /Respond entirely in clear academic English\./);
  assert.match(enDirective, /OUTPUT LANGUAGE: ENGLISH MEDIUM\./);
});

test('6. Server ai-exam-evaluator returns pure Tamil overall remark and objective grading when language is ta', async () => {
  const attemptRow = {
    id: 'attempt-ta-1',
    user_id: 'student-ta-1',
    test_id: 'test-1',
    subject_id: 'financial-accounting',
    started_at: new Date(Date.now() - 120000).toISOString(),
    status: 'in_progress'
  };
  const fakeDb = {
    from(table) {
      const q = {
        select: () => q,
        eq: () => q,
        neq: () => q,
        gte: () => q,
        insert: () => ({ select: () => ({ single: async () => ({ data: { id: 'u1' }, error: null }) }) }),
        update: () => ({ eq: () => ({ eq: () => ({ eq: async () => ({ error: null }), then: (r) => r({ error: null }) }), then: (r) => r({ error: null }) }) }),
        upsert: async () => ({ error: null }),
        maybeSingle: async () => {
          if (table === 'profiles') return { data: { role: 'student', subscription_tier: 'free', subscription_status: 'inactive' }, error: null };
          if (table === 'mock_test_attempts') return { data: attemptRow, error: null };
          if (table === 'mock_tests') return { data: { reveal_answers_at: null }, error: null };
          return { data: null, error: null };
        },
        then: (r) => r({ count: 0, data: null, error: null })
      };
      return q;
    }
  };

  const handler = createExamEvaluatorHandler({
    authenticateRequest: async () => ({
      ok: true,
      user: { id: 'student-ta-1', email: 'ta@example.com' },
      supabaseUserClient: fakeDb,
      serviceClient: fakeDb
    }),
    createSupabaseUsageStore: () => null,
    callConfiguredAiJson: async () => ({ ok: false, status: 500, code: 'UNUSED', message: 'unused', provider: 'gemini' })
  });

  const res = await handler(new Request('https://fn.local', {
    method: 'POST',
    headers: { Authorization: 'Bearer fake-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      attemptId: 'attempt-ta-1',
      language: 'ta',
      subjectName: 'நிதிக் கணக்கியல்',
      items: [
        {
          questionKey: 'q1',
          questionType: 'mcq',
          questionText: 'இருப்புநிலைக் குறிப்பில் காட்டப்படுவது எது?',
          maxMarks: 2,
          correctAnswer: 'Assets and Liabilities',
          studentAnswer: 'Assets and Liabilities',
          explanation: 'இருப்புநிலைக் குறிப்பு சொத்துகள் மற்றும் பொறுப்புகளைக் காட்டுகிறது.'
        }
      ]
    })
  }));

  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.overallRemark, 'புறவய வினா மதிப்பீடு முடிந்தது.');
  assert.equal(body.marksObtained, 2);
});

test('7. mock-tests.js preserves answers mid-exam on language switch & localizes all Section 2 result labels', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js/mock-tests.js'), 'utf8');
  assert.match(src, /lastResultPayload/, 'mock-tests.js must cache lastResultPayload for instant re-rendering');
  assert.match(src, /result\.breakdown_title/, 'mock-tests.js must use i18n breakdown title key');
  assert.match(src, /result\.expected_key/, 'mock-tests.js must use i18n expected answer key label');
  assert.match(src, /result\.evaluation_feedback/, 'mock-tests.js must use i18n feedback label');
  assert.match(src, /result\.view_analytics/, 'mock-tests.js must use i18n View Exam Analytics button');
  assert.match(src, /result\.all_mock_tests/, 'mock-tests.js must use i18n All Mock Tests button');
  assert.match(src, /result\.objective_complete/, 'mock-tests.js must localize Objective grading complete');
  assert.match(src, /saveCurrentAnswer\(false\)/, 'mock-tests.js must capture current answer before language re-render');
  assert.match(src, /getLocalizedQuestionOptions/, 'mock-tests.js must localize MCQ options while retaining canonical values');
});

test('8. Language persistence & pure-mode guards wired across auth-guard, main, formulas, subjects, practice, analytics, and dashboard', () => {
  const mainSrc = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');
  assert.match(mainSrc, /\[data-public-lang\]/, 'Public navbar must wire data-public-lang toggle buttons');
  assert.match(mainSrc, /accountify_lang_manual_override/, 'Manual toggle must record session override');

  const guardSrc = fs.readFileSync(path.join(ROOT, 'js/auth-guard.js'), 'utf8');
  assert.match(guardSrc, /preferred_language/, 'auth-guard must restore and persist profile.preferred_language');
  assert.match(guardSrc, /sessionStorage\.removeItem\('accountify_lang_manual_override'\)/, 'signOut must clear manual override so next login restores DB preference');

  const formulasSrc = fs.readFileSync(path.join(ROOT, 'js/formulas.js'), 'utf8');
  assert.ok(!/titleSecondary/.test(formulasSrc), 'formulas.js must not stack secondary mixed language titles');
  assert.match(formulasSrc, /variables_ta_json/, 'formulas.js must render Tamil variables in ta mode');

  const subjectsSrc = fs.readFileSync(path.join(ROOT, 'js/subjects.js'), 'utf8');
  assert.ok(!/explanationSecondary/.test(subjectsSrc), 'subjects.js must not stack secondary mixed language explanations');

  const practiceSrc = fs.readFileSync(path.join(ROOT, 'js/practice-panel.js'), 'utf8');
  assert.match(practiceSrc, /lastEvalPayload/, 'practice-panel.js must re-render AI report on language switch');

  const analyticsSrc = fs.readFileSync(path.join(ROOT, 'js/exam-analytics.js'), 'utf8');
  assert.match(analyticsSrc, /accountify:language-changed/, 'exam-analytics.js must react to language switching');
});

test('9. SQL bilingual migration and schema declare all bilingual EN/TA columns safely', () => {
  const migrationSql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/20261211_bilingual_ta_en_columns.sql'), 'utf8');
  const schemaSql = fs.readFileSync(path.join(ROOT, 'supabase/schema.sql'), 'utf8');

  const requiredColumns = [
    'options_ta',
    'correct_answer_ta',
    'answer_en',
    'answer_ta',
    'explanation_en',
    'explanation_ta',
    'formula_en',
    'formula_ta',
    'overall_remark_ta',
    'business-mathematics',
    'business-statistics'
  ];

  for (const col of requiredColumns) {
    assert.ok(migrationSql.includes(col), `Migration missing bilingual symbol/column: ${col}`);
    assert.ok(schemaSql.includes(col), `schema.sql missing bilingual symbol/column: ${col}`);
  }
});
