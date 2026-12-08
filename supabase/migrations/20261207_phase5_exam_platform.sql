-- ============================================================================
-- Accountify AI — Phase 5 Migration: Smart Exam Preparation & Assessment System
-- Safe & Idempotent: Run on existing Phase 1-4 Supabase PostgreSQL project.
-- Preserves all existing tables, rows, users, and storage assets.
-- ============================================================================

-- 1. Normalized Exam Subjects (10 Core University Subjects, bilingual EN / தமிழ்)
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

-- 2. University / College / Degree / Semester Syllabus Templates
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

-- 3. Unit-Wise Exam Curriculum (Units 1 to 5+ per subject)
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

-- 4. Safely Extend Existing `public.mock_tests` Table (No Duplicate Table!)
ALTER TABLE public.mock_tests DROP CONSTRAINT IF EXISTS mock_tests_test_type_check;
ALTER TABLE public.mock_tests
  ADD CONSTRAINT mock_tests_test_type_check
  CHECK (test_type IN ('topic', 'unit', 'full_syllabus', 'semester', 'custom', 'pattern'));

ALTER TABLE public.mock_tests
  ADD COLUMN IF NOT EXISTS maximum_marks NUMERIC NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS test_configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS difficulty TEXT NOT NULL DEFAULT 'intermediate',
  ADD COLUMN IF NOT EXISTS unit_id UUID REFERENCES public.exam_units(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reveal_answers_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS scheduled_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS is_official_pattern BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS university_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.mock_tests DROP CONSTRAINT IF EXISTS mock_tests_difficulty_check;
ALTER TABLE public.mock_tests
  ADD CONSTRAINT mock_tests_difficulty_check
  CHECK (difficulty IN ('beginner', 'intermediate', 'advanced', 'university'));

-- 5. Previous Year Question Bank (PDFs uploaded & curated by Admins)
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

-- 6. Unit-Wise Exam & Mock Question Bank (Supports all 9 accounting question types)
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

-- 7. Timed Mock Test Attempts (Refresh-safe session state + auto-submit tracking)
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

-- 8. Individual Exam Answers & Step-Marking Evaluation Breakdown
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

-- 9. Student Revision Plans & Unit Tracking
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

-- 10. Expand ai_usage.request_type constraint for Phase 5 Edge Functions
ALTER TABLE public.ai_usage DROP CONSTRAINT IF EXISTS ai_usage_request_type_check;
ALTER TABLE public.ai_usage
  ADD CONSTRAINT ai_usage_request_type_check
  CHECK (request_type IN (
    'ai-tutor', 'ai-accounting-solver', 'ai-question-scanner',
    'ai-error-detective', 'ai-practice-evaluator',
    'ai-exam-evaluator', 'ai-paper-extractor'
  ));

-- 11. Updated_at triggers for Phase 5 mutable tables
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'exam_subjects', 'exam_syllabus', 'exam_units', 'exam_papers',
    'exam_questions', 'mock_test_attempts', 'mock_test_answers',
    'revision_plans', 'revision_progress'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();', tbl, tbl);
  END LOOP;
END $$;

-- 12. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_exam_syllabus_subject ON public.exam_syllabus (subject_id, university, semester);
CREATE INDEX IF NOT EXISTS idx_exam_units_subject_num ON public.exam_units (subject_id, unit_number);
CREATE INDEX IF NOT EXISTS idx_exam_questions_subject_unit ON public.exam_questions (subject_id, unit_number, marks, question_type);
CREATE INDEX IF NOT EXISTS idx_exam_papers_subject_year ON public.exam_papers (subject_id, exam_year DESC, university);
CREATE INDEX IF NOT EXISTS idx_mock_test_attempts_user_status ON public.mock_test_attempts (user_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mock_test_attempts_subject ON public.mock_test_attempts (user_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_mock_test_answers_attempt ON public.mock_test_answers (attempt_id, unit_number);
CREATE INDEX IF NOT EXISTS idx_revision_plans_user ON public.revision_plans (user_id, exam_date);
CREATE INDEX IF NOT EXISTS idx_revision_progress_plan ON public.revision_progress (plan_id, unit_number);

-- 13. Strict Row Level Security (RLS) Policies & Grants

-- Curated Exam Catalog Tables: authenticated read, strictly public.is_admin() write
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['exam_subjects', 'exam_syllabus', 'exam_units', 'exam_papers']
  LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon;', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', tbl);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Authenticated read %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Authenticated read %s" ON public.%I FOR SELECT TO authenticated USING (true);', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Admins manage %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Admins manage %s" ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());', tbl, tbl);
  END LOOP;
END $$;

-- Exam Questions: students read published questions only; admins read & manage all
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

-- Mock Test Attempts & Answers: students manage strictly own rows, admins view/evaluate all
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['mock_test_attempts', 'mock_test_answers']
  LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon;', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', tbl);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Students or admins read %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Students or admins read %s" ON public.%I FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_admin());', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Students write own %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Students write own %s" ON public.%I FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id OR public.is_admin());', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Students update own %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Students update own %s" ON public.%I FOR UPDATE TO authenticated USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id OR public.is_admin());', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Students or admins delete %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Students or admins delete %s" ON public.%I FOR DELETE TO authenticated USING (auth.uid() = user_id OR public.is_admin());', tbl, tbl);
  END LOOP;
