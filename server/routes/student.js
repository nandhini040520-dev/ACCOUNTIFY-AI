/**
 * Accountify AI — Student Profile, Dashboard, Curriculum & Storage Routes
 * Strictly requires verified auth (`req.auth.user.id`) and enforces column whitelisting.
 */

import express from 'express';
import multer from 'multer';
import { asyncHandler } from '../middleware/auth.js';

const PERMITTED_BUCKETS = new Set([
  'study-materials', 'books', 'notes', 'documents', 'images', 'exam-papers', 'student-documents'
]);

const uploadStudentDoc = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

export function createStudentRouter(authMiddleware) {
  const router = express.Router();
  router.use(authMiddleware.requireAuth);

  router.get('/profile', asyncHandler(async (req, res) => {
    const db = req.auth.supabaseUser;
    const { data, error } = await db
      .from('profiles')
      .select('*')
      .eq('id', req.auth.user.id)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ ok: false, error: { code: 'PROFILE_FETCH_FAILED', message: error.message } });
    }
    res.status(200).json({ ok: true, profile: data || req.auth.profile, role: req.auth.role });
  }));

  router.put('/profile', asyncHandler(async (req, res) => {
    const body = req.body || {};
    const updates = {};

    if (typeof body.full_name === 'string') updates.full_name = body.full_name.trim().slice(0, 120);
    if (typeof body.college_name === 'string') updates.college_name = body.college_name.trim().slice(0, 160);
    if (typeof body.degree === 'string') updates.degree = body.degree.trim().slice(0, 80);
    if (typeof body.department === 'string') updates.department = body.department.trim().slice(0, 80);
    if (typeof body.academic_year === 'string') updates.academic_year = body.academic_year.trim().slice(0, 40);
    if (typeof body.current_semester === 'string') updates.current_semester = body.current_semester.trim().slice(0, 40);
    if (body.preferred_language === 'en' || body.preferred_language === 'ta') {
      updates.preferred_language = body.preferred_language;
    }
    if (['school', 'college', 'professional'].includes(body.learner_category)) {
      updates.learner_category = body.learner_category;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ ok: false, error: { code: 'NO_VALID_FIELDS', message: 'No permitted profile fields supplied.' } });
    }

    const db = req.auth.supabaseUser;
    const { data, error } = await db
      .from('profiles')
      .update(updates)
      .eq('id', req.auth.user.id)
      .select()
      .single();

    if (error) {
      return res.status(400).json({ ok: false, error: { code: 'PROFILE_UPDATE_FAILED', message: error.message } });
    }
    res.status(200).json({ ok: true, profile: data });
  }));

  router.get('/dashboard', asyncHandler(async (req, res) => {
    const db = req.auth.supabaseUser;
    const uid = req.auth.user.id;

    const [profRes, subjRes, progRes, pracRes, testRes, mockRes, markRes, remRes] = await Promise.all([
      db.from('profiles').select('*').eq('id', uid).maybeSingle(),
      db.from('learning_subjects').select('*').order('sort_order', { ascending: true }),
      db.from('student_progress').select('*').eq('user_id', uid).order('last_studied_at', { ascending: false }).limit(50),
      db.from('practice_attempts').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(50),
      db.from('test_attempts').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(50),
      db.from('mock_test_attempts').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(50),
      db.from('user_bookmarks').select('*').eq('user_id', uid),
      db.from('student_exam_reminders').select('*').eq('user_id', uid).order('exam_date', { ascending: true })
    ]);

    res.status(200).json({
      ok: true,
      profile: profRes.data || req.auth.profile,
      subjects: subjRes.data || [],
      progress: progRes.data || [],
      practiceAttempts: pracRes.data || [],
      testAttempts: testRes.data || [],
      mockTestAttempts: mockRes.data || [],
      bookmarks: markRes.data || [],
      examReminders: remRes.data || []
    });
  }));

  return router;
}

