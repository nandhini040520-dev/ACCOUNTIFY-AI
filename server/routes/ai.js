/**
 * Accountify AI — Backend AI Endpoints (`/api/ai/*`)
 * Secures Gemini / multi-provider calls on the Node server using `process.env.GEMINI_API_KEY`.
 */

import express from 'express';
import { createAiRouteHandlers } from '../lib/ai-bridge.js';
import { asyncHandler } from '../middleware/auth.js';

export function createAiRouter(authMiddleware, deps = {}) {
  const router = express.Router();
  const handlers = createAiRouteHandlers(deps);

  router.use(authMiddleware.requireAuth);

  router.post('/tutor', asyncHandler(handlers.tutor));
  router.post('/accounting-solver', asyncHandler(handlers.solver));
  router.post('/question-scanner', asyncHandler(handlers.scanner));
  router.post('/error-detective', asyncHandler(handlers.detective));
  router.post('/practice-evaluator', asyncHandler(handlers.practiceEvaluator));
  router.post('/exam-evaluator', asyncHandler(handlers.examEvaluator));
  router.post('/paper-extractor', authMiddleware.requireAdmin, asyncHandler(handlers.paperExtractor));

  router.get('/conversations', asyncHandler(async (req, res) => {
    const { data, error } = await req.auth.supabaseUser
      .from('ai_conversations')
      .select('id, title, language, subject, mode, created_at, updated_at')
      .eq('user_id', req.auth.user.id)
      .order('updated_at', { ascending: false })
      .limit(30);

    if (error) {
      return res.status(500).json({ ok: false, error: { code: 'CONVERSATIONS_FETCH_FAILED', message: error.message } });
    }
    res.status(200).json({ ok: true, conversations: data || [] });
  }));

  router.get('/conversations/:id/messages', asyncHandler(async (req, res) => {
    const convId = String(req.params.id || '').trim();
    const { data, error } = await req.auth.supabaseUser
      .from('ai_messages')
      .select('id, role, question, response, language, metadata, created_at')
      .eq('conversation_id', convId)
      .eq('user_id', req.auth.user.id)
      .order('created_at', { ascending: true })
      .limit(100);

    if (error) {
      return res.status(500).json({ ok: false, error: { code: 'MESSAGES_FETCH_FAILED', message: error.message } });
    }
    res.status(200).json({ ok: true, messages: data || [] });
  }));

  return router;
}