END $$;

-- Revision Plans & Progress: strictly owning student only
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['revision_plans', 'revision_progress']
  LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon;', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', tbl);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Students manage own %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Students manage own %s" ON public.%I FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);', tbl, tbl);
  END LOOP;
END $$;

-- 14. Update Admin Platform Stats RPC to Include Phase 5 Exam Metrics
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

-- 15. Private Storage Bucket `exam-papers` & Strict Admin-Upload / Authenticated-Read Policies
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('exam-papers', 'exam-papers', FALSE, 15728640, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Authenticated users read exam papers storage" ON storage.objects;
CREATE POLICY "Authenticated users read exam papers storage"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'exam-papers');

DROP POLICY IF EXISTS "Admins manage exam papers storage insert" ON storage.objects;
CREATE POLICY "Admins manage exam papers storage insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'exam-papers' AND public.is_admin());

DROP POLICY IF EXISTS "Admins manage exam papers storage update" ON storage.objects;
CREATE POLICY "Admins manage exam papers storage update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'exam-papers' AND public.is_admin())
  WITH CHECK (bucket_id = 'exam-papers' AND public.is_admin());

DROP POLICY IF EXISTS "Admins manage exam papers storage delete" ON storage.objects;
CREATE POLICY "Admins manage exam papers storage delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'exam-papers' AND public.is_admin());

