-- ============================================================================
-- Accountify AI — Complete Master Database Schema, RLS, Storage & Realtime
-- Safe & Idempotent for your EXISTING Supabase project:
--   • Uses CREATE TABLE IF NOT EXISTS / ADD COLUMN IF NOT EXISTS
--   • Never deletes existing production tables or student records
--   • Run in Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Student & Admin Profiles (1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  college_name TEXT NOT NULL DEFAULT '',
  degree TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT '',
  academic_year TEXT NOT NULL DEFAULT '',
  current_semester TEXT NOT NULL DEFAULT '',
  learner_category TEXT NOT NULL DEFAULT 'college' CHECK (learner_category IN ('school', 'college', 'professional')),
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'ta')),
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  subscription_tier TEXT NOT NULL DEFAULT 'free' CHECK (subscription_tier IN ('free', 'premium')),
  subscription_status TEXT NOT NULL DEFAULT 'inactive' CHECK (subscription_status IN ('inactive', 'active', 'past_due', 'cancelled')),
  account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'suspended')),
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe column upgrades for existing projects
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS learner_category TEXT NOT NULL DEFAULT 'college';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS preferred_language TEXT NOT NULL DEFAULT 'en';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'student';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS subscription_tier TEXT NOT NULL DEFAULT 'free';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS subscription_status TEXT NOT NULL DEFAULT 'inactive';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS department TEXT NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS current_semester TEXT NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'active';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_account_status_check') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_account_status_check CHECK (account_status IN ('active', 'suspended'));
  END IF;
END $$;

COMMENT ON TABLE public.profiles IS 'Authenticated Accountify AI student/admin profiles synced 1:1 with auth.users.';

CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  assigned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Shared Timestamp & Security Helper Functions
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

CREATE OR REPLACE FUNCTION public.has_premium_access()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND COALESCE(account_status, 'active') = 'active'
      AND (
        role = 'admin'
        OR (subscription_tier = 'premium' AND subscription_status = 'active')
      )
  );
$$;

-- Prevent students from escalating role, subscription, or status via profile UPDATE
CREATE OR REPLACE FUNCTION public.protect_sensitive_profile_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.subscription_tier IS DISTINCT FROM OLD.subscription_tier
       OR NEW.subscription_status IS DISTINCT FROM OLD.subscription_status
       OR NEW.account_status IS DISTINCT FROM OLD.account_status THEN
      RAISE EXCEPTION 'Unauthorized modification of protected profile fields (role/subscription/status)';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_profiles_protect_sensitive ON public.profiles;
CREATE TRIGGER trg_profiles_protect_sensitive
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_sensitive_profile_columns();

-- 3. Auto-Create Profile Trigger on auth.users Signup (always initializes role='student')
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
    id,
    full_name,
    college_name,
    degree,
    department,
    academic_year,
    current_semester,
    learner_category,
    preferred_language,
    role,
    subscription_tier,
    subscription_status,
    account_status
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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

REVOKE ALL ON public.profiles FROM PUBLIC;
REVOKE ALL ON public.profiles FROM anon;
REVOKE INSERT, DELETE ON public.profiles FROM authenticated;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students can view own profile" ON public.profiles;
CREATE POLICY "Students can view own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Students can update own profile" ON public.profiles;
CREATE POLICY "Students can update own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- ============================================================================
-- 4. Curriculum & Content Catalog Tables
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.learning_subjects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_ta TEXT NOT NULL DEFAULT '',
  audience TEXT NOT NULL DEFAULT 'college' CHECK (audience IN ('school', 'college', 'professional', 'all')),
  level_label TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  description_ta TEXT NOT NULL DEFAULT '',
  icon_name TEXT NOT NULL DEFAULT 'book-open',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.chapters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT NOT NULL REFERENCES public.learning_subjects(id) ON DELETE CASCADE,
  chapter_key TEXT NOT NULL DEFAULT '',
  unit_number INT NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  title_ta TEXT NOT NULL DEFAULT '',
  audience TEXT NOT NULL DEFAULT 'college' CHECK (audience IN ('school', 'college', 'professional', 'all')),
  intro_en TEXT NOT NULL DEFAULT '',
  intro_ta TEXT NOT NULL DEFAULT '',
  topics_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  explanation_en TEXT NOT NULL DEFAULT '',
  explanation_ta TEXT NOT NULL DEFAULT '',
  definitions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  concepts_en TEXT NOT NULL DEFAULT '',
  concepts_ta TEXT NOT NULL DEFAULT '',
  formulas_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  practical_example_en TEXT NOT NULL DEFAULT '',
  practical_example_ta TEXT NOT NULL DEFAULT '',
  exam_questions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  practice_questions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS chapter_key TEXT NOT NULL DEFAULT '';
ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS intro_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS intro_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS topics_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS explanation_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS explanation_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS definitions_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS concepts_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS concepts_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS formulas_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS practical_example_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS practical_example_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS exam_questions_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS practice_questions_json JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS public.lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT NOT NULL REFERENCES public.learning_subjects(id) ON DELETE CASCADE,
  chapter_id UUID REFERENCES public.chapters(id) ON DELETE CASCADE,
  lesson_order INT NOT NULL DEFAULT 1,
  title_en TEXT NOT NULL,
  title_ta TEXT NOT NULL DEFAULT '',
  summary_en TEXT NOT NULL DEFAULT '',
  summary_ta TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '',
  body_ta TEXT NOT NULL DEFAULT '',
  difficulty TEXT NOT NULL DEFAULT 'beginner' CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  estimated_minutes INT NOT NULL DEFAULT 15,
  is_premium BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT NOT NULL REFERENCES public.learning_subjects(id) ON DELETE CASCADE,
  chapter_id UUID REFERENCES public.chapters(id) ON DELETE SET NULL,
  chapter_name TEXT NOT NULL DEFAULT '',
  unit_label TEXT NOT NULL DEFAULT 'Unit 1',
  topic TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  title_ta TEXT NOT NULL DEFAULT '',
  note_type TEXT NOT NULL DEFAULT 'text' CHECK (note_type IN ('pdf', 'text', 'handwritten', 'important', 'pyq')),
  marks_weightage INT CHECK (marks_weightage IN (2, 5, 10, 16)),
  audience TEXT NOT NULL DEFAULT 'college' CHECK (audience IN ('school', 'college', 'professional', 'all')),
  content_en TEXT NOT NULL DEFAULT '',
  content_ta TEXT NOT NULL DEFAULT '',
  pdf_path TEXT DEFAULT '',
  pdf_url TEXT DEFAULT '',
  is_premium BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.formulas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT DEFAULT '',
  category TEXT NOT NULL,
  audience TEXT NOT NULL DEFAULT 'all' CHECK (audience IN ('school', 'college', 'professional', 'all')),
  name_en TEXT NOT NULL,
  name_ta TEXT NOT NULL DEFAULT '',
  expression TEXT NOT NULL,
  variables_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  when_to_use_en TEXT NOT NULL DEFAULT '',
  when_to_use_ta TEXT NOT NULL DEFAULT '',
  explanation_en TEXT NOT NULL DEFAULT '',
  explanation_ta TEXT NOT NULL DEFAULT '',
  steps_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  worked_example TEXT NOT NULL DEFAULT '',
  practical_example_en TEXT NOT NULL DEFAULT '',
  practical_example_ta TEXT NOT NULL DEFAULT '',
  common_mistakes_en TEXT NOT NULL DEFAULT '',
  common_mistakes_ta TEXT NOT NULL DEFAULT '',
  practice_question TEXT NOT NULL DEFAULT '',
  practice_answer NUMERIC,
  practice_unit TEXT DEFAULT '',
  final_answer_text TEXT NOT NULL DEFAULT '',
  practice_solution TEXT DEFAULT '',
  is_premium BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS subject_id TEXT DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS when_to_use_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS when_to_use_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS steps_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS practical_example_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS practical_example_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS common_mistakes_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS common_mistakes_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS final_answer_text TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS public.solved_examples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT NOT NULL REFERENCES public.learning_subjects(id) ON DELETE CASCADE,
  chapter_id UUID REFERENCES public.chapters(id) ON DELETE SET NULL,
  method_name TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_ta TEXT NOT NULL DEFAULT '',
  question_en TEXT NOT NULL,
  question_ta TEXT NOT NULL DEFAULT '',
  working_steps_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  table_json JSONB,
  final_answer TEXT NOT NULL DEFAULT '',
  explanation_en TEXT NOT NULL DEFAULT '',
  explanation_ta TEXT NOT NULL DEFAULT '',
  is_premium BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT NOT NULL REFERENCES public.learning_subjects(id) ON DELETE CASCADE,
  chapter_name TEXT NOT NULL DEFAULT '',
  playlist_name TEXT NOT NULL DEFAULT '',
  playlist_url TEXT NOT NULL DEFAULT '',
  channel_name TEXT NOT NULL DEFAULT '',
  thumbnail_url TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  title_ta TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  description_ta TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'ta')),
  audience TEXT NOT NULL DEFAULT 'college' CHECK (audience IN ('school', 'college', 'professional', 'all')),
  level TEXT NOT NULL DEFAULT 'beginner',
  video_category TEXT NOT NULL DEFAULT 'concept',
  youtube_url TEXT NOT NULL,
  duration_label TEXT NOT NULL DEFAULT '12:00',
  is_premium BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS channel_name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS thumbnail_url TEXT NOT NULL DEFAULT '';
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS playlist_url TEXT NOT NULL DEFAULT '';
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS level TEXT NOT NULL DEFAULT 'beginner';
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS video_category TEXT NOT NULL DEFAULT 'concept';

