-- ============================================================================
-- Accountify AI — Phase 4 Database Migration (Complete Platform Integration)
-- Safe to run / re-run in Supabase SQL Editor after schema.sql & Phase 3 migration.
-- Preserves all Phase 1, Phase 2, and Phase 3 tables and RLS policies.
-- ============================================================================

-- 1. Extend public.profiles with Department, Current Semester, Account Status & Last Login
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS department TEXT NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS current_semester TEXT NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'active';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'profiles_account_status_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_account_status_check
      CHECK (account_status IN ('active', 'suspended'));
  END IF;
END $$;

-- Protect account_status as well as role/subscription from student self-escalation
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

-- Update handle_new_user() trigger so department & current_semester are stored at registration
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

  RETURN NEW;
END;
$$;

-- 2. Extend Phase 2 Learning Tables with Rich Educational & Media Metadata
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

ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS subject_id TEXT DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS when_to_use_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS when_to_use_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS steps_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS practical_example_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS practical_example_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS common_mistakes_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS common_mistakes_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS final_answer_text TEXT NOT NULL DEFAULT '';

ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS channel_name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS thumbnail_url TEXT NOT NULL DEFAULT '';
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS playlist_url TEXT NOT NULL DEFAULT '';
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS level TEXT NOT NULL DEFAULT 'beginner';
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS video_category TEXT NOT NULL DEFAULT 'concept';

-- 3. New Phase 4 Tables: solved_examples, study_materials, practice_questions, practice_attempts, student_progress, login_history, admin_activity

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

ALTER TABLE public.user_bookmarks DROP CONSTRAINT IF EXISTS user_bookmarks_item_type_check;
ALTER TABLE public.user_bookmarks
  ADD CONSTRAINT user_bookmarks_item_type_check
  CHECK (item_type IN ('note', 'video', 'formula', 'material', 'book', 'lesson', 'solved_example'));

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

-- Compatibility Views matching requested table aliases without duplicating Phase 2 tables
CREATE OR REPLACE VIEW public.subjects AS SELECT * FROM public.learning_subjects;
CREATE OR REPLACE VIEW public.youtube_videos AS SELECT * FROM public.videos;
CREATE OR REPLACE VIEW public.test_results AS SELECT * FROM public.test_attempts;

-- Updated_at triggers on new mutable tables
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['solved_examples', 'study_materials', 'practice_questions', 'student_progress', 'lessons', 'accounting_lab_runs']
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();', tbl, tbl);
  END LOOP;
END $$;

