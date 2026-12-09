/**
 * Accountify AI — Role-Protected Admin Management & Storage Upload Routes
 * Strictly gated by `requireAuth` + `requireAdmin` (verifies `profiles.role === 'admin'` / `user_roles`).
 */

import express from 'express';
import multer from 'multer';
import { asyncHandler } from '../middleware/auth.js';

const ADMIN_BUCKETS = new Set(['study-materials', 'books', 'notes', 'documents', 'images', 'exam-papers']);
const adminUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }
});

export function createAdminRouter(authMiddleware) {
  const router = express.Router();
  router.use(authMiddleware.requireAuth);
  router.use(authMiddleware.requireAdmin);

  function db(req) {
    return req.auth.serviceClient || req.auth.supabaseUser;
  }

  async function logAdmin(req, actionType, targetTable, targetId, summary) {
    try {
      await db(req).from('admin_activity').insert({
        admin_user_id: req.auth.user.id,
        action_type: actionType,
        target_table: targetTable,
        target_id: String(targetId || ''),
        summary
      });
    } catch (_) {
      // Non-blocking audit log
    }
  }

  router.get('/stats', asyncHandler(async (req, res) => {
    const client = req.auth.supabaseUser;
    const { data, error } = await client.rpc('admin_get_platform_stats');
    if (error) {
      return res.status(500).json({ ok: false, error: { code: 'STATS_RPC_FAILED', message: error.message } });
    }
    res.status(200).json({ ok: true, stats: data || {} });
  }));

  router.get('/students', asyncHandler(async (req, res) => {
    const { data, error } = await db(req)
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) {
      return res.status(500).json({ ok: false, error: { code: 'STUDENTS_FETCH_FAILED', message: error.message } });
    }
    res.status(200).json({ ok: true, students: data || [] });
  }));

  router.patch('/students/:id', asyncHandler(async (req, res) => {
    const b = req.body || {};
    const updates = {};
    if (['student', 'admin'].includes(b.role)) updates.role = b.role;
    if (['free', 'premium'].includes(b.subscription_tier)) updates.subscription_tier = b.subscription_tier;
    if (['inactive', 'active', 'past_due', 'cancelled'].includes(b.subscription_status)) {
      updates.subscription_status = b.subscription_status;
    }
    if (['active', 'suspended'].includes(b.account_status)) updates.account_status = b.account_status;

    const { data, error } = await db(req)
      .from('profiles')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) {
      return res.status(400).json({ ok: false, error: { code: 'STUDENT_UPDATE_FAILED', message: error.message } });
    }
    await logAdmin(req, 'UPDATE_STUDENT', 'profiles', req.params.id, `Updated student permissions/status`);
    res.status(200).json({ ok: true, student: data });
  }));

  router.post('/subjects', asyncHandler(async (req, res) => {
    const b = req.body || {};
    if (!b.id || !b.name) {
      return res.status(400).json({ ok: false, error: { code: 'INVALID_SUBJECT', message: 'Subject id and name are required.' } });
    }
    const { data, error } = await db(req)
      .from('learning_subjects')
      .upsert({
        id: String(b.id).trim(),
        name: String(b.name).trim(),
        name_ta: String(b.name_ta || ''),
        audience: String(b.audience || 'college'),
        level_label: String(b.level_label || 'Commerce'),
        description: String(b.description || ''),
        description_ta: String(b.description_ta || '')
      }, { onConflict: 'id' })
      .select()
      .single();

    if (error) return res.status(400).json({ ok: false, error: { code: 'SUBJECT_SAVE_FAILED', message: error.message } });
    await logAdmin(req, 'SAVE_SUBJECT', 'learning_subjects', data.id, `Saved subject ${data.name}`);
    res.status(201).json({ ok: true, subject: data });
  }));

  router.post('/videos', asyncHandler(async (req, res) => {
    const b = req.body || {};
    if (!b.subject_id || !b.title || !b.youtube_video_id) {
      return res.status(400).json({ ok: false, error: { code: 'INVALID_VIDEO', message: 'subject_id, title, and youtube_video_id are required.' } });
    }
    const { data, error } = await db(req)
      .from('videos')
      .insert({
        subject_id: String(b.subject_id),
        title: String(b.title),
        title_ta: String(b.title_ta || ''),
        youtube_video_id: String(b.youtube_video_id),
        channel_name: String(b.channel_name || ''),
        language: b.language === 'ta' ? 'ta' : 'en',
        level: String(b.level || 'college'),
        is_premium: Boolean(b.is_premium),
        created_by: req.auth.user.id
      })
      .select()
      .single();

    if (error) return res.status(400).json({ ok: false, error: { code: 'VIDEO_SAVE_FAILED', message: error.message } });
    await logAdmin(req, 'CREATE_VIDEO', 'videos', data.id, `Added video ${data.title}`);
    res.status(201).json({ ok: true, video: data });
  }));

  router.post('/questions', asyncHandler(async (req, res) => {
    const b = req.body || {};
    if (!b.subject_id || !b.question_en) {
      return res.status(400).json({ ok: false, error: { code: 'INVALID_QUESTION', message: 'subject_id and question_en are required.' } });
    }
    const { data, error } = await db(req)
      .from('exam_questions')
      .insert({
        subject_id: String(b.subject_id),
        unit_number: Math.max(1, Number(b.unit_number || 1)),
        question_type: String(b.question_type || 'short_answer'),
        marks: Math.max(1, Number(b.marks || 5)),
        difficulty: String(b.difficulty || 'intermediate'),
        question_en: String(b.question_en),
        question_ta: String(b.question_ta || ''),
        options_json: Array.isArray(b.options_json) ? b.options_json : [],
        correct_answer: String(b.correct_answer || ''),
        model_answer_en: String(b.model_answer_en || ''),
        model_answer_ta: String(b.model_answer_ta || ''),
        is_verified: Boolean(b.is_verified),
        is_important: Boolean(b.is_important),
        is_published: b.is_published !== false,
        created_by: req.auth.user.id
      })
      .select()
      .single();

    if (error) return res.status(400).json({ ok: false, error: { code: 'QUESTION_SAVE_FAILED', message: error.message } });
    await logAdmin(req, 'CREATE_QUESTION', 'exam_questions', data.id, `Added exam question`);
    res.status(201).json({ ok: true, question: data });
  }));

  router.post('/storage/upload', adminUpload.single('file'), asyncHandler(async (req, res) => {
    const file = req.file;
    const bucket = String((req.body && req.body.bucket) || 'study-materials').trim();
    const subjectId = String((req.body && req.body.subjectId) || 'general').trim();
    const materialKind = String((req.body && req.body.materialKind) || 'pdf').trim();
    const isPremium = String((req.body && req.body.isPremium) || 'false') === 'true';

    if (!file) {
      return res.status(400).json({ ok: false, error: { code: 'MISSING_FILE', message: 'File upload required.' } });
    }
    if (!ADMIN_BUCKETS.has(bucket)) {
      return res.status(400).json({ ok: false, error: { code: 'INVALID_BUCKET', message: 'Unsupported Storage bucket.' } });
    }

    const safeName = `${Date.now()}-${String(file.originalname || 'material').replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const objectPath = `${isPremium ? 'premium' : 'free'}/${subjectId}/${safeName}`;

    const { data, error } = await db(req).storage
      .from(bucket)
      .upload(objectPath, file.buffer, { contentType: file.mimetype || 'application/pdf', upsert: false });

    if (error || !data) {
      return res.status(400).json({ ok: false, error: { code: 'STORAGE_UPLOAD_FAILED', message: (error && error.message) || 'Upload failed.' } });
    }

    const { data: metaRow } = await db(req)
      .from('uploaded_files')
      .insert({
        bucket_id: bucket,
        storage_path: data.path,
        original_filename: file.originalname,
        mime_type: file.mimetype,
        file_size_bytes: file.size,
        material_kind: materialKind,
        subject_id: subjectId,
        is_premium: isPremium,
        uploaded_by: req.auth.user.id
      })
      .select()
      .maybeSingle();

    await logAdmin(req, 'UPLOAD_FILE', 'uploaded_files', (metaRow && metaRow.id) || data.path, `Uploaded ${file.originalname} to ${bucket}`);
    res.status(201).json({ ok: true, bucket, storagePath: data.path, fileRecord: metaRow || null });
  }));

  // Add-Only Curriculum & Resource Management Routes
  router.post('/universities', asyncHandler(async (req, res) => {
    const b = req.body || {};
    if (!b.name) {
      return res.status(400).json({ ok: false, error: { code: 'INVALID_UNIVERSITY', message: 'University name is required.' } });
    }
    const slug = String(b.slug || b.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const { data, error } = await db(req)
      .from('universities')
      .upsert({
        slug: slug || `uni-${Date.now()}`,
        name: String(b.name).trim(),
        short_name: String(b.short_name || '').trim(),
        location: String(b.location || '').trim(),
        official_website: String(b.official_website || '').trim(),
        is_verified: b.is_verified !== false,
        verification_status: String(b.verification_status || 'verified_portal'),
        created_by: req.auth.user.id
      }, { onConflict: 'slug' })
      .select()
      .single();

    if (error) return res.status(400).json({ ok: false, error: { code: 'UNIVERSITY_SAVE_FAILED', message: error.message } });
    await logAdmin(req, 'SAVE_UNIVERSITY', 'universities', data.id, `Saved university ${data.name}`);
    res.status(201).json({ ok: true, university: data });
  }));

  router.post('/courses', asyncHandler(async (req, res) => {
    const b = req.body || {};
    if (!b.university_id || !b.name) {
      return res.status(400).json({ ok: false, error: { code: 'INVALID_COURSE', message: 'university_id and course name are required.' } });
    }
    const totalSem = Math.max(1, Math.min(12, Number(b.total_semesters || 6)));
    const { data, error } = await db(req)
      .from('courses')
      .insert({
        university_id: String(b.university_id),
        code: String(b.code || '').trim(),
        name: String(b.name).trim(),
        degree_level: String(b.degree_level || 'UG'),
        total_semesters: totalSem,
        department: String(b.department || 'Commerce').trim(),
        source_url: String(b.source_url || '').trim(),
        is_verified: b.is_verified !== false,
        verification_status: String(b.verification_status || 'verified'),
        created_by: req.auth.user.id
      })
      .select()
      .single();

    if (error) return res.status(400).json({ ok: false, error: { code: 'COURSE_SAVE_FAILED', message: error.message } });

    const sems = [];
    for (let n = 1; n <= totalSem; n += 1) {
      sems.push({ course_id: data.id, semester_number: n, label: `Semester ${n}`, academic_year_label: `Year ${Math.ceil(n / 2)}` });
    }
    await db(req).from('academic_semesters').upsert(sems, { onConflict: 'course_id,semester_number' });
    await logAdmin(req, 'CREATE_COURSE', 'courses', data.id, `Added course ${data.name}`);
    res.status(201).json({ ok: true, course: data, semesters: sems });
  }));

  router.post('/regulations', asyncHandler(async (req, res) => {
    const b = req.body || {};
    if (!b.university_id || !b.regulation_year) {
      return res.status(400).json({ ok: false, error: { code: 'INVALID_REGULATION', message: 'university_id and regulation_year are required.' } });
    }
    const { data, error } = await db(req)
      .from('academic_regulations')
      .insert({
        university_id: String(b.university_id),
        course_id: b.course_id || null,
        regulation_year: String(b.regulation_year).trim(),
        title: String(b.title || `${b.regulation_year} Regulation`).trim(),
        source_url: String(b.source_url || '').trim(),
        is_verified: Boolean(b.is_verified),
        verification_status: String(b.verification_status || (b.is_verified ? 'verified' : 'pending_review')),
        created_by: req.auth.user.id
      })
      .select()
      .single();

    if (error) return res.status(400).json({ ok: false, error: { code: 'REGULATION_SAVE_FAILED', message: error.message } });
    await logAdmin(req, 'CREATE_REGULATION', 'academic_regulations', data.id, `Added regulation ${data.title}`);
    res.status(201).json({ ok: true, regulation: data });
  }));

  router.post('/curriculum', asyncHandler(async (req, res) => {
    const b = req.body || {};
    if (!b.university_id || !b.course_id || !b.semester_id || !b.subject_id) {
      return res.status(400).json({
        ok: false,
        error: { code: 'INVALID_CURRICULUM', message: 'university_id, course_id, semester_id, and subject_id are required.' }
      });
    }
    const { data, error } = await db(req)
      .from('university_curriculum')
      .insert({
        university_id: String(b.university_id),
        course_id: String(b.course_id),
        semester_id: String(b.semester_id),
        regulation_id: b.regulation_id || null,
        subject_id: String(b.subject_id),
        subject_code: String(b.subject_code || '').trim(),
        credits: Number(b.credits || 4),
        syllabus_summary_en: String(b.syllabus_summary_en || '').trim(),
        syllabus_summary_ta: String(b.syllabus_summary_ta || '').trim(),
        syllabus_bucket: String(b.syllabus_bucket || 'study-materials'),
        syllabus_storage_path: String(b.syllabus_storage_path || '').trim(),
        source_url: String(b.source_url || '').trim(),
        academic_year: String(b.academic_year || '').trim(),
        verification_status: String(b.verification_status || 'pending_review'),
        is_published: b.is_published !== false,
        created_by: req.auth.user.id
      })
      .select()
      .single();

    if (error) return res.status(400).json({ ok: false, error: { code: 'CURRICULUM_SAVE_FAILED', message: error.message } });
    await logAdmin(req, 'SAVE_CURRICULUM', 'university_curriculum', data.id, `Published curriculum mapping for ${data.subject_id}`);
    res.status(201).json({ ok: true, curriculum: data });
  }));

  router.post('/practice-questions', asyncHandler(async (req, res) => {
    const b = req.body || {};
    if (!b.subject_id || !b.question_en) {
      return res.status(400).json({ ok: false, error: { code: 'INVALID_PRACTICE_QUESTION', message: 'subject_id and question_en are required.' } });
    }
    const { data, error } = await db(req)
      .from('practice_questions')
      .insert({
        subject_id: String(b.subject_id),
        chapter_name: String(b.chapter_name || '').trim(),
        unit_label: String(b.unit_label || '').trim(),
        title: String(b.title || `${b.max_marks || 10}M Practice Question`).trim(),
        question_type: String(b.question_type || 'numerical'),
        question_en: String(b.question_en).trim(),
        question_ta: String(b.question_ta || '').trim(),
        max_marks: Math.max(1, Number(b.max_marks || 10)),
        difficulty: String(b.difficulty || 'intermediate'),
        university_id: b.university_id || null,
        course_id: b.course_id || null,
        semester_id: b.semester_id || null,
        regulation_id: b.regulation_id || null,
        options_json: Array.isArray(b.options_json) ? b.options_json : [],
        correct_answer: String(b.correct_answer || '').trim(),
        expected_solution_en: String(b.expected_solution_en || '').trim(),
        expected_solution_ta: String(b.expected_solution_ta || '').trim(),
        source_url: String(b.source_url || '').trim(),
        academic_year: String(b.academic_year || '').trim(),
        verification_status: String(b.verification_status || 'verified'),
        is_published: b.is_published !== false
      })
      .select()
      .single();

    if (error) return res.status(400).json({ ok: false, error: { code: 'PRACTICE_QUESTION_SAVE_FAILED', message: error.message } });

    if (b.expected_solution_en || b.correct_answer || b.formula_used) {
      await db(req).from('question_solutions').insert({
        practice_question_id: data.id,
        solution_steps_json: Array.isArray(b.solution_steps_json) ? b.solution_steps_json : [],
        final_answer: String(b.correct_answer || '').trim(),
        formula_used: String(b.formula_used || '').trim(),
        explanation_en: String(b.expected_solution_en || '').trim(),
        explanation_ta: String(b.expected_solution_ta || '').trim(),
        source_url: String(b.source_url || '').trim(),
        verification_status: String(b.verification_status || 'verified'),
        created_by: req.auth.user.id
      });
    }

    await logAdmin(req, 'CREATE_PRACTICE_QUESTION', 'practice_questions', data.id, `Added ${data.max_marks}M practice question`);
    res.status(201).json({ ok: true, practiceQuestion: data });
  }));

  router.post('/exam-papers', asyncHandler(async (req, res) => {
    const b = req.body || {};
    if (!b.subject_id || !b.title) {
      return res.status(400).json({ ok: false, error: { code: 'INVALID_EXAM_PAPER', message: 'subject_id and title are required.' } });
    }
    const allowedCategories = new Set(['official_pyq', 'official_model', 'ai_generated_practice']);
    const paperCategory = allowedCategories.has(b.paper_category) ? b.paper_category : 'official_pyq';
    const { data, error } = await db(req)
      .from('exam_papers')
      .insert({
        subject_id: String(b.subject_id),
        title: String(b.title).trim(),
        title_ta: String(b.title_ta || '').trim(),
        university: String(b.university || '').trim(),
        college: String(b.college || '').trim(),
        department: String(b.department || 'Commerce').trim(),
        degree: String(b.degree || 'B.Com').trim(),
        semester: String(b.semester || '').trim(),
        regulation_year: String(b.regulation_year || '').trim(),
        exam_year: b.exam_year ? Number(b.exam_year) : null,
        max_marks: Math.max(10, Number(b.max_marks || 75)),
        paper_category: paperCategory,
        source_url: String(b.source_url || '').trim(),
        source_reference: String(b.source_reference || '').trim(),
        download_permitted: b.download_permitted !== false,
        verification_status: String(b.verification_status || (paperCategory === 'ai_generated_practice' ? 'pending_review' : 'verified')),
        is_verified_paper: paperCategory !== 'ai_generated_practice' && Boolean(b.is_verified_paper),
        uploaded_by: req.auth.user.id
      })
      .select()
      .single();

    if (error) return res.status(400).json({ ok: false, error: { code: 'PAPER_SAVE_FAILED', message: error.message } });
    await logAdmin(req, 'CREATE_EXAM_PAPER', 'exam_papers', data.id, `Added ${paperCategory}: ${data.title}`);
    res.status(201).json({ ok: true, paper: data });
  }));

  return router;
}