CREATE TABLE IF NOT EXISTS public.study_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT NOT NULL REFERENCES public.learning_subjects(id) ON DELETE CASCADE,
  material_kind TEXT NOT NULL DEFAULT 'book' CHECK (material_kind IN ('book', 'pdf', 'standard', 'exam_guide')),
  title TEXT NOT NULL,
  title_ta TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL DEFAULT '',
  publisher_source TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'ta', 'bilingual')),
  audience TEXT NOT NULL DEFAULT 'all' CHECK (audience IN ('school', 'college', 'professional', 'all')),
  description_en TEXT NOT NULL DEFAULT '',
  description_ta TEXT NOT NULL DEFAULT '',
  license_type TEXT NOT NULL DEFAULT 'Open Educational Resource (OER)',
  online_read_url TEXT NOT NULL DEFAULT '',
  pdf_url TEXT NOT NULL DEFAULT '',
  storage_bucket TEXT NOT NULL DEFAULT 'books',
  storage_path TEXT NOT NULL DEFAULT '',
  is_premium BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.study_materials ADD COLUMN IF NOT EXISTS storage_bucket TEXT NOT NULL DEFAULT 'books';

CREATE TABLE IF NOT EXISTS public.uploaded_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_id TEXT NOT NULL CHECK (bucket_id IN ('study-materials', 'books', 'notes', 'images', 'documents')),
  storage_path TEXT NOT NULL,
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  material_kind TEXT NOT NULL DEFAULT 'pdf' CHECK (material_kind IN ('book', 'pdf', 'note', 'image', 'document')),
  subject_id TEXT DEFAULT '',
  is_premium BOOLEAN NOT NULL DEFAULT FALSE,
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (bucket_id, storage_path)
);

CREATE TABLE IF NOT EXISTS public.mock_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT NOT NULL REFERENCES public.learning_subjects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  title_ta TEXT NOT NULL DEFAULT '',
  test_type TEXT NOT NULL DEFAULT 'topic' CHECK (test_type IN ('topic', 'unit', 'full_syllabus', 'semester')),
  audience TEXT NOT NULL DEFAULT 'college' CHECK (audience IN ('school', 'college', 'professional', 'all')),
  duration_minutes INT NOT NULL DEFAULT 15,
  total_marks INT NOT NULL DEFAULT 10,
  is_premium BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES public.mock_tests(id) ON DELETE CASCADE,
  question_type TEXT NOT NULL DEFAULT 'mcq' CHECK (question_type IN ('mcq', 'true_false', 'fill_blank')),
  prompt_en TEXT NOT NULL,
  prompt_ta TEXT NOT NULL DEFAULT '',
  options_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  correct_answer TEXT NOT NULL,
  explanation_en TEXT NOT NULL DEFAULT '',
  explanation_ta TEXT NOT NULL DEFAULT '',
  marks INT NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.mock_tests DROP CONSTRAINT IF EXISTS mock_tests_test_type_check;
ALTER TABLE public.mock_tests
  ADD CONSTRAINT mock_tests_test_type_check
  CHECK (test_type IN ('topic', 'unit', 'full_syllabus', 'semester', 'custom', 'pattern'));

ALTER TABLE public.mock_tests
  ADD COLUMN IF NOT EXISTS maximum_marks NUMERIC NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS test_configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS difficulty TEXT NOT NULL DEFAULT 'intermediate',
  ADD COLUMN IF NOT EXISTS reveal_answers_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS scheduled_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS is_official_pattern BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS university_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.mock_tests DROP CONSTRAINT IF EXISTS mock_tests_difficulty_check;
ALTER TABLE public.mock_tests
  ADD CONSTRAINT mock_tests_difficulty_check
  CHECK (difficulty IN ('beginner', 'intermediate', 'advanced', 'university'));

CREATE TABLE IF NOT EXISTS public.exam_subjects (
  id TEXT PRIMARY KEY REFERENCES public.learning_subjects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  title_ta TEXT NOT NULL DEFAULT '',
  intro_en TEXT NOT NULL DEFAULT '',
  intro_ta TEXT NOT NULL DEFAULT '',
  revision_summary_en TEXT NOT NULL DEFAULT '',
  revision_summary_ta TEXT NOT NULL DEFAULT '',
  exam_weightage TEXT NOT NULL DEFAULT '100 Marks University Pattern',
  sort_order INT NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.exam_syllabus (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT NOT NULL REFERENCES public.exam_subjects(id) ON DELETE CASCADE,
  university TEXT NOT NULL DEFAULT 'General / Autonomous Commerce',
  college TEXT NOT NULL DEFAULT '',
  degree TEXT NOT NULL DEFAULT 'B.Com',
  department TEXT NOT NULL DEFAULT 'Commerce',
  semester TEXT NOT NULL DEFAULT 'Semester I',
  regulation_year TEXT NOT NULL DEFAULT '',
  syllabus_text_en TEXT NOT NULL DEFAULT '',
  syllabus_text_ta TEXT NOT NULL DEFAULT '',
  exam_pattern_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_verified_source BOOLEAN NOT NULL DEFAULT FALSE,
  source_reference TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.exam_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT NOT NULL REFERENCES public.exam_subjects(id) ON DELETE CASCADE,
  unit_number INT NOT NULL CHECK (unit_number >= 1),
  title TEXT NOT NULL,
  title_ta TEXT NOT NULL DEFAULT '',
  topics_en TEXT NOT NULL DEFAULT '',
  topics_ta TEXT NOT NULL DEFAULT '',
  definitions_en TEXT NOT NULL DEFAULT '',
  definitions_ta TEXT NOT NULL DEFAULT '',
  revision_notes_en TEXT NOT NULL DEFAULT '',
  revision_notes_ta TEXT NOT NULL DEFAULT '',
  weightage_marks INT NOT NULL DEFAULT 20,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subject_id, unit_number)
);

ALTER TABLE public.mock_tests
  ADD COLUMN IF NOT EXISTS unit_id UUID REFERENCES public.exam_units(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.exam_papers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT NOT NULL REFERENCES public.exam_subjects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  title_ta TEXT NOT NULL DEFAULT '',
  university TEXT NOT NULL DEFAULT '',
  college TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT 'Commerce',
  degree TEXT NOT NULL DEFAULT 'B.Com',
  semester TEXT NOT NULL DEFAULT '',
  exam_year INT CHECK (exam_year IS NULL OR exam_year BETWEEN 1990 AND 2100),
  exam_month TEXT NOT NULL DEFAULT '',
  max_marks INT NOT NULL DEFAULT 75,
  duration_minutes INT NOT NULL DEFAULT 180,
  bucket_id TEXT NOT NULL DEFAULT 'exam-papers',
  storage_path TEXT NOT NULL DEFAULT '',
  file_name TEXT NOT NULL DEFAULT '',
  file_size BIGINT NOT NULL DEFAULT 0,
  extraction_status TEXT NOT NULL DEFAULT 'none' CHECK (extraction_status IN ('none', 'pending_review', 'approved', 'rejected')),
  extracted_questions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_verified_paper BOOLEAN NOT NULL DEFAULT FALSE,
  source_reference TEXT NOT NULL DEFAULT '',
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.exam_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT NOT NULL REFERENCES public.exam_subjects(id) ON DELETE CASCADE,
  unit_id UUID REFERENCES public.exam_units(id) ON DELETE SET NULL,
  unit_number INT NOT NULL DEFAULT 1,
  chapter_name TEXT NOT NULL DEFAULT '',
  question_type TEXT NOT NULL DEFAULT 'mcq'
    CHECK (question_type IN (
      'mcq', 'true_false', 'fill_blank', 'short_answer', 'long_answer',
      'numerical', 'journal_entry', 'ledger', 'financial_statement'
    )),
  marks INT NOT NULL DEFAULT 2 CHECK (marks BETWEEN 1 AND 100),
  difficulty TEXT NOT NULL DEFAULT 'intermediate'
    CHECK (difficulty IN ('beginner', 'intermediate', 'advanced', 'university')),
  language TEXT NOT NULL DEFAULT 'bilingual' CHECK (language IN ('en', 'ta', 'bilingual')),
  question_en TEXT NOT NULL,
  question_ta TEXT NOT NULL DEFAULT '',
  options_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  correct_answer TEXT NOT NULL DEFAULT '',
  model_answer_en TEXT NOT NULL DEFAULT '',
  model_answer_ta TEXT NOT NULL DEFAULT '',
  explanation_en TEXT NOT NULL DEFAULT '',
  explanation_ta TEXT NOT NULL DEFAULT '',
  marking_scheme_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_type TEXT NOT NULL DEFAULT 'practice_bank'
    CHECK (source_type IN ('verified_syllabus', 'verified_pyq', 'admin_curated', 'practice_bank', 'ai_generated_review')),
  source_reference TEXT NOT NULL DEFAULT '',
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_important BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  paper_id UUID REFERENCES public.exam_papers(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.mock_test_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  test_id UUID REFERENCES public.mock_tests(id) ON DELETE SET NULL,
  subject_id TEXT NOT NULL DEFAULT '',
  test_title TEXT NOT NULL DEFAULT '',
  test_mode TEXT NOT NULL DEFAULT 'timed_exam'
    CHECK (test_mode IN ('custom_mock', 'pattern_exam', 'timed_exam', 'unit_test', 'full_syllabus')),
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  question_snapshot_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'submitted', 'auto_submitted', 'evaluated')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 minutes'),
  submitted_at TIMESTAMPTZ,
  duration_minutes INT NOT NULL DEFAULT 30,
  time_taken_seconds INT NOT NULL DEFAULT 0,
  total_marks NUMERIC NOT NULL DEFAULT 0,
  marks_obtained NUMERIC NOT NULL DEFAULT 0,
  percentage NUMERIC NOT NULL DEFAULT 0,
  evaluation_summary_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_ai_evaluated BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.mock_test_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.mock_test_attempts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id UUID REFERENCES public.exam_questions(id) ON DELETE SET NULL,
  question_key TEXT NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'mcq',
  unit_number INT NOT NULL DEFAULT 1,
  question_text TEXT NOT NULL DEFAULT '',
  student_answer TEXT NOT NULL DEFAULT '',
  answer_payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_marked_for_review BOOLEAN NOT NULL DEFAULT FALSE,
  max_marks NUMERIC NOT NULL DEFAULT 1,
  marks_awarded NUMERIC NOT NULL DEFAULT 0,
  is_correct BOOLEAN,
  is_ai_estimated BOOLEAN NOT NULL DEFAULT FALSE,
  evaluation_method TEXT NOT NULL DEFAULT 'pending'
    CHECK (evaluation_method IN ('pending', 'programmatic', 'ai_step_marking', 'manual_admin')),
  evaluation_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  feedback_en TEXT NOT NULL DEFAULT '',
  feedback_ta TEXT NOT NULL DEFAULT '',
  time_spent_seconds INT NOT NULL DEFAULT 0,
  answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (attempt_id, question_key)
);