-- 4. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_solved_examples_subject ON public.solved_examples (subject_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_study_materials_subject_kind ON public.study_materials (subject_id, material_kind);
CREATE INDEX IF NOT EXISTS idx_practice_questions_subject ON public.practice_questions (subject_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_practice_attempts_user_created ON public.practice_attempts (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_practice_attempts_subject ON public.practice_attempts (user_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_student_progress_user_recent ON public.student_progress (user_id, last_studied_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_history_user_time ON public.login_history (user_id, logged_in_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_history_recent ON public.login_history (logged_in_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_activity_recent ON public.admin_activity (created_at DESC);

-- 5. Row Level Security (RLS) Policies & Grants

-- Catalog tables: authenticated read, admin write
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['solved_examples', 'study_materials', 'practice_questions', 'lessons']
  LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC;', tbl);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon;', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', tbl);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Authenticated users read %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Authenticated users read %s" ON public.%I FOR SELECT TO authenticated USING (true);', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Admins manage %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Admins manage %s" ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());', tbl, tbl);
  END LOOP;
END $$;

-- Student-owned tables: strictly own rows (plus admin SELECT for analytics)
REVOKE ALL ON public.practice_attempts FROM PUBLIC, anon;
GRANT SELECT, INSERT, DELETE ON public.practice_attempts TO authenticated;
ALTER TABLE public.practice_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students manage own practice attempts" ON public.practice_attempts;
CREATE POLICY "Students manage own practice attempts"
  ON public.practice_attempts FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Students insert own practice attempts" ON public.practice_attempts;
CREATE POLICY "Students insert own practice attempts"
  ON public.practice_attempts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students delete own practice attempts" ON public.practice_attempts;
CREATE POLICY "Students delete own practice attempts"
  ON public.practice_attempts FOR DELETE TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

REVOKE ALL ON public.student_progress FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_progress TO authenticated;
ALTER TABLE public.student_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students view own or admin progress" ON public.student_progress;
CREATE POLICY "Students view own or admin progress"
  ON public.student_progress FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Students insert own progress" ON public.student_progress;
CREATE POLICY "Students insert own progress"
  ON public.student_progress FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students update own progress" ON public.student_progress;
CREATE POLICY "Students update own progress"
  ON public.student_progress FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students delete own progress" ON public.student_progress;
CREATE POLICY "Students delete own progress"
  ON public.student_progress FOR DELETE TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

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

-- Allow Admin Dashboard analytics reads on Phase 2/3 activity tables (without exposing private AI chat bodies)
DROP POLICY IF EXISTS "Admins read all test attempts" ON public.test_attempts;
CREATE POLICY "Admins read all test attempts"
  ON public.test_attempts FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Admins read all video progress" ON public.video_progress;
CREATE POLICY "Admins read all video progress"
  ON public.video_progress FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Admins read ai usage stats" ON public.ai_usage;
CREATE POLICY "Admins read ai usage stats"
  ON public.ai_usage FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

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

REVOKE ALL ON public.accounting_lab_runs FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.accounting_lab_runs TO authenticated;
ALTER TABLE public.accounting_lab_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students manage own accounting lab runs" ON public.accounting_lab_runs;
CREATE POLICY "Students manage own accounting lab runs"
  ON public.accounting_lab_runs FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Admin activity log: strictly Admin-only
REVOKE ALL ON public.admin_activity FROM PUBLIC, anon;
GRANT SELECT, INSERT ON public.admin_activity TO authenticated;
ALTER TABLE public.admin_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage admin_activity" ON public.admin_activity;
CREATE POLICY "Admins manage admin_activity"
  ON public.admin_activity FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 6. Seed All 13 Core Accountancy Subjects (preserving existing 8 + adding 5 new)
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
  ('auditing', 'Auditing', 'தணிக்கையியல்', 'college', 'Final Year Commerce', 'Understand audit planning, internal control, vouching, verification, and statutory audit reports.', 'தணிக்கைத் திட்டம், அகக் கட்டுப்பாடு, சான்றாய்வு மற்றும் சொத்து சரிபார்த்தல்.', 'shield-check', 10),
  ('financial-management', 'Financial Management', 'நிதி மேலாண்மை', 'professional', 'Final Year / Practitioners', 'Master time value of money, WACC, capital budgeting (NPV, IRR), and working capital.', 'பணத்தின் கால மதிப்பு, மூலதனச் செலவு, NPV/IRR மற்றும் செயல்பாட்டு மூலதன மேலாண்மை.', 'trending-up', 11),
  ('banking-finance', 'Banking and Finance', 'வங்கியியல் மற்றும் நிதி', 'college', '2nd / Final Year', 'Explore commercial banking, RBI monetary tools, NPAs, bank final accounts, and negotiable instruments.', 'வணிக வங்கிகள், RBI கொள்கைகள், வாராக்கடன் (NPA), வங்கி கணக்குகள் மற்றும் மாற்றுமுறை ஆவணங்கள்.', 'building', 12),
  ('accounting-standards', 'Accounting Standards (AS & Ind AS)', 'கணக்கியல் தரநிலைகள்', 'professional', 'Final Year / CA / M.Com', 'Study AS-2 Inventory, AS-3 Cash Flow, AS-10 PPE, Revenue Recognition, and Ind AS convergence.', 'சரக்கு மதிப்பீடு (AS-2), ரொக்க ஓட்டம் (AS-3), நிலைச் சொத்து (AS-10) மற்றும் Ind AS தரநிலைகள்.', 'file-check', 13),
  ('computerized-accounting', 'Computerized Accounting', 'கணினிமயமாக்கப்பட்ட கணக்கியல்', 'all', '12th Std / B.Com CA', 'Learn Tally Prime vouchers, GST ledgers, spreadsheet financial modeling, and ERP audit trails.', 'டாலி பிரைம் (Tally Prime), GST லெட்ஜர்கள், எக்செல் நிதி சூத்திரங்கள் மற்றும் டிஜிட்டல் கணக்கியல்.', 'calculator', 14)
ON CONFLICT (id) DO NOTHING;

-- Allow 'ai-practice-evaluator' in public.ai_usage.request_type
ALTER TABLE public.ai_usage DROP CONSTRAINT IF EXISTS ai_usage_request_type_check;
ALTER TABLE public.ai_usage
  ADD CONSTRAINT ai_usage_request_type_check
  CHECK (request_type IN (
    'ai-tutor',
    'ai-accounting-solver',
    'ai-question-scanner',
    'ai-error-detective',
    'ai-practice-evaluator'
  ));

-- 7. Secure Server-Side Admin RPCs (verified strictly via public.is_admin())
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
    'avg_test_percentage', COALESCE((SELECT ROUND(AVG(percentage), 1) FROM public.test_attempts), 0),
    'avg_practice_percentage', COALESCE((SELECT ROUND(AVG(percentage), 1) FROM public.practice_attempts), 0),
    'total_notes', (SELECT COUNT(*) FROM public.notes),
    'total_books', (SELECT COUNT(*) FROM public.study_materials),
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

-- Admin promotion note for nandhu@45gmail.com:
-- After creating the user nandhu@45gmail.com securely in Supabase Dashboard -> Authentication -> Users,
-- run in SQL Editor (never store passwords in SQL or frontend code):
-- UPDATE public.profiles
-- SET role = 'admin'
-- WHERE id = (SELECT id FROM auth.users WHERE lower(email) = 'nandhu@45gmail.com');