-- 16. Register Phase 5 Tables into Supabase Realtime Publication
DO $$
DECLARE
  tbl TEXT;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH tbl IN ARRAY ARRAY[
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

-- 17. Seed Initial 10 Core Exam Subjects (Ensuring parent learning_subjects exist)
INSERT INTO public.learning_subjects (id, name, name_ta, audience, level_label, description, description_ta, icon_name, sort_order)
VALUES
  ('financial-accounting', 'Financial Accounting', 'நிதி கணக்கியல்', 'all', '11th Std / 1st Year', 'Master journal entries, ledgers, trial balance, depreciation, BRS, and final accounts.', 'குறிப்பேடு, பேரேடு, இருப்பாய்வு, தேய்மானம் மற்றும் இறுதி கணக்குகளைக் கற்றுக்கொள்ளுங்கள்.', 'book-open', 1),
  ('corporate-accounting', 'Corporate Accounting', 'நிறுவன கணக்கியல்', 'college', '2nd Year Commerce', 'Learn issue & forfeiture of shares, debentures, goodwill valuation, and Schedule III accounts.', 'பங்குகள் வெளியீடு, பறிமுதல், கடன் பத்திரங்கள் மற்றும் நிறுவன இறுதி கணக்குகள்.', 'building', 2),
  ('cost-accounting', 'Cost Accounting', 'அடக்கவிலை கணக்கியல்', 'college', '2nd Year Commerce', 'Prepare cost sheets, control material inventory (EOQ, FIFO/LIFO), and overhead allocation.', 'அடக்கவிலைப் பட்டியல், சரக்கு கட்டுப்பாடு (EOQ, FIFO/LIFO) மற்றும் மேற்செலவுப் பகிர்வு.', 'layers', 3),
  ('management-accounting', 'Management Accounting', 'மேலாண்மை கணக்கியல்', 'college', 'Final Year Commerce', 'Analyze financial ratios, cash flow statements, marginal costing, and break-even points.', 'நிதி விகிதங்கள், ரொக்க ஓட்ட அறிக்கை மற்றும் இலாப-நட்டமற்ற புள்ளி பகுப்பாய்வு.', 'bar-chart', 4),
  ('partnership-accounting', 'Partnership Accounting', 'கூட்டாண்மை கணக்கியல்', 'all', '12th Std / 1st Year', 'Solve admission, retirement, death of a partner, goodwill treatment, and firm dissolution.', 'கூட்டாளி சேர்க்கை, விலகல், நற்பெயர் மதிப்பீடு மற்றும் கூட்டாண்மை கலைப்பு.', 'users', 5),
  ('advanced-accounting', 'Advanced Accounting', 'மேம்பட்ட கணக்கியல்', 'college', '3rd Year / M.Com', 'Master branch accounts, departmental accounts, hire purchase, insolvency, and holding companies.', 'கிளைக் கணக்குகள், துறைவாரிக் கணக்குகள், தவணைக் கொள்முதல் மற்றும் இணைப்பு கணக்குகள்.', 'trending-up', 6),
  ('taxation-gst', 'GST and Taxation', 'GST மற்றும் வரிவிதிப்பு', 'professional', 'Final Year / Practitioners', 'Integrated direct tax & GST computation track covering income tax and ITC set-off rules.', 'வருமான வரி மற்றும் GST உள்ளீட்டு வரி வரவு (ITC) ஒருங்கிணைந்த பாடத்திட்டம்.', 'receipt', 7),
  ('financial-management', 'Financial Management', 'நிதி மேலாண்மை', 'professional', 'Final Year / Practitioners', 'Master time value of money, WACC, capital budgeting (NPV, IRR), and working capital.', 'பணத்தின் கால மதிப்பு, மூலதனச் செலவு, NPV/IRR மற்றும் செயல்பாட்டு மூலதன மேலாண்மை.', 'trending-up', 8),
  ('auditing', 'Auditing', 'தணிக்கையியல்', 'college', 'Final Year Commerce', 'Understand audit planning, internal control, vouching, verification, and audit reports.', 'தணிக்கைத் திட்டம், அகக் கட்டுப்பாடு, சான்றாய்வு மற்றும் சொத்து சரிபார்த்தல்.', 'shield-check', 9),
  ('banking-finance', 'Banking and Finance', 'வங்கியியல் மற்றும் நிதி', 'college', '2nd / Final Year', 'Explore commercial banking, RBI monetary tools, NPAs, bank final accounts, and negotiable instruments.', 'வணிக வங்கிகள், RBI கொள்கைகள், வாராக்கடன் (NPA), வங்கி கணக்குகள் மற்றும் மாற்றுமுறை ஆவணங்கள்.', 'building', 10)
ON CONFLICT (id) DO NOTHING;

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
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  title_ta = EXCLUDED.title_ta,
  intro_en = EXCLUDED.intro_en,
  intro_ta = EXCLUDED.intro_ta,
  revision_summary_en = EXCLUDED.revision_summary_en,
  revision_summary_ta = EXCLUDED.revision_summary_ta,
  exam_weightage = EXCLUDED.exam_weightage,
  sort_order = EXCLUDED.sort_order;
