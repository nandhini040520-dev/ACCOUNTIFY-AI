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

  return router;
}
