/**
 * Accountify AI — Examination & Revision Planner API Routes
 * All operations enforce authenticated ownership (`req.auth.user.id`).
 */

import express from 'express';
import { asyncHandler } from '../middleware/auth.js';

export function createExamsRouter(authMiddleware) {
  const router = express.Router();
  router.use(authMiddleware.requireAuth);

  router.get('/overview', asyncHandler(async (req, res) => {
    const db = req.auth.supabaseUser;
    const uid = req.auth.user.id;
    const [subjects, attempts, tests, plans] = await Promise.all([
      db.from('exam_subjects').select('*').order('sort_order', { ascending: true }),
      db.from('mock_test_attempts').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(50),
      db.from('mock_tests').select('*').order('created_at', { ascending: false }).limit(50),
      db.from('revision_plans').select('*').eq('user_id', uid).order('exam_date', { ascending: true })
    ]);

    res.status(200).json({
      ok: true,
      examSubjects: subjects.data || [],
      attempts: attempts.data || [],
      mockTests: tests.data || [],
      revisionPlans: plans.data || []
    });
  }));

  router.post('/attempts', asyncHandler(async (req, res) => {
    const body = req.body || {};
    const durationMinutes = Math.max(5, Math.min(240, Number(body.durationMinutes || 30)));
    const now = Date.now();

    const { data, error } = await req.auth.supabaseUser
      .from('mock_test_attempts')
      .insert({
        user_id: req.auth.user.id,
        test_id: body.testId || null,
        subject_id: String(body.subjectId || ''),
        test_title: String(body.testTitle || 'Timed Accountancy Exam'),
        test_mode: String(body.testMode || 'timed_exam'),
        config_json: body.configJson || {},
        question_snapshot_json: Array.isArray(body.questions) ? body.questions : [],
        status: 'in_progress',
        started_at: new Date(now).toISOString(),
        expires_at: new Date(now + durationMinutes * 60000).toISOString(),
        duration_minutes: durationMinutes,
        total_marks: Number(body.totalMarks || 0)
      })
      .select()
      .single();

    if (error) {
      return res.status(400).json({ ok: false, error: { code: 'CREATE_ATTEMPT_FAILED', message: error.message } });
    }
    res.status(201).json({ ok: true, attempt: data });
  }));

  router.put('/answers', asyncHandler(async (req, res) => {
    const body = req.body || {};
    if (!body.attemptId || !body.questionKey) {
      return res.status(400).json({ ok: false, error: { code: 'INVALID_ANSWER_PAYLOAD', message: 'attemptId and questionKey are required.' } });
    }

    const { data, error } = await req.auth.supabaseUser
      .from('mock_test_answers')
      .upsert({
        attempt_id: body.attemptId,
        user_id: req.auth.user.id,
        question_id: body.questionId || null,
        question_key: String(body.questionKey),
        question_type: String(body.questionType || 'mcq'),
        unit_number: Math.max(1, Number(body.unitNumber || 1)),
        question_text: String(body.questionText || ''),
        student_answer: String(body.studentAnswer || ''),
        is_marked_for_review: Boolean(body.isMarkedForReview),
        max_marks: Number(body.maxMarks || 1),
        answered_at: new Date().toISOString()
      }, { onConflict: 'attempt_id,question_key' })
      .select()
      .single();

    if (error) {
      return res.status(400).json({ ok: false, error: { code: 'SAVE_ANSWER_FAILED', message: error.message } });
    }
    res.status(200).json({ ok: true, answer: data });
  }));

  router.get('/revision-plans', asyncHandler(async (req, res) => {
    const { data, error } = await req.auth.supabaseUser
      .from('revision_plans')
      .select('*')
      .eq('user_id', req.auth.user.id)
      .order('exam_date', { ascending: true });

    if (error) {
      return res.status(500).json({ ok: false, error: { code: 'PLANS_FETCH_FAILED', message: error.message } });
    }
    res.status(200).json({ ok: true, plans: data || [] });
  }));

  router.post('/revision-plans', asyncHandler(async (req, res) => {
    const b = req.body || {};
    if (!b.subjectId || !b.planTitle) {
      return res.status(400).json({ ok: false, error: { code: 'INVALID_PLAN', message: 'subjectId and planTitle are required.' } });
    }

    const { data, error } = await req.auth.supabaseUser
      .from('revision_plans')
      .insert({
        user_id: req.auth.user.id,
        subject_id: String(b.subjectId),
        plan_title: String(b.planTitle).slice(0, 160),
        exam_date: b.examDate || null,
        daily_target_minutes: Math.max(10, Number(b.dailyTargetMinutes || 60)),
        daily_target_questions: Math.max(1, Number(b.dailyTargetQuestions || 10)),
        target_units_json: Array.isArray(b.targetUnits) ? b.targetUnits : [1, 2, 3, 4, 5],
        reminder_enabled: b.reminderEnabled !== false,
        reminder_time: String(b.reminderTime || '19:00'),
        notes: String(b.notes || '')
      })
      .select()
      .single();

    if (error) {
      return res.status(400).json({ ok: false, error: { code: 'PLAN_CREATE_FAILED', message: error.message } });
    }
    res.status(201).json({ ok: true, plan: data });
  }));

  router.delete('/revision-plans/:id', asyncHandler(async (req, res) => {
    const { error } = await req.auth.supabaseUser
      .from('revision_plans')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.auth.user.id);

    if (error) {
      return res.status(400).json({ ok: false, error: { code: 'PLAN_DELETE_FAILED', message: error.message } });
    }
    res.status(200).json({ ok: true });
  }));

  return router;
}
