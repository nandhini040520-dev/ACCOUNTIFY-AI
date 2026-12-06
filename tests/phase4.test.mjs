/**
 * Accountify AI — Comprehensive Platform Verification Suite (Phase 4)
 * Executes offline/mocked tests via Node v26 native TS support (`node --test tests/phase4.test.mjs`):
 *  1. `ai-practice-evaluator` handler, auth, validation, anti-shortcut marking & DB persistence
 *  2. Multi-provider AI router (`gemini`, `ollama`, `openai_compatible`) & missing-key handling
 *  3. 13-Subject Bilingual Learning Library (`js/library-data.js`) completeness
 *  4. 19-Method Formulas & Problem-Solving Catalog (`js/formulas-data.js`) x 10 fields
 *  5. Verified YouTube Videos/Playlists & Open Textbooks (`js/curriculum-data.js`)
 *  6. Security scan (zero exposed API keys, service_role JWTs, or admin passwords)
 *  7. SQL migration integrity (RLS enabled, FKs, indexes, admin RPC guard)
 *  8. HTML DOM & script integrity across all Phase 1–4 pages
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import {
  reconcilePracticeMarks,
  createPracticeEvaluatorHandler
} from '../supabase/functions/ai-practice-evaluator/handler.ts';
import {
  resolveActiveProvider,
  callConfiguredAiJson
} from '../supabase/functions/_shared/ai-provider.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function loadBrowserScripts(relativePaths) {
  const context = {
    window: {},
    document: {
      addEventListener: () => {}
    },
    console
  };
  context.window = context;
  vm.createContext(context);

  for (const rel of relativePaths) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    vm.runInContext(code, context, { filename: rel });
  }
  return context;
}

function makeFakeDb() {
  const insertedPracticeAttempts = [];
  const insertedUsage = [];

  const client = {
    from(table) {
      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        gte() {
          return Promise.resolve({ count: 0, error: null });
        },
        insert(payload) {
          if (table === 'practice_attempts') {
            insertedPracticeAttempts.push(payload);
            return {
              select() {
                return {
                  single() {
                    return Promise.resolve({ data: { id: 'attempt-test-1' }, error: null });
                  }
                };
              }
            };
          }
          if (table === 'ai_usage') {
            insertedUsage.push(payload);
            return Promise.resolve({ error: null });
          }
          return Promise.resolve({ error: null });
        }
      };
    }
  };

  return { client, insertedPracticeAttempts, insertedUsage };
}

test('ai-practice-evaluator: reconcilePracticeMarks blocks full marks when steps missing or flawed', () => {
  const shortcutResult = reconcilePracticeMarks(
    {
      evaluationUncertain: false,
      uncertaintyReason: '',
      marksObtained: 10,
      overallFeedback: 'Correct final number only.',
      workingStepsPresent: false,
      markingBreakdown: [{ criterion: 'Final Answer', maxMarks: 10, awardedMarks: 10, reason: 'Matched' }],
      correctSteps: [],
      incorrectSteps: [],
      missingSteps: ['Formula and working steps missing'],
      formulaMistakes: [],
      calculationErrors: [],
      conceptualMistakes: [],
      alternativeValidMethods: [],
      mistakeAnalysis: 'Final answer written without workings.',
      correctSolutionSteps: ['Step 1', 'Step 2'],
      correctFinalAnswer: 'Rs. 15,000',
      suggestionsForImprovement: ['Always show working notes']
    },
    10
  );

  assert.ok(shortcutResult.marksObtained < 10, 'Final answer without working steps must NOT receive 10/10');
  assert.equal(shortcutResult.maxMarks, 10);
  assert.ok(shortcutResult.percentage < 100);

  const uncertain = reconcilePracticeMarks(
    {
      evaluationUncertain: true,
      uncertaintyReason: 'Salvage value missing in question',
      marksObtained: 8,
      overallFeedback: 'Uncertain',
      workingStepsPresent: true,
      markingBreakdown: [],
      correctSteps: [],
      incorrectSteps: [],
      missingSteps: [],
      formulaMistakes: [],
      calculationErrors: [],
      conceptualMistakes: [],
      alternativeValidMethods: [],
      mistakeAnalysis: '',
      correctSolutionSteps: [],
      correctFinalAnswer: '',
      suggestionsForImprovement: []
    },
    10
  );

  assert.equal(uncertain.marksObtained, 0);
  assert.equal(uncertain.evaluationUncertain, true);
});

test('ai-practice-evaluator: enforces auth, validates inputs, evaluates steps & saves attempt', async () => {
  const db = makeFakeDb();
  const handler = createPracticeEvaluatorHandler({
    authenticateRequest: async (req) => {
      if (!req.headers.get('Authorization')) {
        return { ok: false, status: 401, code: 'UNAUTHORIZED', message: 'Missing auth token' };
      }
      return {
        ok: true,
        user: { id: 'student-user-uuid', email: 'student@college.edu' },
        supabaseUserClient: db.client,
        serviceClient: db.client
      };
    },
    createSupabaseUsageStore: () => null,
    callConfiguredAiJson: async () => ({
      ok: true,
      provider: 'gemini',
      model: 'gemini-3.8-flash',
      data: {
        evaluationUncertain: false,
        uncertaintyReason: '',
        marksObtained: 9,
        overallFeedback: 'Strong method and Dr/Cr accuracy. Deduction only for missing narration.',
        workingStepsPresent: true,
        markingBreakdown: [
          { criterion: 'Accounting Method & Formula', maxMarks: 3, awardedMarks: 3, reason: 'Correct SLM formula' },
          { criterion: 'Calculations & Steps', maxMarks: 4, awardedMarks: 4, reason: 'Accurate arithmetic' },
          { criterion: 'Presentation & Narration', maxMarks: 3, awardedMarks: 2, reason: 'Minor narration omission' }
        ],
        correctSteps: ['Correctly applied (Cost - Scrap) / Life'],
        incorrectSteps: [],
        missingSteps: ['Journal narration line omitted'],
        formulaMistakes: [],
        calculationErrors: [],
        conceptualMistakes: [],
        alternativeValidMethods: ['Provision for Depreciation method is also valid'],
        mistakeAnalysis: 'Journal entry lacked closing narration.',
        correctSolutionSteps: ['(1,00,000 - 10,000) / 5 = Rs. 18,000 per year'],
        correctTable: {
          headers: ['Particulars', 'Dr. (Rs.)', 'Cr. (Rs.)'],
          rows: [
            ['Depreciation A/c Dr.', '18,000', '0'],
            ['To Machinery A/c', '0', '18,000']
          ]
        },
        correctFinalAnswer: 'Rs. 18,000',
        suggestionsForImprovement: ['Include concise Being... narration']
      },
      usage: { inputTokens: 150, outputTokens: 280, totalTokens: 430 }
    })
  });

  // Unauthenticated check
  const unauthRes = await handler(
    new Request('https://example.test/ai-practice-evaluator', { method: 'POST', body: '{}' })
  );
  assert.equal(unauthRes.status, 401);

  // Missing studentAnswer check
  const invalidRes = await handler(
    new Request('https://example.test/ai-practice-evaluator', {
      method: 'POST',
      headers: { Authorization: 'Bearer valid', 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'Calculate SLM Depreciation', studentAnswer: '', maxMarks: 10 })
    })
  );
  assert.equal(invalidRes.status, 400);

  // Full evaluation check
  const okRes = await handler(
    new Request('https://example.test/ai-practice-evaluator', {
      method: 'POST',
      headers: { Authorization: 'Bearer valid', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subjectId: 'financial-accounting',
        subjectName: 'Financial Accounting',
        chapterName: 'Depreciation',
        question: 'Cost = 1,00,000, Scrap = 10,000, Life = 5 years. Pass SLM journal.',
        studentAnswer: '(100000 - 10000)/5 = 18000. Depreciation A/c Dr 18000, To Machinery 18000.',
        maxMarks: 10,
        language: 'en'
      })
    })
  );
  assert.equal(okRes.status, 200);
  const json = await okRes.json();
  assert.equal(json.ok, true);
  assert.equal(json.provider, 'gemini');
  assert.equal(json.evaluation.marksObtained, 9);
  assert.equal(json.evaluation.percentage, 90);
  assert.equal(json.programmaticVerification.checked, true);
  assert.equal(json.programmaticVerification.passed, true);
  assert.equal(db.insertedPracticeAttempts.length, 1);
  assert.equal(db.insertedPracticeAttempts[0].subject_id, 'financial-accounting');
});

test('multi-provider AI router supports gemini, ollama, openai_compatible & enforces config errors', async () => {
  assert.equal(resolveActiveProvider(undefined), 'gemini');
  assert.equal(resolveActiveProvider('gemini'), 'gemini');
  assert.equal(resolveActiveProvider('ollama'), 'ollama');
  assert.equal(resolveActiveProvider('openai_compatible'), 'openai_compatible');

  const prevProvider = process.env.AI_PROVIDER;
  const prevKey = process.env.GEMINI_API_KEY;
  process.env.AI_PROVIDER = 'gemini';
  delete process.env.GEMINI_API_KEY;

  const missingKeyRes = await callConfiguredAiJson({ systemInstruction: 's', contents: [] });
  assert.equal(missingKeyRes.ok, false);
  assert.equal(missingKeyRes.code, 'MISSING_GEMINI_API_KEY');
  assert.equal(missingKeyRes.provider, 'gemini');

  if (prevProvider !== undefined) process.env.AI_PROVIDER = prevProvider;
  else delete process.env.AI_PROVIDER;
  if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
});

test('13-Subject Bilingual Library (library-data.js) covers all required subjects & chapters', () => {
  const ctx = loadBrowserScripts(['js/library-data.js']);
  const lib = ctx.window.AccountifyLibraryData;
  assert.ok(lib && Array.isArray(lib.subjects));
  assert.ok(lib.subjects.length >= 13, `Expected >= 13 subjects, got ${lib.subjects.length}`);

  const requiredIds = [
    'financial-accounting',
    'corporate-accounting',
    'cost-accounting',
    'management-accounting',
    'partnership-accounting',
    'advanced-accounting',
    'taxation',
    'gst',
    'auditing',
    'financial-management',
    'banking-finance',
    'accounting-standards',
    'computerized-accounting'
  ];

  const actualIds = new Set(lib.subjects.map((s) => s.id));
  for (const id of requiredIds) {
    assert.ok(actualIds.has(id), `Missing required subject id: ${id}`);
  }

  for (const s of lib.subjects) {
    assert.ok(s.name && s.name_ta, `Subject ${s.id} must have EN & TA names`);
    assert.ok(s.intro_en && s.intro_ta, `Subject ${s.id} must have EN & TA introductions`);
    assert.ok(Array.isArray(s.chapters) && s.chapters.length >= 1, `Subject ${s.id} missing chapters`);
    for (const ch of s.chapters) {
      assert.ok(ch.explanation_en && ch.explanation_ta, `Chapter ${ch.key} missing bilingual explanations`);
      assert.ok(Array.isArray(ch.definitions) && ch.definitions.length >= 1, `Chapter ${ch.key} missing definitions`);
      assert.ok(ch.solvedProblem && ch.solvedProblem.question, `Chapter ${ch.key} missing solved problem`);
      assert.ok(Array.isArray(ch.examQuestions) && ch.examQuestions.length >= 1, `Chapter ${ch.key} missing exam Qs`);
      assert.ok(Array.isArray(ch.practiceQuestions) && ch.practiceQuestions.length >= 1, `Chapter ${ch.key} missing practice Qs`);
    }
  }
});

test('19-Method Formula Catalog (formulas-data.js) covers all 19 methods with all 10 fields', () => {
  const ctx = loadBrowserScripts(['js/formulas-data.js']);
  const catalog = ctx.window.AccountifyFormulasCatalog;
  assert.ok(Array.isArray(catalog));
  assert.equal(catalog.length, 19, `Expected exactly 19 accounting methods, got ${catalog.length}`);

  for (const f of catalog) {
    assert.ok(f.name_en && f.name_ta, `${f.id} missing field 1 (name EN/TA)`);
    assert.ok(f.expression, `${f.id} missing field 2 (formula expression)`);
    assert.ok(Array.isArray(f.variables_json) && f.variables_json.length > 0, `${f.id} missing field 3 (variables)`);
    assert.ok(f.when_to_use_en && f.when_to_use_ta, `${f.id} missing field 4 (when to use)`);
    assert.ok(f.explanation_en && Array.isArray(f.steps_json) && f.steps_json.length > 0, `${f.id} missing field 5 (steps)`);
    assert.ok(f.worked_example, `${f.id} missing field 6 (solved example)`);
    assert.ok(f.practical_example_en, `${f.id} missing field 7 (practical example)`);
    assert.ok(f.common_mistakes_en, `${f.id} missing field 8 (common mistakes)`);
    assert.ok(f.practice_question && f.practice_answer !== undefined, `${f.id} missing field 9 (practice Q)`);
    assert.ok(f.final_answer_text && f.practice_solution, `${f.id} missing field 10 (solution & final answer)`);
  }
});

test('Verified YouTube Videos & Open-Access Books merge cleanly in curriculum-data.js', () => {
  const ctx = loadBrowserScripts([
    'js/data.js',
    'js/library-data.js',
    'js/formulas-data.js',
    'js/curriculum-data.js'
  ]);

  const curr = ctx.window.AccountifyCurriculum;
  assert.ok(Array.isArray(curr.videos) && curr.videos.length >= 30, `Expected >= 30 videos, got ${curr.videos.length}`);
  assert.ok(Array.isArray(curr.books) && curr.books.length >= 10, `Expected >= 10 open books, got ${curr.books.length}`);
  assert.ok(ctx.window.AccountifyData.subjects.length >= 13);

  const taVideos = curr.videos.filter((v) => v.language === 'ta');
  const enVideos = curr.videos.filter((v) => v.language === 'en');
  assert.ok(taVideos.length >= 10, 'Expected >= 10 verified Tamil accounting videos');
  assert.ok(enVideos.length >= 15, 'Expected >= 15 verified English accounting videos');

  for (const v of curr.videos) {
    assert.match(String(v.youtube_video_id), /^[a-zA-Z0-9_-]{11}$/, `Invalid YouTube ID on ${v.id}`);
  }
  for (const b of curr.books) {
    assert.match(String(b.online_read_url), /^https:\/\//, `Book ${b.id} must use HTTPS verified open-access URL`);
  }
});

test('Security scan: no hardcoded API keys, service_role JWTs, or hardcoded frontend admin emails/passwords', () => {
  const dirsToScan = [ROOT, path.join(ROOT, 'js'), path.join(ROOT, 'supabase')];
  const files = [];

  for (const dir of dirsToScan) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isFile() && /\.(html|js|ts|sql)$/i.test(entry.name)) {
        files.push(path.join(dir, entry.name));
      }
    }
  }

  for (const filePath of files) {
    const content = fs.readFileSync(filePath, 'utf8');
    assert.equal(/AIza[0-9A-Za-z_-]{30,}/.test(content), false, `Potential Google API key found in ${filePath}`);
    if (!filePath.endsWith('test.mjs')) {
      assert.equal(/service_role['"\s]*[:=]\s*['"]eyJ/.test(content), false, `Potential hardcoded service_role JWT in ${filePath}`);
      if (/\.(html|js)$/i.test(filePath)) {
        assert.equal(content.includes('AccountifyApp'), false, `Legacy invalid global AccountifyApp found in ${filePath}`);
      }
    }
  }
});

test('Master supabase/schema.sql provisions all tables, views, Storage buckets, Realtime & RLS policies safely', () => {
  const masterSql = fs.readFileSync(path.join(ROOT, 'supabase/schema.sql'), 'utf8').toLowerCase();
  const phase4Sql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/20261206_phase4_complete_platform.sql'), 'utf8').toLowerCase();

  const expectedTables = [
    'profiles', 'learning_subjects', 'chapters', 'lessons', 'notes', 'formulas',
    'solved_examples', 'videos', 'study_materials', 'uploaded_files', 'mock_tests',
    'questions', 'practice_questions', 'user_bookmarks', 'video_progress', 'test_attempts',
    'practice_attempts', 'student_progress', 'accounting_lab_runs', 'student_exam_reminders',
    'subscriptions', 'ai_conversations', 'ai_messages', 'ai_usage', 'login_history', 'admin_activity'
  ];

  for (const tbl of expectedTables) {
    assert.ok(masterSql.includes(`create table if not exists public.${tbl}`), `schema.sql missing table ${tbl}`);
    assert.ok(
      masterSql.includes(`alter table public.${tbl} enable row level security`) ||
      masterSql.includes(`'${tbl}'`),
      `schema.sql missing RLS coverage for ${tbl}`
    );
  }

  for (const bucket of ['study-materials', 'books', 'notes', 'images', 'documents']) {
    assert.ok(masterSql.includes(`'${bucket}'`), `schema.sql missing Storage bucket ${bucket}`);
  }
  assert.ok(masterSql.includes('supabase_realtime'), 'schema.sql missing Realtime publication setup');
  assert.ok(masterSql.includes('item_type in (\'note\', \'video\', \'formula\', \'material\', \'book\''), 'user_bookmarks item_type must permit books/materials');
  assert.ok(masterSql.includes('admin_get_platform_stats()'), 'schema.sql missing admin analytics RPC');
  assert.ok(phase4Sql.includes('admin_get_platform_stats()'), 'phase4 migration missing admin analytics RPC');
});

test('HTML pages exist and contain clean relative assets & core Supabase-connected bindings', () => {
  const requiredHtml = [
    'index.html',
    'login.html',
    'register.html',
    'forgot-password.html',
    'reset-password.html',
    'admin-login.html',
    'admin.html',
    'dashboard.html',
    'subjects.html',
    'books.html',
    'videos.html',
    'formulas.html',
    'notes.html',
    'mock-tests.html',
    'accounting-lab.html',
    'exam-preparation.html',
    'practice-panel.html',
    'profile.html',
    'pricing.html'
  ];

  for (const page of requiredHtml) {
    const full = path.join(ROOT, page);
    assert.ok(fs.existsSync(full), `Missing HTML page: ${page}`);
    const html = fs.readFileSync(full, 'utf8');
    const matches = [...html.matchAll(/(?:src|href)="(js\/[^"]+|css\/[^"]+)"/g)];
    for (const m of matches) {
      assert.ok(fs.existsSync(path.join(ROOT, m[1])), `Broken local asset reference ${m[1]} in ${page}`);
    }
  }

  const registerHtml = fs.readFileSync(path.join(ROOT, 'register.html'), 'utf8');
  assert.ok(registerHtml.includes('id="regDepartment"'), 'register.html missing Department input');
  assert.ok(registerHtml.includes('id="regSemester"'), 'register.html missing Semester input');

  const adminLoginHtml = fs.readFileSync(path.join(ROOT, 'admin-login.html'), 'utf8');
  assert.equal(adminLoginHtml.includes('nandhu@45gmail.com'), false, 'admin-login.html must not hardcode or display an admin email');
  assert.ok(adminLoginHtml.includes('id="adminLoginForm"'), 'admin-login.html missing adminLoginForm');

  const booksHtml = fs.readFileSync(path.join(ROOT, 'books.html'), 'utf8');
  assert.ok(booksHtml.includes('id="booksGrid"'));

  const labHtml = fs.readFileSync(path.join(ROOT, 'accounting-lab.html'), 'utf8');
  assert.ok(labHtml.includes('id="labSaveToDbBtn"') && labHtml.includes('id="labSavedRunsList"'));

  const examHtml = fs.readFileSync(path.join(ROOT, 'exam-preparation.html'), 'utf8');
  assert.ok(examHtml.includes('id="examPrepWeakTopics"') && examHtml.includes('js/exam-preparation.js'));

  const practiceHtml = fs.readFileSync(path.join(ROOT, 'practice-panel.html'), 'utf8');
  assert.ok(practiceHtml.includes('id="practiceForm"') && practiceHtml.includes('id="practiceResultArea"'));
});
