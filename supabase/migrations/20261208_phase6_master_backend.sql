-- ============================================================================
-- Accountify AI — Phase 6 Master Backend & Role Security Migration
-- Safe & Idempotent: Run on existing Supabase PostgreSQL project.
-- Adds `user_roles`, normalized practice/performance tables, compatibility views
-- (`books`, `question_bank`, `bookmarks`), and private `student-documents` bucket.
-- ============================================================================

-- 1. Protected Role Mapping Table (`user_roles`) — 1:1 with auth.users
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  assigned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Backfill user_roles safely from existing profiles without touching admin roles
INSERT INTO public.user_roles (user_id, role)
SELECT p.id, CASE WHEN p.role = 'admin' THEN 'admin' ELSE 'student' END
FROM public.profiles p
ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role;

-- Update `public.is_admin()` to authorize only active accounts verified as 'admin' in profiles/user_roles
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    LEFT JOIN public.user_roles ur ON ur.user_id = p.id
    WHERE p.id = auth.uid()
      AND COALESCE(p.account_status, 'active') = 'active'
      AND (p.role = 'admin' OR ur.role = 'admin')
  );
$$;

-- Keep user_roles automatically populated as 'student' whenever a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_category TEXT;
  v_lang TEXT;
BEGIN
  v_category := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'learner_category'), ''), 'college');
  IF v_category NOT IN ('school', 'college', 'professional') THEN
    v_category := 'college';
  END IF;

  v_lang := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'preferred_language'), ''), 'en');
  IF v_lang NOT IN ('en', 'ta') THEN
    v_lang := 'en';
  END IF;

  INSERT INTO public.profiles (
    id, full_name, college_name, degree, department,
    academic_year, current_semester, learner_category, preferred_language,
    role, subscription_tier, subscription_status, account_status
  )
  VALUES (
    NEW.id,
    COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''), ''),
    COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'college_name'), ''), ''),
    COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'degree'), ''), ''),
    COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'department'), ''), ''),
    COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'academic_year'), ''), ''),
    COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'current_semester'), ''), ''),
    v_category,
    v_lang,
    'student',
    'free',
    'inactive',
    'active'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Sync profile role updates cleanly from admin actions
CREATE OR REPLACE FUNCTION public.sync_profile_to_user_roles()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, CASE WHEN NEW.role = 'admin' THEN 'admin' ELSE 'student' END)
  ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role, updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_sync_user_roles ON public.profiles;
CREATE TRIGGER trg_profiles_sync_user_roles
  AFTER INSERT OR UPDATE OF role ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_profile_to_user_roles();