export function createLearningRouter(authMiddleware) {
  const router = express.Router();
  router.use(authMiddleware.requireAuth);

  router.get('/content', asyncHandler(async (req, res) => {
    const db = req.auth.supabaseUser;
    const subjectId = String(req.query.subjectId || '').trim();

    let chapQ = db.from('chapters').select('*').order('unit_number', { ascending: true });
    let lessonQ = db.from('lessons').select('*').order('lesson_order', { ascending: true });
    let formulaQ = db.from('formulas').select('*').order('created_at', { ascending: false });
    let solvedQ = db.from('solved_examples').select('*').order('created_at', { ascending: false });
    let videoQ = db.from('videos').select('*').order('created_at', { ascending: false });
    let matQ = db.from('study_materials').select('*').order('created_at', { ascending: false });

    if (subjectId) {
      chapQ = chapQ.eq('subject_id', subjectId);
      lessonQ = lessonQ.eq('subject_id', subjectId);
      formulaQ = formulaQ.eq('subject_id', subjectId);
      solvedQ = solvedQ.eq('subject_id', subjectId);
      videoQ = videoQ.eq('subject_id', subjectId);
      matQ = matQ.eq('subject_id', subjectId);
    }

    const [subj, chaps, lessons, formulas, solved, videos, materials] = await Promise.all([
      db.from('learning_subjects').select('*').order('sort_order', { ascending: true }),
      chapQ,
      lessonQ,
      formulaQ,
      solvedQ,
      videoQ,
      matQ
    ]);

    res.status(200).json({
      ok: true,
      subjects: subj.data || [],
      chapters: chaps.data || [],
      lessons: lessons.data || [],
      formulas: formulas.data || [],
      solvedExamples: solved.data || [],
      videos: videos.data || [],
      studyMaterials: materials.data || []
    });
  }));

  router.get('/curriculum-catalog', asyncHandler(async (req, res) => {
    const db = req.auth.supabaseUser;
    const universityId = String(req.query.universityId || '').trim();
    const courseId = String(req.query.courseId || '').trim();
    const semesterId = String(req.query.semesterId || '').trim();
    const regulationId = String(req.query.regulationId || '').trim();
    const subjectId = String(req.query.subjectId || '').trim();

    let curQ = db.from('university_curriculum').select('*').order('subject_code', { ascending: true });
    let pqQ = db.from('practice_questions').select('*').order('created_at', { ascending: false });

    if (universityId) {
      curQ = curQ.eq('university_id', universityId);
      pqQ = pqQ.eq('university_id', universityId);
    }
    if (courseId) {
      curQ = curQ.eq('course_id', courseId);
      pqQ = pqQ.eq('course_id', courseId);
    }
    if (semesterId) {
      curQ = curQ.eq('semester_id', semesterId);
      pqQ = pqQ.eq('semester_id', semesterId);
    }
    if (regulationId) {
      curQ = curQ.eq('regulation_id', regulationId);
      pqQ = pqQ.eq('regulation_id', regulationId);
    }
    if (subjectId) {
      curQ = curQ.eq('subject_id', subjectId);
      pqQ = pqQ.eq('subject_id', subjectId);
    }

    const [uni, crs, sem, reg, cur, pq, sol] = await Promise.all([
      db.from('universities').select('*').order('name', { ascending: true }),
      db.from('courses').select('*').order('name', { ascending: true }),
      db.from('academic_semesters').select('*').order('semester_number', { ascending: true }),
      db.from('academic_regulations').select('*').order('regulation_year', { ascending: false }),
      curQ,
      pqQ,
      db.from('question_solutions').select('*').order('created_at', { ascending: false })
    ]);

    res.status(200).json({
      ok: true,
      universities: uni.data || [],
      courses: crs.data || [],
      semesters: sem.data || [],
      regulations: reg.data || [],
      curriculum: cur.data || [],
      practiceQuestions: pq.data || [],
      questionSolutions: sol.data || []
    });
  }));

  return router;
}

export function createStorageRouter(authMiddleware) {
  const router = express.Router();
  router.use(authMiddleware.requireAuth);

  router.post('/signed-url', asyncHandler(async (req, res) => {
    const bucket = String((req.body && req.body.bucket) || 'study-materials').trim();
    const storagePath = String((req.body && req.body.storagePath) || '').trim();
    if (!PERMITTED_BUCKETS.has(bucket) || !storagePath || storagePath.includes('..')) {
      return res.status(400).json({ ok: false, error: { code: 'INVALID_STORAGE_PATH', message: 'Invalid storage bucket or file path.' } });
    }

    if (bucket === 'student-documents' && req.auth.role !== 'admin' && !storagePath.startsWith(`${req.auth.user.id}/`)) {
      return res.status(403).json({ ok: false, error: { code: 'FORBIDDEN_FILE', message: 'You can only access your own documents.' } });
    }

    const { data, error } = await req.auth.supabaseUser.storage.from(bucket).createSignedUrl(storagePath, 120);
    if (error || !data || !data.signedUrl) {
      return res.status(403).json({ ok: false, error: { code: 'SIGNED_URL_FAILED', message: (error && error.message) || 'Access denied or file not found.' } });
    }
    res.status(200).json({ ok: true, url: data.signedUrl, bucket });
  }));

  router.post('/student-document', uploadStudentDoc.single('file'), asyncHandler(async (req, res) => {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ ok: false, error: { code: 'MISSING_FILE', message: 'Attach a valid PDF, image, or text document (max 10 MB).' } });
    }

    const allowedMimes = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'text/plain']);
    if (!allowedMimes.has(file.mimetype)) {
      return res.status(415).json({ ok: false, error: { code: 'UNSUPPORTED_FILE_TYPE', message: 'Allowed formats: PDF, JPG, PNG, WEBP, TXT.' } });
    }

    const safeName = `${Date.now()}-${String(file.originalname || 'document').replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const objectPath = `${req.auth.user.id}/${safeName}`;

    const { data, error } = await req.auth.supabaseUser.storage
      .from('student-documents')
      .upload(objectPath, file.buffer, { contentType: file.mimetype, upsert: false });

    if (error || !data) {
      return res.status(400).json({ ok: false, error: { code: 'UPLOAD_FAILED', message: (error && error.message) || 'Upload failed.' } });
    }

    res.status(201).json({
      ok: true,
      bucket: 'student-documents',
      storagePath: data.path,
      fileName: file.originalname,
      fileSize: file.size
    });
  }));

  return router;
}
