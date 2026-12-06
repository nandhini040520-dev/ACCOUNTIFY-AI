-- ============================================================================
-- Accountify AI — Phase 3 Database Migration: AI Conversations, Messages & Usage
-- Safe to run / re-run in the Supabase SQL Editor or via `supabase db push`.
-- Preserves all Phase 1 & Phase 2 tables and policies.
-- ============================================================================

-- Ensure shared updated_at trigger function exists if migration is run standalone
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- A. ai_conversations
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'New Study Session',
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'ta')),
  subject TEXT NOT NULL DEFAULT 'General Accountancy',
  mode TEXT NOT NULL DEFAULT 'tutor' CHECK (mode IN ('tutor', 'solver', 'scanner', 'error_detective')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.ai_conversations IS 'Student-owned AI study conversations (strictly scoped via RLS auth.uid() = user_id).';

DROP TRIGGER IF EXISTS trg_ai_conversations_updated_at ON public.ai_conversations;
CREATE TRIGGER trg_ai_conversations_updated_at
  BEFORE UPDATE ON public.ai_conversations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- B. ai_messages
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ai_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  question TEXT NOT NULL DEFAULT '',
  response TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'ta')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.ai_messages IS 'Messages belonging to a student AI conversation. Never stores API keys or raw binary files.';

-- Keep parent conversation updated_at fresh whenever messages are appended
CREATE OR REPLACE FUNCTION public.touch_ai_conversation_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  UPDATE public.ai_conversations
  SET updated_at = NOW()
  WHERE id = NEW.conversation_id
    AND user_id = NEW.user_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ai_messages_touch_conversation ON public.ai_messages;
CREATE TRIGGER trg_ai_messages_touch_conversation
  AFTER INSERT ON public.ai_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_ai_conversation_updated_at();

-- ============================================================================
-- C. ai_usage (Server-enforced rate limiting & daily quota tracking)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ai_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  request_type TEXT NOT NULL CHECK (request_type IN ('ai-tutor', 'ai-accounting-solver', 'ai-question-scanner', 'ai-error-detective')),
  status TEXT NOT NULL DEFAULT 'success' CHECK (status IN ('pending', 'success', 'rate_limited', 'error')),
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'ta')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.ai_usage IS 'Server-written AI usage ledger for request throttling and daily quotas. Read-only to owning student.';

-- ============================================================================
-- Indexes for Conversation History, Follow-Up Queries & Rate Limit Windows
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_ai_conversations_user_updated
  ON public.ai_conversations (user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_ai_messages_conv_created
  ON public.ai_messages (conversation_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_ai_messages_user_created
  ON public.ai_messages (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ai_usage_user_created
  ON public.ai_usage (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ai_usage_user_type_created
  ON public.ai_usage (user_id, request_type, created_at DESC);

-- ============================================================================
-- Row Level Security (RLS) & Strict Privilege Grants
-- ============================================================================

-- 1. ai_conversations: authenticated owners only
REVOKE ALL ON public.ai_conversations FROM PUBLIC;
REVOKE ALL ON public.ai_conversations FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_conversations TO authenticated;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students view own conversations" ON public.ai_conversations;
CREATE POLICY "Students view own conversations"
  ON public.ai_conversations FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students create own conversations" ON public.ai_conversations;
CREATE POLICY "Students create own conversations"
  ON public.ai_conversations FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students update own conversations" ON public.ai_conversations;
CREATE POLICY "Students update own conversations"
  ON public.ai_conversations FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students delete own conversations" ON public.ai_conversations;
CREATE POLICY "Students delete own conversations"
  ON public.ai_conversations FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- 2. ai_messages: authenticated owners only + verified parent conversation ownership
REVOKE ALL ON public.ai_messages FROM PUBLIC;
REVOKE ALL ON public.ai_messages FROM anon;
GRANT SELECT, INSERT, DELETE ON public.ai_messages TO authenticated;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students view own messages" ON public.ai_messages;
CREATE POLICY "Students view own messages"
  ON public.ai_messages FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.ai_conversations c
      WHERE c.id = ai_messages.conversation_id
        AND c.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Students insert own messages" ON public.ai_messages;
CREATE POLICY "Students insert own messages"
  ON public.ai_messages FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.ai_conversations c
      WHERE c.id = ai_messages.conversation_id
        AND c.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Students delete own messages" ON public.ai_messages;
CREATE POLICY "Students delete own messages"
  ON public.ai_messages FOR DELETE TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.ai_conversations c
      WHERE c.id = ai_messages.conversation_id
        AND c.user_id = auth.uid()
    )
  );

-- 3. ai_usage: students can read their own counts; only verified Edge Functions write
REVOKE ALL ON public.ai_usage FROM PUBLIC;
REVOKE ALL ON public.ai_usage FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.ai_usage FROM authenticated;
GRANT SELECT ON public.ai_usage TO authenticated;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students view own ai usage" ON public.ai_usage;
CREATE POLICY "Students view own ai usage"
  ON public.ai_usage FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
