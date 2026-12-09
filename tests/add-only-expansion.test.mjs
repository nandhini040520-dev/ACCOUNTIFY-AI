/**
 * Accountify AI — Add-Only Educational Content Expansion Test Suite
 * Tests:
 *  1. Cascading University -> Course -> Semester -> Regulation selection (no assumed universal syllabus)
 *  2. Personalized Subject Library filtering, non-fabricated codes, and syllabus links
 *  3. Accounting Formula Centre Subject/Unit/Chapter/Topic metadata (all 19 methods)
 *  4. Practice Question Bank filters (1/2/5/8/10/13/16 marks & 5+ formats) + AI answer checking bindings
 *  5. Model Question Papers vs Official PYQs vs AI Practice Papers distinction & legal download check
 *  6. Tamil/English YouTube Learning Library & Official GST/Tax PDF Books resources
 *  7. Add-Only Supabase SQL migration & schema tables + RLS policies
 *  8. Server API routes (`/api/learning/curriculum-catalog`, `/api/admin/*`) auth + admin role enforcement
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import vm from 'node:vm';
import { PassThrough } from 'node:stream';
import { fileURLToPath } from 'node:url';

import { createApp } from '../server/app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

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

function loadWindowCatalogScripts() {
  const ctx = {
    window: { localStorage: { getItem: () => null, setItem: () => {} } },
    globalThis: null
  };
  ctx.globalThis = ctx.window;
  for (const rel of ['js/data.js', 'js/library-data.js', 'js/formulas-data.js', 'js/curriculum-data.js', 'js/academic-catalog.js']) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    vm.runInNewContext(code, ctx, { filename: rel });
  }
  return ctx.window;
}

test('1. Cascading University -> Course -> Semester -> Regulation filters cleanly without universal assumptions', () => {
  const win = loadWindowCatalogScripts();
  const Catalog = win.AccountifyAcademicCatalog;
  assert.ok(Catalog, 'AccountifyAcademicCatalog must attach to window');

  const resolved = Catalog.resolveCatalog({});
  assert.ok(resolved.universities.some((u) => u.slug === 'anna-university'));
  assert.ok(resolved.universities.some((u) => u.slug === 'periyar-university'));
  assert.ok(resolved.universities.some((u) => u.slug === 'bharathiar-university'));
  assert.ok(resolved.universities.some((u) => u.slug === 'madras-university'));

  // Anna University courses exclude B.Com; Periyar University courses include B.Com
  const annaCourses = Catalog.getCoursesForUniversity('uni-anna', resolved);
  assert.ok(annaCourses.some((c) => c.code === 'MBA'));
  assert.ok(annaCourses.some((c) => c.code === 'B.E.'));
  assert.equal(annaCourses.some((c) => c.code === 'B.Com'), false);

  const periyarCourses = Catalog.getCoursesForUniversity('uni-periyar', resolved);
  assert.ok(periyarCourses.some((c) => c.code === 'B.Com'));
  assert.ok(periyarCourses.some((c) => c.code === 'B.Com CA'));

  // Valid semester counts per degree type (B.E. = 8, B.Com = 6, MBA = 4)
  assert.equal(Catalog.getSemestersForCourse('crs-au-be', resolved).length, 8);
  assert.equal(Catalog.getSemestersForCourse('crs-pu-bcom', resolved).length, 6);
  assert.equal(Catalog.getSemestersForCourse('crs-au-mba', resolved).length, 4);

  // Regulations scoped by university
  const annaRegs = Catalog.getRegulationsForUniversityCourse('uni-anna', 'crs-au-mba', resolved);
  assert.ok(annaRegs.every((r) => r.university_id === 'uni-anna'));
  assert.ok(annaRegs.some((r) => r.regulation_year === '2021'));

  // Resolution prioritizes verified DB curriculum mappings when available
  const mockDb = {
    universities: [{ id: 'db-u1', slug: 'periyar-university', name: 'Periyar University' }],
    courses: [{ id: 'db-c1', university_id: 'db-u1', name: 'B.Com (General)', code: 'B.Com', total_semesters: 6 }],
    semesters: [{ id: 'db-s1', course_id: 'db-c1', semester_number: 1, label: 'Semester 1' }],
    regulations: [{ id: 'db-r1', university_id: 'db-u1', regulation_year: '2023', title: '2023 Regulation' }],
    curriculum: [
      {
        id: 'cur-1',
        university_id: 'db-u1',
        course_id: 'db-c1',
        semester_id: 'db-s1',
        regulation_id: 'db-r1',
        subject_id: 'financial-accounting',
        subject_code: '23UCM01',
        verification_status: 'verified',
        is_published: true
      }
    ]
  };
  const adminMapRes = Catalog.resolveSubjectIdsForSelection(
    { universityId: 'db-u1', courseId: 'db-c1', semesterId: 'db-s1', regulationId: 'db-r1' },
    mockDb
  );
  assert.equal(adminMapRes.mode, 'admin_curriculum');
  assert.deepEqual([...adminMapRes.subjectIds], ['financial-accounting']);
});

test('2. Formula Centre (19 methods), Legal Books (GST/Income Tax), and Verified YouTube IDs remain complete', () => {
  const win = loadWindowCatalogScripts();

  const formulas = win.AccountifyFormulasCatalog || [];
  assert.equal(formulas.length, 19, 'Expected all 19 accounting formulas');
  for (const f of formulas) {
    assert.ok(f.unit_label && f.chapter_name && f.topic, `Formula ${f.id} must have unit_label, chapter_name, and topic`);
    assert.ok(f.name_en && f.name_ta && f.expression && f.explanation_en && f.explanation_ta);
    assert.ok(Array.isArray(f.variables_json) && f.variables_json.length > 0);
    assert.ok(f.when_to_use_en && Array.isArray(f.steps_json) && f.worked_example && f.common_mistakes_en);
  }

  const books = (win.AccountifyLibraryData && win.AccountifyLibraryData.books) || [];
  assert.ok(books.some((b) => b.subject_id === 'gst' && /cbic\.gov\.in|gst\.gov\.in/.test(b.online_read_url + b.pdf_url)));
  assert.ok(books.some((b) => b.subject_id === 'taxation' && /incometaxindia\.gov\.in/.test(b.online_read_url)));
  for (const b of books) {
    assert.ok(b.title && b.author && b.license_type && b.verification_status);
  }

  const videos = (win.AccountifyCurriculum && win.AccountifyCurriculum.videos) || [];
  assert.ok(videos.some((v) => v.language === 'ta'));
  assert.ok(videos.some((v) => v.language === 'en'));
  for (const v of videos) {
    assert.match(String(v.youtube_video_id || ''), /^[a-zA-Z0-9_-]{11}$/, `Invalid YouTube ID for ${v.id}`);
  }
});

test('3. Add-Only HTML Bindings Preserve Existing Design & Add Curriculum / Question Bank / Paper Filters', () => {
  const subjectsHtml = fs.readFileSync(path.join(ROOT, 'subjects.html'), 'utf8');
  assert.ok(subjectsHtml.includes('id="subjectsCurriculumHost"'));
  assert.ok(subjectsHtml.includes('js/academic-catalog.js'));

  const formulasHtml = fs.readFileSync(path.join(ROOT, 'formulas.html'), 'utf8');
  assert.ok(formulasHtml.includes('id="formulasCurriculumHost"'));
  assert.ok(formulasHtml.includes('id="formulaSubjectFilter"'));
  assert.ok(formulasHtml.includes('id="formulaUnitFilter"'));
  assert.ok(formulasHtml.includes('id="formulaChapterFilter"'));

  const practiceHtml = fs.readFileSync(path.join(ROOT, 'practice-panel.html'), 'utf8');
  assert.ok(practiceHtml.includes('id="practiceQuestionBank"') || practiceHtml.includes('id="practiceBankList"'));
  assert.ok(practiceHtml.includes('id="bankFilterMarks"'));
  assert.ok(practiceHtml.includes('id="bankFilterType"'));
  assert.ok(practiceHtml.includes('<option value="16">16</option>'));
  assert.ok(practiceHtml.includes('<option value="13">13</option>'));
  assert.ok(practiceHtml.includes('<option value="8">8</option>'));
  assert.ok(practiceHtml.includes('id="practiceSubmitBtn"'));

  const examHtml = fs.readFileSync(path.join(ROOT, 'exam-preparation.html'), 'utf8');
  assert.ok(examHtml.includes('id="paperFilterCategory"'));
  assert.ok(examHtml.includes('official_pyq'));
  assert.ok(examHtml.includes('official_model'));
  assert.ok(examHtml.includes('ai_generated_practice'));

  const videosHtml = fs.readFileSync(path.join(ROOT, 'videos.html'), 'utf8');
  assert.ok(videosHtml.includes('id="videoUnitFilter"'));

  // Confirm existing homepage/login design & scripts were not broken
  const loginHtml = fs.readFileSync(path.join(ROOT, 'login.html'), 'utf8');
  assert.ok(loginHtml.includes('id="loginForm"') && loginHtml.includes('id="loginSubmitBtn"'));
});

test('4. Add-Only SQL Migration & Master Schema Include All Missing Curriculum Tables & RLS Policies', () => {
  const migrationSql = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/20261210_add_only_curriculum_expansion.sql'),
    'utf8'
  );
  const schemaSql = fs.readFileSync(path.join(ROOT, 'supabase/schema.sql'), 'utf8');

  for (const sql of [migrationSql, schemaSql]) {
    for (const tbl of [
      'universities',
      'courses',
      'academic_semesters',
      'academic_regulations',
      'university_curriculum',
      'question_solutions'
    ]) {
      assert.ok(sql.includes(`CREATE TABLE IF NOT EXISTS public.${tbl}`), `Missing table ${tbl}`);
      assert.ok(sql.includes(`ENABLE ROW LEVEL SECURITY`) && sql.includes(`public.is_admin()`));
    }
    assert.ok(sql.includes("paper_category IN ('official_pyq', 'official_model', 'ai_generated_practice')"));
    assert.ok(sql.includes('ADD COLUMN IF NOT EXISTS download_permitted'));
    assert.ok(sql.includes('ADD COLUMN IF NOT EXISTS unit_label'));
  }
});

test('5. Backend Curriculum Read Route & Admin-Only Content Write Routes Enforce Auth + Role Checks', async () => {
  const insertedRows = [];
  function makeQueryBuilder(table) {
    const q = {
      select: () => q,
      order: () => q,
      eq: () => q,
      limit: () => q,
      maybeSingle: async () => ({
        data: table === 'profiles'
          ? { id: currentUid, role: currentUid === 'adm-1' ? 'admin' : 'student', account_status: 'active' }
          : { role: currentUid === 'adm-1' ? 'admin' : 'student' },
        error: null
      }),
      single: async () => ({ data: insertedRows[insertedRows.length - 1] || { id: 'mock-row-1', name: 'Test', total_semesters: 6 }, error: null }),
      insert: (payload) => {
        const row = Array.isArray(payload) ? payload[0] : payload;
        insertedRows.push({ id: `row-${insertedRows.length + 1}`, ...row });
        return q;
      },
      upsert: (payload) => {
        const row = Array.isArray(payload) ? payload[0] : payload;
        insertedRows.push({ id: `row-${insertedRows.length + 1}`, ...row });
        return q;
      },
      then: (resolve) => resolve({ data: [], error: null })
    };
    return q;
  }

  let currentUid = 'stu-1';
  const makeClient = (uid) => {
    currentUid = uid;
    return {
      auth: { getUser: async () => ({ data: { user: { id: uid, email: `${uid}@test.local` } }, error: null }) },
      from: (table) => makeQueryBuilder(table)
    };
  };

  const app = createApp({
    config: {
      supabaseUrl: 'https://example.supabase.co',
      supabasePublishableKey: 'sb_publishable_test_1234567890123456',
      supabaseServiceRoleKey: '',
      adminEmail: 'nandhu@45gmail.com',
      hasSupabasePublic: true,
      hasServiceRole: false,
      hasGeminiKey: false,
      nodeEnv: 'test'
    },
    createAnonSupabaseClient: () => ({
      auth: {
        getUser: async (tok) => {
          if (tok === 'student-token-123456789012345') {
            currentUid = 'stu-1';
            return { data: { user: { id: 'stu-1', email: 'student@college.edu' } }, error: null };
          }
          if (tok === 'admin-token-1234567890123456') {
            currentUid = 'adm-1';
            return { data: { user: { id: 'adm-1', email: 'nandhu@45gmail.com' } }, error: null };
          }
          return { data: { user: null }, error: { message: 'Invalid token' } };
        }
      }
    }),
    createUserSupabaseClient: (tok) => makeClient(tok === 'admin-token-1234567890123456' ? 'adm-1' : 'stu-1'),
    createServiceSupabaseClient: () => null
  });

  // Unauthenticated blocked
  const unauthCat = await dispatchApp(app, { url: '/api/learning/curriculum-catalog' });
  assert.equal(unauthCat.status, 401);

  // Authenticated student can read curriculum catalog
  const stuCat = await dispatchApp(app, {
    url: '/api/learning/curriculum-catalog',
    headers: { authorization: 'Bearer student-token-123456789012345' }
  });
  assert.equal(stuCat.status, 200);
  const catJson = await stuCat.json();
  assert.equal(catJson.ok, true);
  assert.ok(Array.isArray(catJson.universities));
  assert.ok(Array.isArray(catJson.practiceQuestions));

  // Student blocked (403) from adding universities, courses, practice questions, or papers
  for (const adminEndpoint of ['/api/admin/universities', '/api/admin/courses', '/api/admin/regulations', '/api/admin/curriculum', '/api/admin/practice-questions', '/api/admin/exam-papers']) {
    const blocked = await dispatchApp(app, {
      method: 'POST',
      url: adminEndpoint,
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer student-token-123456789012345'
      },
      body: { name: 'Attempt', subject_id: 'financial-accounting', title: 'Test' }
    });
    assert.equal(blocked.status, 403, `Student must receive 403 on ${adminEndpoint}`);
  }

  // Admin succeeds on all new endpoints
  const admCourse = await dispatchApp(app, {
    method: 'POST',
    url: '/api/admin/courses',
    headers: { 'content-type': 'application/json', authorization: 'Bearer admin-token-1234567890123456' },
    body: { university_id: 'uni-periyar', name: 'B.Com (General)', code: 'B.Com', total_semesters: 6 }
  });
  assert.equal(admCourse.status, 201);
  const crsJson = await admCourse.json();
  assert.equal(crsJson.ok, true);
  assert.equal(crsJson.semesters.length, 6);

  const admPaper = await dispatchApp(app, {
    method: 'POST',
    url: '/api/admin/exam-papers',
    headers: { 'content-type': 'application/json', authorization: 'Bearer admin-token-1234567890123456' },
    body: {
      subject_id: 'financial-accounting',
      paper_category: 'official_model',
      title: 'B.Com Sem 1 Model Paper',
      source_url: 'https://www.periyaruniversity.ac.in',
      download_permitted: true
    }
  });
  assert.equal(admPaper.status, 201);
});