-- 2. Normalized Accounting Practice Evaluation & Student Performance Tables
CREATE TABLE IF NOT EXISTS public.marking_schemes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  practice_question_id UUID REFERENCES public.practice_questions(id) ON DELETE CASCADE,
  exam_question_id UUID REFERENCES public.exam_questions(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  max_marks NUMERIC NOT NULL DEFAULT 10,
  steps_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.practice_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID REFERENCES public.practice_attempts(id) ON DELETE CASCADE,
  question_id UUID REFERENCES public.practice_questions(id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  answer_text TEXT NOT NULL DEFAULT '',
  working_notes_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.answer_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID REFERENCES public.practice_attempts(id) ON DELETE CASCADE,
  practice_answer_id UUID REFERENCES public.practice_answers(id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  max_marks NUMERIC NOT NULL DEFAULT 10,
  awarded_marks NUMERIC NOT NULL DEFAULT 0,
  is_estimated BOOLEAN NOT NULL DEFAULT TRUE,
  rubric_breakdown_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  feedback_en TEXT NOT NULL DEFAULT '',
  feedback_ta TEXT NOT NULL DEFAULT '',
  evaluator_provider TEXT NOT NULL DEFAULT 'gemini',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.student_performance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL DEFAULT 'overall',
  total_practice_attempts INT NOT NULL DEFAULT 0,
  total_exam_attempts INT NOT NULL DEFAULT 0,
  avg_practice_percentage NUMERIC NOT NULL DEFAULT 0,
  avg_exam_percentage NUMERIC NOT NULL DEFAULT 0,
  highest_exam_percentage NUMERIC NOT NULL DEFAULT 0,
  weak_units_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  strong_units_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, subject_id)
);

-- 3. Compatibility Views Preserving Canonical Names Without Bypassing RLS
CREATE OR REPLACE VIEW public.books WITH (security_invoker = true) AS
  SELECT * FROM public.study_materials WHERE material_kind IN ('book', 'pdf');

CREATE OR REPLACE VIEW public.question_bank WITH (security_invoker = true) AS
  SELECT * FROM public.exam_questions;

CREATE OR REPLACE VIEW public.bookmarks WITH (security_invoker = true) AS
  SELECT * FROM public.user_bookmarks;

REVOKE ALL ON public.books, public.question_bank, public.bookmarks FROM PUBLIC, anon;
GRANT SELECT ON public.books, public.question_bank, public.bookmarks TO authenticated;

-- 4. Updated_at Triggers & Indexes
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['user_roles', 'marking_schemes', 'practice_answers', 'answer_evaluations', 'student_performance']
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();', tbl, tbl);
  END LOOP;
END $$;

CREATE INDEX IF NOT EXISTS idx_user_roles_user ON public.user_roles (user_id, role);
CREATE INDEX IF NOT EXISTS idx_marking_schemes_pq ON public.marking_schemes (practice_question_id, exam_question_id);
CREATE INDEX IF NOT EXISTS idx_practice_answers_user ON public.practice_answers (user_id, attempt_id);
CREATE INDEX IF NOT EXISTS idx_answer_evaluations_user ON public.answer_evaluations (user_id, attempt_id);
CREATE INDEX IF NOT EXISTS idx_student_performance_user ON public.student_performance (user_id, subject_id);

-- 5. Strict Row Level Security (RLS)
REVOKE ALL ON public.user_roles FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own role or admin" ON public.user_roles;
CREATE POLICY "Users read own role or admin"
  ON public.user_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage user_roles" ON public.user_roles;
CREATE POLICY "Admins manage user_roles"
  ON public.user_roles FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

REVOKE ALL ON public.marking_schemes FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.marking_schemes TO authenticated;
ALTER TABLE public.marking_schemes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated read marking schemes" ON public.marking_schemes;
CREATE POLICY "Authenticated read marking schemes"
  ON public.marking_schemes FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins manage marking schemes" ON public.marking_schemes;
CREATE POLICY "Admins manage marking schemes"
  ON public.marking_schemes FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['practice_answers', 'answer_evaluations', 'student_performance']
  LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon;', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', tbl);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Students or admins read %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Students or admins read %s" ON public.%I FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_admin());', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Students write own %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Students write own %s" ON public.%I FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Students update own %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Students update own %s" ON public.%I FOR UPDATE TO authenticated USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id OR public.is_admin());', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Students or admins delete %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Students or admins delete %s" ON public.%I FOR DELETE TO authenticated USING (auth.uid() = user_id OR public.is_admin());', tbl, tbl);
  END LOOP;
END $$;

-- 6. Private Storage Bucket for Student Documents (`student-documents`)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('student-documents', 'student-documents', FALSE, 10485760, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'text/plain'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Users manage own student documents" ON storage.objects;
CREATE POLICY "Users manage own student documents"
  ON storage.objects FOR ALL TO authenticated
  USING (
    bucket_id = 'student-documents'
    AND (public.is_admin() OR (storage.foldername(name))[1] = auth.uid()::text)
  )
  WITH CHECK (
    bucket_id = 'student-documents'
    AND (public.is_admin() OR (storage.foldername(name))[1] = auth.uid()::text)
  );