CREATE TABLE IF NOT EXISTS public.revision_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL REFERENCES public.exam_subjects(id) ON DELETE CASCADE,
  plan_title TEXT NOT NULL,
  exam_date DATE,
  daily_target_minutes INT NOT NULL DEFAULT 60 CHECK (daily_target_minutes BETWEEN 10 AND 720),
  daily_target_questions INT NOT NULL DEFAULT 10 CHECK (daily_target_questions BETWEEN 1 AND 200),
  target_units_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  reminder_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  reminder_time TEXT NOT NULL DEFAULT '19:00',
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.revision_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES public.revision_plans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL DEFAULT '',
  unit_number INT NOT NULL DEFAULT 1,
  topic_title TEXT NOT NULL,
  target_date DATE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  completed_at TIMESTAMPTZ,
  minutes_spent INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.practice_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT NOT NULL REFERENCES public.learning_subjects(id) ON DELETE CASCADE,
  chapter_id UUID REFERENCES public.chapters(id) ON DELETE SET NULL,
  chapter_name TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  question_en TEXT NOT NULL,
  question_ta TEXT NOT NULL DEFAULT '',
  max_marks INT NOT NULL DEFAULT 10 CHECK (max_marks BETWEEN 1 AND 100),
  marking_rubric_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  expected_solution_en TEXT NOT NULL DEFAULT '',
  expected_solution_ta TEXT NOT NULL DEFAULT '',
  difficulty TEXT NOT NULL DEFAULT 'intermediate' CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

-- Parent attempt records must exist before their answer/evaluation foreign keys.
CREATE TABLE IF NOT EXISTS public.practice_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL DEFAULT '',
  chapter_name TEXT NOT NULL DEFAULT '',
  question_text TEXT NOT NULL,
  student_answer TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'ta')),
  max_marks NUMERIC NOT NULL DEFAULT 10,
  marks_obtained NUMERIC NOT NULL DEFAULT 0,
  percentage NUMERIC NOT NULL DEFAULT 0,
  evaluation_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ai_provider TEXT NOT NULL DEFAULT 'gemini',
  ai_model TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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

-- ============================================================================
-- 5. Student Activity, Progress, Practice, Accounting Lab, AI & Analytics Tables
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.user_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL,
  item_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, item_type, item_id)
);

-- Safely widen user_bookmarks.item_type to support notes, videos, formulas, books & materials
ALTER TABLE public.user_bookmarks DROP CONSTRAINT IF EXISTS user_bookmarks_item_type_check;
ALTER TABLE public.user_bookmarks
  ADD CONSTRAINT user_bookmarks_item_type_check
  CHECK (item_type IN ('note', 'video', 'formula', 'material', 'book', 'lesson', 'solved_example'));

CREATE TABLE IF NOT EXISTS public.video_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  video_id TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT TRUE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, video_id)
);

CREATE TABLE IF NOT EXISTS public.test_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  test_id TEXT NOT NULL,
  test_title TEXT NOT NULL DEFAULT '',
  subject_id TEXT NOT NULL DEFAULT '',
  score NUMERIC NOT NULL DEFAULT 0,
  total_marks NUMERIC NOT NULL DEFAULT 0,
  percentage NUMERIC NOT NULL DEFAULT 0,
  time_taken_seconds INT NOT NULL DEFAULT 0,
  answers_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.student_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL REFERENCES public.learning_subjects(id) ON DELETE CASCADE,
  chapter_key TEXT NOT NULL,
  chapter_title TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'started' CHECK (status IN ('started', 'completed')),
  progress_percent INT NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  last_studied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, subject_id, chapter_key)
);

CREATE TABLE IF NOT EXISTS public.accounting_lab_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tool_key TEXT NOT NULL CHECK (tool_key IN ('journal', 'ledger', 'trial_balance', 'cash_book', 'trading', 'pnl', 'balance_sheet', 'brs', 'depreciation', 'ratios')),
  title TEXT NOT NULL DEFAULT '',
  input_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  output_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.student_exam_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subject_name TEXT NOT NULL DEFAULT '',
  exam_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_code TEXT NOT NULL DEFAULT 'free' CHECK (plan_code IN ('free', 'premium_monthly', 'premium_semester', 'premium_annual')),
  status TEXT NOT NULL DEFAULT 'inactive' CHECK (status IN ('inactive', 'pending_verification', 'active', 'cancelled', 'expired')),
  provider TEXT DEFAULT '',
  provider_payment_id TEXT DEFAULT '',
  verified_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS public.ai_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  request_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'success' CHECK (status IN ('pending', 'success', 'rate_limited', 'error')),
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'ta')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ai_usage DROP CONSTRAINT IF EXISTS ai_usage_request_type_check;
ALTER TABLE public.ai_usage
  ADD CONSTRAINT ai_usage_request_type_check
  CHECK (request_type IN ('ai-tutor', 'ai-accounting-solver', 'ai-question-scanner', 'ai-error-detective', 'ai-practice-evaluator', 'ai-exam-evaluator', 'ai-paper-extractor'));

CREATE TABLE IF NOT EXISTS public.login_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_email TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'student',
  user_agent TEXT NOT NULL DEFAULT '',
  logged_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.admin_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  target_table TEXT NOT NULL DEFAULT '',
  target_id TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Compatibility Views (preserves canonical aliases without duplicating tables or bypassing RLS)
CREATE OR REPLACE VIEW public.subjects WITH (security_invoker = true) AS SELECT * FROM public.learning_subjects;
CREATE OR REPLACE VIEW public.youtube_videos WITH (security_invoker = true) AS SELECT * FROM public.videos;
CREATE OR REPLACE VIEW public.test_results WITH (security_invoker = true) AS SELECT * FROM public.test_attempts;
CREATE OR REPLACE VIEW public.books WITH (security_invoker = true) AS SELECT * FROM public.study_materials WHERE material_kind IN ('book', 'pdf');
CREATE OR REPLACE VIEW public.question_bank WITH (security_invoker = true) AS SELECT * FROM public.exam_questions;
CREATE OR REPLACE VIEW public.bookmarks WITH (security_invoker = true) AS SELECT * FROM public.user_bookmarks;

REVOKE ALL ON public.subjects, public.youtube_videos, public.test_results, public.books, public.question_bank, public.bookmarks FROM PUBLIC, anon;
GRANT SELECT ON public.subjects, public.youtube_videos, public.test_results, public.books, public.question_bank, public.bookmarks TO authenticated;

-- Keep parent AI conversation timestamp updated automatically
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

-- Attach updated_at triggers safely across all mutable tables
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'learning_subjects', 'chapters', 'lessons', 'notes', 'formulas', 'solved_examples',
    'videos', 'study_materials', 'mock_tests', 'practice_questions', 'user_roles',
    'marking_schemes', 'practice_answers', 'answer_evaluations', 'student_performance',
    'exam_subjects', 'exam_syllabus', 'exam_units', 'exam_papers', 'exam_questions',
    'mock_test_attempts', 'mock_test_answers', 'revision_plans', 'revision_progress',
    'student_progress', 'accounting_lab_runs', 'subscriptions', 'ai_conversations'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();', tbl, tbl);
  END LOOP;
END $$;

-- ============================================================================
-- 6. Performance Indexes
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_chapters_subject ON public.chapters (subject_id, unit_number);
CREATE INDEX IF NOT EXISTS idx_lessons_subject ON public.lessons (subject_id, lesson_order);
CREATE INDEX IF NOT EXISTS idx_notes_subject ON public.notes (subject_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_videos_subject_lang ON public.videos (subject_id, language);
CREATE INDEX IF NOT EXISTS idx_solved_examples_subject ON public.solved_examples (subject_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_study_materials_subject_kind ON public.study_materials (subject_id, material_kind);
CREATE INDEX IF NOT EXISTS idx_uploaded_files_bucket ON public.uploaded_files (bucket_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_practice_questions_subject ON public.practice_questions (subject_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_practice_attempts_user_created ON public.practice_attempts (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_practice_attempts_subject ON public.practice_attempts (user_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_test_attempts_user_created ON public.test_attempts (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_student_progress_user_recent ON public.student_progress (user_id, last_studied_at DESC);
CREATE INDEX IF NOT EXISTS idx_lab_runs_user_tool ON public.accounting_lab_runs (user_id, tool_key, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_user_updated ON public.ai_conversations (user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_messages_conv_created ON public.ai_messages (conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_ai_usage_user_type_created ON public.ai_usage (user_id, request_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_history_user_time ON public.login_history (user_id, logged_in_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_activity_recent ON public.admin_activity (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_exam_syllabus_subject ON public.exam_syllabus (subject_id, university, semester);
CREATE INDEX IF NOT EXISTS idx_exam_units_subject_num ON public.exam_units (subject_id, unit_number);
CREATE INDEX IF NOT EXISTS idx_exam_questions_subject_unit ON public.exam_questions (subject_id, unit_number, marks, question_type);
CREATE INDEX IF NOT EXISTS idx_exam_papers_subject_year ON public.exam_papers (subject_id, exam_year DESC, university);
CREATE INDEX IF NOT EXISTS idx_mock_test_attempts_user_status ON public.mock_test_attempts (user_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mock_test_attempts_subject ON public.mock_test_attempts (user_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_mock_test_answers_attempt ON public.mock_test_answers (attempt_id, unit_number);
CREATE INDEX IF NOT EXISTS idx_revision_plans_user ON public.revision_plans (user_id, exam_date);
CREATE INDEX IF NOT EXISTS idx_revision_progress_plan ON public.revision_progress (plan_id, unit_number);
CREATE INDEX IF NOT EXISTS idx_user_roles_user ON public.user_roles (user_id, role);
CREATE INDEX IF NOT EXISTS idx_marking_schemes_pq ON public.marking_schemes (practice_question_id, exam_question_id);
CREATE INDEX IF NOT EXISTS idx_practice_answers_user ON public.practice_answers (user_id, attempt_id);
CREATE INDEX IF NOT EXISTS idx_answer_evaluations_user ON public.answer_evaluations (user_id, attempt_id);
CREATE INDEX IF NOT EXISTS idx_student_performance_user ON public.student_performance (user_id, subject_id);

-- ============================================================================
-- 7. Row Level Security (RLS) Policies & Grants
-- ============================================================================

-- Catalog tables: authenticated read, admin write
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'learning_subjects', 'chapters', 'lessons', 'notes', 'formulas',
    'solved_examples', 'videos', 'study_materials', 'mock_tests', 'practice_questions',
    'exam_subjects', 'exam_syllabus', 'exam_units', 'exam_papers', 'marking_schemes'
  ]
  LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon;', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', tbl);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Authenticated users read %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Authenticated users read %s" ON public.%I FOR SELECT TO authenticated USING (true);', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Admins manage %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Admins manage %s" ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());', tbl, tbl);
  END LOOP;
END $$;

-- Uploaded files metadata: authenticated read (respecting premium flag), admin write
REVOKE ALL ON public.uploaded_files FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.uploaded_files TO authenticated;
ALTER TABLE public.uploaded_files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users read uploaded files metadata" ON public.uploaded_files;
CREATE POLICY "Authenticated users read uploaded files metadata"
  ON public.uploaded_files FOR SELECT TO authenticated
  USING (public.is_admin() OR NOT is_premium OR public.has_premium_access());

DROP POLICY IF EXISTS "Admins manage uploaded files metadata" ON public.uploaded_files;
CREATE POLICY "Admins manage uploaded files metadata"
  ON public.uploaded_files FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Questions: free test questions readable by authenticated; premium requires premium/admin
REVOKE ALL ON public.questions FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.questions TO authenticated;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read allowed questions" ON public.questions;
CREATE POLICY "Students read allowed questions"
  ON public.questions FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.mock_tests t
      WHERE t.id = questions.test_id
        AND (t.is_premium = FALSE OR public.has_premium_access())
    )
  );

DROP POLICY IF EXISTS "Admins manage questions" ON public.questions;
CREATE POLICY "Admins manage questions"
  ON public.questions FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Phase 5 Exam Questions: students read published items; admins manage all
REVOKE ALL ON public.exam_questions FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exam_questions TO authenticated;
ALTER TABLE public.exam_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read published exam questions" ON public.exam_questions;
CREATE POLICY "Students read published exam questions"
  ON public.exam_questions FOR SELECT TO authenticated
  USING (is_published = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage exam questions" ON public.exam_questions;
CREATE POLICY "Admins manage exam questions"
  ON public.exam_questions FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Student-owned activity tables: strictly own rows (admins may view aggregate analytics where permitted)
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['user_bookmarks', 'student_exam_reminders', 'accounting_lab_runs', 'student_progress', 'revision_plans', 'revision_progress']
  LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon;', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', tbl);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Users manage own %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Users manage own %s" ON public.%I FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);', tbl, tbl);
  END LOOP;
END $$;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['video_progress', 'test_attempts', 'practice_attempts', 'mock_test_attempts', 'mock_test_answers', 'practice_answers', 'answer_evaluations', 'student_performance']
  LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon;', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', tbl);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Students or admins read %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Students or admins read %s" ON public.%I FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_admin());', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Students write own %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Students write own %s" ON public.%I FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Students update own %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Students update own %s" ON public.%I FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Students or admins delete %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Students or admins delete %s" ON public.%I FOR DELETE TO authenticated USING (auth.uid() = user_id OR public.is_admin());', tbl, tbl);
  END LOOP;
END $$;

-- AI conversations & messages: strictly owning student only
REVOKE ALL ON public.ai_conversations FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_conversations TO authenticated;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students manage own ai conversations" ON public.ai_conversations;
CREATE POLICY "Students manage own ai conversations"
  ON public.ai_conversations FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

REVOKE ALL ON public.ai_messages FROM PUBLIC, anon;
GRANT SELECT, INSERT, DELETE ON public.ai_messages TO authenticated;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students manage own ai messages" ON public.ai_messages;
CREATE POLICY "Students manage own ai messages"
  ON public.ai_messages FOR ALL TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.ai_conversations c
      WHERE c.id = ai_messages.conversation_id
        AND c.user_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.ai_conversations c
      WHERE c.id = ai_messages.conversation_id
        AND c.user_id = auth.uid()
    )
  );

-- ai_usage: students read own, admins read stats; writes strictly via Edge Functions
REVOKE ALL ON public.ai_usage FROM PUBLIC, anon;
REVOKE INSERT, UPDATE, DELETE ON public.ai_usage FROM authenticated;
GRANT SELECT ON public.ai_usage TO authenticated;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students or admins view ai usage" ON public.ai_usage;
CREATE POLICY "Students or admins view ai usage"
  ON public.ai_usage FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

-- login_history: user logs own logins; admins view audit log
REVOKE ALL ON public.login_history FROM PUBLIC, anon;
GRANT SELECT, INSERT ON public.login_history TO authenticated;
ALTER TABLE public.login_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students view own login history or admin" ON public.login_history;
CREATE POLICY "Students view own login history or admin"
  ON public.login_history FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Students insert own login event" ON public.login_history;
CREATE POLICY "Students insert own login event"
  ON public.login_history FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- subscriptions: read-only for owning student or admin
REVOKE ALL ON public.subscriptions FROM PUBLIC, anon;
REVOKE INSERT, UPDATE, DELETE ON public.subscriptions FROM authenticated;
GRANT SELECT ON public.subscriptions TO authenticated;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students view own subscriptions" ON public.subscriptions;
CREATE POLICY "Students view own subscriptions"
  ON public.subscriptions FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

-- admin_activity: strictly Admin-only
REVOKE ALL ON public.admin_activity FROM PUBLIC, anon;
GRANT SELECT, INSERT ON public.admin_activity TO authenticated;
ALTER TABLE public.admin_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage admin_activity" ON public.admin_activity;
CREATE POLICY "Admins manage admin_activity"
  ON public.admin_activity FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 8. Server-Side Admin Analytics RPC (Strictly is_admin())
-- ============================================================================
CREATE OR REPLACE FUNCTION public.admin_get_platform_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Administrator role required.';
  END IF;

  SELECT jsonb_build_object(
    'total_students', (SELECT COUNT(*) FROM public.profiles WHERE role = 'student'),
    'total_admins', (SELECT COUNT(*) FROM public.profiles WHERE role = 'admin'),
    'active_users_7d', (SELECT COUNT(DISTINCT user_id) FROM public.login_history WHERE logged_in_at >= NOW() - INTERVAL '7 days'),
    'total_logins', (SELECT COUNT(*) FROM public.login_history),
    'total_practice_attempts', (SELECT COUNT(*) FROM public.practice_attempts),
    'total_test_attempts', (SELECT COUNT(*) FROM public.test_attempts),
    'total_mock_test_attempts', (SELECT COUNT(*) FROM public.mock_test_attempts),
    'total_exam_questions', (SELECT COUNT(*) FROM public.exam_questions),
    'total_exam_papers', (SELECT COUNT(*) FROM public.exam_papers),
    'total_lab_runs', (SELECT COUNT(*) FROM public.accounting_lab_runs),
    'avg_test_percentage', COALESCE((SELECT ROUND(AVG(percentage), 1) FROM public.test_attempts), 0),
    'avg_exam_percentage', COALESCE((SELECT ROUND(AVG(percentage), 1) FROM public.mock_test_attempts WHERE status IN ('submitted', 'auto_submitted', 'evaluated')), 0),
    'avg_practice_percentage', COALESCE((SELECT ROUND(AVG(percentage), 1) FROM public.practice_attempts), 0),
    'total_notes', (SELECT COUNT(*) FROM public.notes),
    'total_books', (SELECT COUNT(*) FROM public.study_materials),
    'total_uploaded_files', (SELECT COUNT(*) FROM public.uploaded_files),
    'total_videos', (SELECT COUNT(*) FROM public.videos),
    'total_formulas', (SELECT COUNT(*) FROM public.formulas),
    'total_ai_requests', (SELECT COUNT(*) FROM public.ai_usage),
    'ai_requests_24h', (SELECT COUNT(*) FROM public.ai_usage WHERE created_at >= NOW() - INTERVAL '24 hours')
  ) INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_platform_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_platform_stats() TO authenticated;

-- ============================================================================
-- 9. Supabase Storage Buckets & Strict Security Policies
--    Private buckets: study-materials, books, notes, images, documents
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('study-materials', 'study-materials', FALSE, 15728640, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'text/plain']),
  ('books', 'books', FALSE, 15728640, ARRAY['application/pdf', 'application/epub+zip']),
  ('notes', 'notes', FALSE, 15728640, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'text/plain']),
  ('images', 'images', FALSE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('documents', 'documents', FALSE, 15728640, ARRAY['application/pdf', 'text/plain', 'text/csv']),
  ('exam-papers', 'exam-papers', FALSE, 15728640, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
  ('student-documents', 'student-documents', FALSE, 10485760, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'text/plain'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Authenticated users read educational storage" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users read study materials" ON storage.objects;
CREATE POLICY "Authenticated users read educational storage"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id IN ('study-materials', 'books', 'notes', 'documents')
    AND (
      public.is_admin()
      OR name NOT LIKE 'premium/%'
      OR public.has_premium_access()
    )
  );

DROP POLICY IF EXISTS "Authenticated users read own or admin images" ON storage.objects;
CREATE POLICY "Authenticated users read own or admin images"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'images'
    AND (
      public.is_admin()
      OR (storage.foldername(name))[1] = auth.uid()::text
      OR name LIKE 'public/%'
    )
  );

DROP POLICY IF EXISTS "Users upload own scanner images" ON storage.objects;
CREATE POLICY "Users upload own scanner images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'images'
    AND (
      public.is_admin()
      OR (storage.foldername(name))[1] = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS "Users delete own images or admins delete any" ON storage.objects;
CREATE POLICY "Users delete own images or admins delete any"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'images'
    AND (
      public.is_admin()
      OR (storage.foldername(name))[1] = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS "Admins manage educational buckets insert" ON storage.objects;
DROP POLICY IF EXISTS "Admins upload study materials" ON storage.objects;
CREATE POLICY "Admins manage educational buckets insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('study-materials', 'books', 'notes', 'documents', 'exam-papers')
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Admins manage educational buckets update" ON storage.objects;
DROP POLICY IF EXISTS "Admins update study materials" ON storage.objects;
CREATE POLICY "Admins manage educational buckets update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('study-materials', 'books', 'notes', 'documents', 'images', 'exam-papers')
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id IN ('study-materials', 'books', 'notes', 'documents', 'images', 'exam-papers')
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Admins manage educational buckets delete" ON storage.objects;
DROP POLICY IF EXISTS "Admins delete study materials" ON storage.objects;
CREATE POLICY "Admins manage educational buckets delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id IN ('study-materials', 'books', 'notes', 'documents', 'exam-papers')
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Authenticated users read exam papers storage" ON storage.objects;
CREATE POLICY "Authenticated users read exam papers storage"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'exam-papers');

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

-- Protected `user_roles` RLS: read own role only; admin writes strictly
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

-- ============================================================================
-- 10. Supabase Realtime Publication (Safe Idempotent Registration)
-- ============================================================================
DO $$
DECLARE
  tbl TEXT;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH tbl IN ARRAY ARRAY[
      'learning_subjects', 'chapters', 'lessons', 'notes', 'formulas',
      'videos', 'study_materials', 'uploaded_files', 'practice_attempts',
      'test_attempts', 'student_progress', 'accounting_lab_runs',
      'user_bookmarks', 'video_progress', 'login_history', 'ai_usage', 'admin_activity',
      'exam_subjects', 'exam_syllabus', 'exam_units', 'exam_papers',
      'exam_questions', 'mock_test_attempts', 'mock_test_answers',
      'revision_plans', 'revision_progress'
    ]
    LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = tbl
      ) THEN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', tbl);
      END IF;
    END LOOP;
  END IF;
END $$;

-- ============================================================================
-- 11. Initial 13-Subject Curriculum Seed (+ integrated Taxation & GST alias)
-- ============================================================================
INSERT INTO public.learning_subjects (id, name, name_ta, audience, level_label, description, description_ta, icon_name, sort_order)
VALUES
  ('financial-accounting', 'Financial Accounting', 'நிதி கணக்கியல்', 'all', '11th Std / 1st Year', 'Master journal entries, ledgers, trial balance, depreciation, BRS, and final accounts.', 'குறிப்பேடு, பேரேடு, இருப்பாய்வு, தேய்மானம் மற்றும் இறுதி கணக்குகளைக் கற்றுக்கொள்ளுங்கள்.', 'book-open', 1),
  ('corporate-accounting', 'Corporate Accounting', 'நிறுவன கணக்கியல்', 'college', '2nd Year Commerce', 'Learn issue & forfeiture of shares, debentures, goodwill valuation, and Schedule III accounts.', 'பங்குகள் வெளியீடு, பறிமுதல், கடன் பத்திரங்கள் மற்றும் நிறுவன இறுதி கணக்குகள்.', 'building', 2),
  ('cost-accounting', 'Cost Accounting', 'அடக்கவிலை கணக்கியல்', 'college', '2nd Year Commerce', 'Prepare cost sheets, control material inventory (EOQ, FIFO/LIFO), and overhead allocation.', 'அடக்கவிலைப் பட்டியல், சரக்கு கட்டுப்பாடு (EOQ, FIFO/LIFO) மற்றும் மேற்செலவுப் பகிர்வு.', 'layers', 3),
  ('management-accounting', 'Management Accounting', 'மேலாண்மை கணக்கியல்', 'college', 'Final Year Commerce', 'Analyze financial ratios, cash flow statements, marginal costing, and break-even points.', 'நிதி விகிதங்கள், ரொக்க ஓட்ட அறிக்கை மற்றும் இலாப-நட்டமற்ற புள்ளி பகுப்பாய்வு.', 'bar-chart', 4),
  ('partnership-accounting', 'Partnership Accounting', 'கூட்டாண்மை கணக்கியல்', 'all', '12th Std / 1st Year', 'Solve admission, retirement, death of a partner, goodwill treatment, and firm dissolution.', 'கூட்டாளி சேர்க்கை, விலகல், நற்பெயர் மதிப்பீடு மற்றும் கூட்டாண்மை கலைப்பு.', 'users', 5),
  ('advanced-accounting', 'Advanced Accounting', 'மேம்பட்ட கணக்கியல்', 'college', '3rd Year / M.Com', 'Master branch accounts, departmental accounts, hire purchase, insolvency, and holding companies.', 'கிளைக் கணக்குகள், துறைவாரிக் கணக்குகள், தவணைக் கொள்முதல் மற்றும் இணைப்பு கணக்குகள்.', 'trending-up', 6),
  ('taxation', 'Taxation', 'வரிவிதிப்பு (Income Tax)', 'professional', 'Final Year / Practitioners', 'Compute residential status, five heads of income, deductions (80C–80U), and total tax liability.', 'வருமான வரி நிலை, 5 வருமானத் தலைப்புகள், வரி விலக்குகள் மற்றும் வரி கணக்கீடு.', 'receipt', 7),
  ('gst', 'GST (Goods & Services Tax)', 'சரக்கு மற்றும் சேவை வரி (GST)', 'professional', 'Final Year / Practitioners', 'Master CGST, SGST, IGST, time & value of supply, Input Tax Credit (ITC) set-off, and GSTR returns.', 'CGST, SGST, IGST, உள்ளீட்டு வரி வரவு (ITC) சரிசெய்தல் மற்றும் GSTR அறிக்கைகள்.', 'receipt', 8),
  ('taxation-gst', 'Taxation and GST (Combined)', 'வரிவிதிப்பு மற்றும் GST', 'professional', 'Final Year / Practitioners', 'Integrated direct tax & GST computation track covering income tax and ITC set-off rules.', 'வருமான வரி மற்றும் GST உள்ளீட்டு வரி வரவு (ITC) ஒருங்கிணைந்த பாடத்திட்டம்.', 'receipt', 9),
  ('auditing', 'Auditing', 'தணிக்கையியல்', 'college', 'Final Year Commerce', 'Understand audit planning, internal control, vouching, verification, and audit reports.', 'தணிக்கைத் திட்டம், அகக் கட்டுப்பாடு, சான்றாய்வு மற்றும் சொத்து சரிபார்த்தல்.', 'shield-check', 10),
  ('financial-management', 'Financial Management', 'நிதி மேலாண்மை', 'professional', 'Final Year / Practitioners', 'Master time value of money, WACC, capital budgeting (NPV, IRR), and working capital.', 'பணத்தின் கால மதிப்பு, மூலதனச் செலவு, NPV/IRR மற்றும் செயல்பாட்டு மூலதன மேலாண்மை.', 'trending-up', 11),
  ('banking-finance', 'Banking and Finance', 'வங்கியியல் மற்றும் நிதி', 'college', '2nd / Final Year', 'Explore commercial banking, RBI monetary tools, NPAs, bank final accounts, and negotiable instruments.', 'வணிக வங்கிகள், RBI கொள்கைகள், வாராக்கடன் (NPA), வங்கி கணக்குகள் மற்றும் மாற்றுமுறை ஆவணங்கள்.', 'building', 12),
  ('accounting-standards', 'Accounting Standards (AS & Ind AS)', 'கணக்கியல் தரநிலைகள்', 'professional', 'Final Year / CA / M.Com', 'Study AS-2 Inventory, AS-3 Cash Flow, AS-10 PPE, Revenue Recognition, and Ind AS convergence.', 'சரக்கு மதிப்பீடு (AS-2), ரொக்க ஓட்டம் (AS-3), நிலைச் சொத்து (AS-10) மற்றும் Ind AS தரநிலைகள்.', 'file-check', 13),
  ('computerized-accounting', 'Computerized Accounting', 'கணினிமயமாக்கப்பட்ட கணக்கியல்', 'all', '12th Std / B.Com CA', 'Learn Tally Prime vouchers, GST ledgers, spreadsheet financial modeling, and ERP audit trails.', 'டாலி பிரைம் (Tally Prime), GST லெட்ஜர்கள், எக்செல் நிதி சூத்திரங்கள் மற்றும் டிஜிட்டல் கணக்கியல்.', 'calculator', 14)
ON CONFLICT (id) DO NOTHING;

-- Phase 5 Initial 10-Subject Exam Metadata Seed
INSERT INTO public.exam_subjects (id, title, title_ta, intro_en, intro_ta, revision_summary_en, revision_summary_ta, exam_weightage, sort_order)
VALUES
  ('financial-accounting', 'Financial Accounting', 'நிதி கணக்கியல்', 'Foundation university course covering accounting conventions, journal/ledger mechanics, BRS, depreciation, bills of exchange, single entry, and sole-proprietor final accounts.', 'கணக்கியல் மரபுகள், குறிப்பேடு, பேரேடு, வங்கி சரிகட்டும் பட்டியல், தேய்மானம் மற்றும் இறுதி கணக்குகளை உள்ளடக்கிய அடிப்படைப் பாடம்.', 'Focus heavily on Adjustment Entries in Final Accounts, SLM vs WDV depreciation schedules, and BRS passbook/cashbook reconciliation differences.', 'இறுதி கணக்கு சரிகட்டுதல்கள், SLM/WDV தேய்மானம் மற்றும் BRS வேறுபாடுகளில் அதிக கவனம் செலுத்துங்கள்.', '100 Marks (25 Internal + 75 University)', 1),
  ('corporate-accounting', 'Corporate Accounting', 'நிறுவன கணக்கியல்', 'Covers share capital issue, pro-rata allotment, forfeiture & reissue, preference share/debenture redemption, goodwill & share valuation, and Schedule III company statements.', 'பங்கு வெளியீடு, பறிமுதல், கடன் பத்திர மீட்பு, நற்பெயர் மதிப்பீடு மற்றும் Schedule III நிறுவன நிதி அறிக்கைகளை உள்ளடக்கியது.', 'Revise pro-rata forfeiture journal entries, Capital Reserve transfers, and Schedule III Balance Sheet headings.', 'Pro-rata பறிமுதல் பதிவுகள், Capital Reserve மாற்றம் மற்றும் Schedule III தலைப்புகளை நினைவுகூருங்கள்.', '100 Marks (25 Internal + 75 University)', 2),
  ('cost-accounting', 'Cost Accounting', 'அடக்கவிலை கணக்கியல்', 'Comprehensive cost ascertainment covering Cost Sheet, EOQ & Stock Levels, FIFO/LIFO/Weighted Average pricing, labour remuneration systems, overhead absorption, process & contract costing.', 'அடக்கவிலைப் பட்டியல், EOQ, FIFO/LIFO, கூலி முறைகள், மேற்செலவுப் பகிர்வு மற்றும் செயல்முறை அடக்கவிலையை உள்ளடக்கியது.', 'Master Prime Cost -> Works Cost -> Cost of Production formulas, EOQ formula, and Normal/Abnormal Loss valuation in Process Accounts.', 'முதன்மைச் செலவு முதல் உற்பத்திச் செலவு வரையான அடக்கவிலைப் பட்டியல் மற்றும் EOQ சூத்திரங்களைப் பயிற்சி செய்யுங்கள்.', '100 Marks (25 Internal + 75 University)', 3),
  ('management-accounting', 'Management Accounting', 'மேலாண்மை கணக்கியல்', 'Decision-oriented accounting covering Financial Statement Analysis, Ratio Analysis, Fund Flow & Cash Flow Statements (AS-3), Marginal Costing (BEP, P/V Ratio), and Flexible Budgets.', 'நிதி விகித பகுப்பாய்வு, நிதி மற்றும் ரொக்க ஓட்ட அறிக்கை (AS-3), விளிம்பு நிலை அடக்கவிலை (BEP) மற்றும் வரவு-செலவுத் திட்டமிடல்.', 'Practice AS-3 Operating/Investing/Financing classification, P/V Ratio = Contribution / Sales x 100, and BEP calculations.', 'AS-3 ரொக்க ஓட்ட வகைப்பாடு, P/V விகிதம் மற்றும் சமநிலை புள்ளி (BEP) கணக்குகளைப் பயிற்சி செய்யுங்கள்.', '100 Marks (25 Internal + 75 University)', 4),
  ('partnership-accounting', 'Partnership Accounting', 'கூட்டாண்மை கணக்கியல்', 'Covers partnership deed rules, profit & loss appropriation, admission (new ratio, sacrificing ratio, goodwill), retirement/death, and dissolution including Garner vs Murray.', 'கூட்டாண்மை ஒப்பந்தம், இலாபப் பகிர்வு, கூட்டாளி சேர்க்கை, விலகல் மற்றும் கூட்டாண்மை கலைப்பு (Garner vs Murray உட்பட).', 'Pay special attention to Sacrificing vs Gaining Ratio, Revaluation Account, Capital Adjustments, and Realisation Account entries.', 'தியாக விகிதம், மறுமதிப்பீட்டுக் கணக்கு மற்றும் கலைப்புக் கணக்கு (Realisation Account) விதிகளை நன்கு கவனிக்கவும்.', '100 Marks (25 Internal + 75 University)', 5),
  ('advanced-accounting', 'Advanced Accounting', 'மேம்பட்ட கணக்கியல்', 'Higher-level accounting modules covering Branch Accounts (Debtors & Stock-Debtors systems), Departmental Accounts, Hire Purchase, Insolvency, Fire Insurance Claims, and Holding Companies.', 'கிளைக் கணக்குகள், துறைவாரிக் கணக்குகள், தவணைக் கொள்முதல், நொடிப்பு நிலை மற்றும் இணைப்பு நிறுவனக் கணக்குகள்.', 'Revise Stock Reserve on Inter-Departmental transfers, Hire Purchase interest apportionment, and Minority Interest / Cost of Control.', 'இடை-துறை சரக்கு இருப்பு, தவணைக் கொள்முதல் வட்டிப் பிரிப்பு மற்றும் சிறுபான்மை பங்குதாரர் பங்கு கணக்கீடுகளைப் பயிற்சி செய்யுங்கள்.', '100 Marks (25 Internal + 75 University)', 6),
  ('taxation-gst', 'GST and Taxation', 'GST மற்றும் வரிவிதிப்பு', 'Covers Income Tax Act residential status, 5 Heads of Income (Salary, House Property, PGBP, Capital Gains, Other Sources), Chapter VI-A deductions, and GST Levy, Time/Value of Supply & ITC set-off.', 'வருமான வரிச் சட்ட நிலை, 5 வருமானத் தலைப்புகள், 80C-80U விலக்குகள் மற்றும் GST விதிப்பு, வழங்கல் நேரம்/மதிப்பு மற்றும் ITC சரிகட்டுதல்.', 'Always remember IGST input tax credit order of utilization (IGST -> IGST, then CGST/SGST) and standard deductions.', 'IGST உள்ளீட்டு வரி வரவு (ITC) சரிகட்டும் வரிசை மற்றும் நிலையான வரி விலக்குகளைத் தவறாமல் நினைவில் கொள்ளுங்கள்.', '100 Marks (25 Internal + 75 University)', 7),
  ('financial-management', 'Financial Management', 'நிதி மேலாண்மை', 'Covers Time Value of Money, Cost of Capital (Kd, Kp, Ke, WACC), Capital Budgeting (Payback, ARR, NPV, IRR), Leverages, Capital Structure (EBIT-EPS), Dividend Policy, and Working Capital.', 'பணத்தின் கால மதிப்பு, மூலதனச் செலவு (WACC), மூலதன வரவு-செலவு (NPV, IRR), லீவரேஜ் மற்றும் செயல்பாட்டு மூலதன மேலாண்மை.', 'Verify PV annuity factors accurately for NPV, practice Operating/Financial/Combined Leverage formulas, and Working Capital cycle.', 'NPV கணக்கீடுகளுக்கான PV காரணிகள், லீவரேஜ் சூத்திரங்கள் மற்றும் செயல்பாட்டு மூலதன சுழற்சியைப் பயிற்சி செய்யுங்கள்.', '100 Marks (25 Internal + 75 University)', 8),
  ('auditing', 'Auditing', 'தணிக்கையியல்', 'Covers objectives & classification of audit, Audit Programme & Notebook, Internal Check vs Control, Vouching of cash/trading transactions, Verification of assets & liabilities, Company Auditor & Audit Reports.', 'தணிக்கை நோக்கங்கள், தணிக்கைத் திட்டம், அகக் கட்டுப்பாடு, சான்றாய்வு (Vouching), சொத்து சரிபார்த்தல் மற்றும் நிறுவனத் தணிக்கையாளர் அறிக்கை.', 'Distinguish clearly between Vouching vs Verification, Internal Check vs Internal Audit, and Qualified vs Adverse Audit Report.', 'சான்றாய்வு vs சரிபார்த்தல், அகக் கட்டுப்பாடு vs அகத் தணிக்கை மற்றும் தணிக்கை அறிக்கை வகைகளின் வேறுபாடுகளைப் படியுங்கள்.', '100 Marks (25 Internal + 75 University)', 9),
  ('banking-finance', 'Banking and Finance', 'வங்கியியல் மற்றும் நிதி', 'Covers Evolution of Banking, Commercial & Central Banking (RBI Monetary Policy tools), Negotiable Instruments Act (Cheque, Crossing, Endorsement), E-Banking, NPAs, and Bank Final Accounts (Schedule 1-16).', 'வணிக வங்கிகள், RBI பணவியல் கொள்கை கருவிகள், மாற்றுமுறை ஆவணங்கள் (காசோலை, குறுக்குக் கோடிடுதல்), வாராக்கடன் (NPA) மற்றும் வங்கி இறுதி கணக்குகள்.', 'Learn the 16 Schedules of Bank Balance Sheet & P&L, Rebate on Bills Discounted calculation, and NPA provisioning norms.', 'வங்கி நிதி அறிக்கையின் 16 அட்டவணைகள், Rebate on Bills Discounted மற்றும் NPA ஒதுக்கீட்டு விதிகளைப் படியுங்கள்.', '100 Marks (25 Internal + 75 University)', 10)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 12. Add-Only Curriculum, Regulations, Question Solutions & Resource Metadata
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.universities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  official_website TEXT NOT NULL DEFAULT '',
  is_verified BOOLEAN NOT NULL DEFAULT TRUE,
  verification_status TEXT NOT NULL DEFAULT 'verified_portal'
    CHECK (verification_status IN ('verified_portal', 'verified', 'pending_review', 'unverified')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id UUID NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  code TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  degree_level TEXT NOT NULL DEFAULT 'UG' CHECK (degree_level IN ('UG', 'PG', 'Diploma', 'Professional', 'Other')),
  total_semesters INT NOT NULL DEFAULT 6 CHECK (total_semesters BETWEEN 1 AND 12),
  department TEXT NOT NULL DEFAULT 'Commerce',
  source_url TEXT NOT NULL DEFAULT '',
  is_verified BOOLEAN NOT NULL DEFAULT TRUE,
  verification_status TEXT NOT NULL DEFAULT 'verified'
    CHECK (verification_status IN ('verified', 'pending_review', 'unverified')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (university_id, name)
);

CREATE TABLE IF NOT EXISTS public.academic_semesters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  semester_number INT NOT NULL CHECK (semester_number BETWEEN 1 AND 12),
  label TEXT NOT NULL,
  academic_year_label TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, semester_number)
);

CREATE TABLE IF NOT EXISTS public.academic_regulations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id UUID NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  regulation_year TEXT NOT NULL,
  title TEXT NOT NULL,
  source_url TEXT NOT NULL DEFAULT '',
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_status TEXT NOT NULL DEFAULT 'pending_review'
    CHECK (verification_status IN ('verified', 'pending_review', 'unverified')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.university_curriculum (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id UUID NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  semester_id UUID NOT NULL REFERENCES public.academic_semesters(id) ON DELETE CASCADE,
  regulation_id UUID REFERENCES public.academic_regulations(id) ON DELETE SET NULL,
  subject_id TEXT NOT NULL REFERENCES public.learning_subjects(id) ON DELETE CASCADE,
  subject_code TEXT NOT NULL DEFAULT '',
  credits INT DEFAULT 4 CHECK (credits IS NULL OR credits BETWEEN 1 AND 20),
  syllabus_summary_en TEXT NOT NULL DEFAULT '',
  syllabus_summary_ta TEXT NOT NULL DEFAULT '',
  syllabus_bucket TEXT NOT NULL DEFAULT 'study-materials',
  syllabus_storage_path TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '',
  academic_year TEXT NOT NULL DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'pending_review'
    CHECK (verification_status IN ('verified', 'pending_review', 'unverified')),
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.question_solutions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  practice_question_id UUID REFERENCES public.practice_questions(id) ON DELETE CASCADE,
  exam_question_id UUID REFERENCES public.exam_questions(id) ON DELETE CASCADE,
  solution_steps_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  final_answer TEXT NOT NULL DEFAULT '',
  formula_used TEXT NOT NULL DEFAULT '',
  explanation_en TEXT NOT NULL DEFAULT '',
  explanation_ta TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'verified'
    CHECK (verification_status IN ('verified', 'pending_review', 'ai_generated', 'unverified')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.learning_subjects ADD COLUMN IF NOT EXISTS subject_code TEXT NOT NULL DEFAULT '';
ALTER TABLE public.learning_subjects ADD COLUMN IF NOT EXISTS source_url TEXT NOT NULL DEFAULT '';
ALTER TABLE public.learning_subjects ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'verified';

ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS unit_label TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS chapter_name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS topic TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS university_id UUID REFERENCES public.universities(id) ON DELETE SET NULL;
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL;
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS semester_id UUID REFERENCES public.academic_semesters(id) ON DELETE SET NULL;
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS regulation_id UUID REFERENCES public.academic_regulations(id) ON DELETE SET NULL;
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS source_url TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'verified';

ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS question_type TEXT NOT NULL DEFAULT 'numerical';
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS unit_label TEXT NOT NULL DEFAULT '';
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS university_id UUID REFERENCES public.universities(id) ON DELETE SET NULL;
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL;
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS semester_id UUID REFERENCES public.academic_semesters(id) ON DELETE SET NULL;
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS regulation_id UUID REFERENCES public.academic_regulations(id) ON DELETE SET NULL;
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS options_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS correct_answer TEXT NOT NULL DEFAULT '';
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS source_url TEXT NOT NULL DEFAULT '';
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS academic_year TEXT NOT NULL DEFAULT '';
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'verified';
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE public.exam_papers ADD COLUMN IF NOT EXISTS paper_category TEXT NOT NULL DEFAULT 'official_pyq';
ALTER TABLE public.exam_papers ADD COLUMN IF NOT EXISTS regulation_year TEXT NOT NULL DEFAULT '';
ALTER TABLE public.exam_papers ADD COLUMN IF NOT EXISTS source_url TEXT NOT NULL DEFAULT '';
ALTER TABLE public.exam_papers ADD COLUMN IF NOT EXISTS download_permitted BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.exam_papers ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'pending_review';
ALTER TABLE public.exam_papers DROP CONSTRAINT IF EXISTS exam_papers_paper_category_check;
ALTER TABLE public.exam_papers
  ADD CONSTRAINT exam_papers_paper_category_check
  CHECK (paper_category IN ('official_pyq', 'official_model', 'ai_generated_practice'));

ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS unit_label TEXT NOT NULL DEFAULT '';
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS university_id UUID REFERENCES public.universities(id) ON DELETE SET NULL;
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL;
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS semester_id UUID REFERENCES public.academic_semesters(id) ON DELETE SET NULL;
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS regulation_id UUID REFERENCES public.academic_regulations(id) ON DELETE SET NULL;
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'verified_youtube';

ALTER TABLE public.study_materials ADD COLUMN IF NOT EXISTS academic_year TEXT NOT NULL DEFAULT '';
ALTER TABLE public.study_materials ADD COLUMN IF NOT EXISTS download_permitted BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.study_materials ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'verified_source';
ALTER TABLE public.study_materials ADD COLUMN IF NOT EXISTS university_id UUID REFERENCES public.universities(id) ON DELETE SET NULL;
ALTER TABLE public.study_materials ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL;
ALTER TABLE public.study_materials ADD COLUMN IF NOT EXISTS semester_id UUID REFERENCES public.academic_semesters(id) ON DELETE SET NULL;
ALTER TABLE public.study_materials ADD COLUMN IF NOT EXISTS regulation_id UUID REFERENCES public.academic_regulations(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_courses_university ON public.courses (university_id, name);
CREATE INDEX IF NOT EXISTS idx_academic_semesters_course ON public.academic_semesters (course_id, semester_number);
CREATE INDEX IF NOT EXISTS idx_academic_regulations_uni ON public.academic_regulations (university_id, course_id, regulation_year);
CREATE INDEX IF NOT EXISTS idx_university_curriculum_lookup ON public.university_curriculum (university_id, course_id, semester_id, regulation_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_question_solutions_links ON public.question_solutions (practice_question_id, exam_question_id);
CREATE INDEX IF NOT EXISTS idx_practice_questions_filters ON public.practice_questions (subject_id, max_marks, question_type, university_id, course_id, semester_id);
CREATE INDEX IF NOT EXISTS idx_exam_papers_category ON public.exam_papers (paper_category, subject_id, university, exam_year DESC);

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'universities', 'courses', 'academic_semesters', 'academic_regulations', 'question_solutions'
  ]
  LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon;', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', tbl);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Authenticated users read %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Authenticated users read %s" ON public.%I FOR SELECT TO authenticated USING (true);', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Admins manage %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Admins manage %s" ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());', tbl, tbl);
  END LOOP;
END $$;

REVOKE ALL ON public.university_curriculum FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.university_curriculum TO authenticated;
ALTER TABLE public.university_curriculum ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read published curriculum" ON public.university_curriculum;
CREATE POLICY "Students read published curriculum"
  ON public.university_curriculum FOR SELECT TO authenticated
  USING (is_published = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage curriculum" ON public.university_curriculum;
CREATE POLICY "Admins manage curriculum"
  ON public.university_curriculum FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

INSERT INTO public.universities (slug, name, short_name, location, official_website, is_verified, verification_status)
VALUES
  ('anna-university', 'Anna University', 'AU', 'Chennai, Tamil Nadu', 'https://www.annauniv.edu', TRUE, 'verified_portal'),
  ('periyar-university', 'Periyar University', 'PU', 'Salem, Tamil Nadu', 'https://www.periyaruniversity.ac.in', TRUE, 'verified_portal'),
  ('bharathiar-university', 'Bharathiar University', 'BU', 'Coimbatore, Tamil Nadu', 'https://b-u.ac.in', TRUE, 'verified_portal'),
  ('madras-university', 'University of Madras', 'UNOM', 'Chennai, Tamil Nadu', 'https://www.unom.ac.in', TRUE, 'verified_portal'),
  ('general-commerce', 'General / Autonomous / Other Universities', 'All Universities', 'India', '', TRUE, 'verified_portal')
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- 13. Bilingual Tamil & English Medium Columns + Math/Statistics Seed
-- ============================================================================
ALTER TABLE public.exam_questions ADD COLUMN IF NOT EXISTS options_ta JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.exam_questions ADD COLUMN IF NOT EXISTS correct_answer_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS options_ta JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS correct_answer_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS options_ta JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS answer_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS answer_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS explanation_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS explanation_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS formula_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS formula_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS variables_ta_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS steps_ta_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS worked_example_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS practice_question_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS final_answer_text_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS practice_solution_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.mock_tests ADD COLUMN IF NOT EXISTS description_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.mock_tests ADD COLUMN IF NOT EXISTS description_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.mock_test_attempts ADD COLUMN IF NOT EXISTS overall_remark_ta TEXT NOT NULL DEFAULT '';

INSERT INTO public.learning_subjects (id, name, name_ta, audience, level_label, description, description_ta, icon_name, sort_order)
VALUES
  ('business-mathematics', 'Business Mathematics', 'வணிகக் கணிதம்', 'college', '1st Year Commerce', 'Matrices, determinants, simple & compound interest, annuities, calculus applications in cost and revenue.', 'அணிகள், அணிக்கோவைகள், தனி மற்றும் கூட்டு வட்டி, ஆண்டுத் தொகை மற்றும் அடக்கவிலை-வருவாய் நுண்கணிதம்.', 'calculator', 15),
  ('business-statistics', 'Business Statistics', 'வணிகப் புள்ளியியல்', 'college', '1st / 2nd Year Commerce', 'Measures of central tendency, dispersion, correlation, regression, index numbers, and time series analysis.', 'மையப் போக்கு அளவைகள், சிதறல் அளவைகள், ஒட்டுறவு, தொடர்புப் போக்கு, குறியீட்டெண்கள் மற்றும் காலத் தொடர் பகுப்பாய்வு.', 'bar-chart', 16)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.exam_subjects (id, title, title_ta, intro_en, intro_ta, revision_summary_en, revision_summary_ta, exam_weightage, sort_order)
VALUES
  ('business-mathematics', 'Business Mathematics', 'வணிகக் கணிதம்', 'Quantitative tools for commerce covering matrices, linear equations, simple/compound interest, present value of annuities, and marginal calculus.', 'அணிகள், நேரியல் சமன்பாடுகள், வட்டி கணக்கீடுகள், ஆண்டுத் தொகை மற்றும் நுண்கணிதம் ஆகியவற்றை உள்ளடக்கிய வணிகக் கணிதப் பாடம்.', 'Revise compound interest effective rate formula, annuity present value tables, and matrix inverse determinant checks.', 'கூட்டு வட்டி, ஆண்டுத் தொகை தற்கால மதிப்பு மற்றும் அணியின் நேர்மாறு சூத்திரங்களைப் பயிற்சி செய்யுங்கள்.', '100 Marks (25 Internal + 75 University)', 11),
  ('business-statistics', 'Business Statistics', 'வணிகப் புள்ளியியல்', 'Statistical methods for accounting & finance including Mean/Median/Mode, Standard Deviation, Karl Pearson Correlation, Regression, and Index Numbers.', 'சராசரி, இடைநிலை, முகடு, திட்ட விலக்கம், ஒட்டுறவு, தொடர்புப் போக்கு மற்றும் குறியீட்டெண்களை உள்ளடக்கிய வணிகப் புள்ளியியல் பாடம்.', 'Memorize Fisher Ideal Index = sqrt(Laspeyres x Paasche) and regression slope formulas cleanly.', 'ஃபிஷரின் சிறந்த குறியீட்டெண் மற்றும் தொடர்புப் போக்கு சமன்பாடுகளைத் தவறாமல் நினைவில் கொள்ளுங்கள்.', '100 Marks (25 Internal + 75 University)', 12)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- How to Promote an Existing Registered User to Admin Role:
-- (Create user safely via Supabase Auth Dashboard or Sign Up first)
-- UPDATE public.profiles
-- SET role = 'admin', account_status = 'active'
-- WHERE id = (SELECT id FROM auth.users WHERE lower(email) = '<ADMIN_EMAIL>');
-- ============================================================================
