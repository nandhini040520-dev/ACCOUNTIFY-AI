-- ============================================================================
-- Accountify AI — Add-Only Accounting Educational Content Expansion Migration
-- Preserves all existing Phase 1-6 tables and student data.
-- ONLY adds missing curriculum selection, question solutions, and metadata columns.
-- ============================================================================

-- 1. University + Course + Semester + Regulation Tables (Add-Only)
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

-- 2. Dedicated Question Solutions Table (Linked to existing practice_questions / exam_questions)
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

-- 3. Add-Only Missing Columns on Existing Reused Tables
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

-- 4. Indexes for Cascading Curriculum & Question Bank Queries
CREATE INDEX IF NOT EXISTS idx_courses_university ON public.courses (university_id, name);
CREATE INDEX IF NOT EXISTS idx_academic_semesters_course ON public.academic_semesters (course_id, semester_number);
CREATE INDEX IF NOT EXISTS idx_academic_regulations_uni ON public.academic_regulations (university_id, course_id, regulation_year);
CREATE INDEX IF NOT EXISTS idx_university_curriculum_lookup ON public.university_curriculum (university_id, course_id, semester_id, regulation_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_question_solutions_links ON public.question_solutions (practice_question_id, exam_question_id);
CREATE INDEX IF NOT EXISTS idx_practice_questions_filters ON public.practice_questions (subject_id, max_marks, question_type, university_id, course_id, semester_id);
CREATE INDEX IF NOT EXISTS idx_exam_papers_category ON public.exam_papers (paper_category, subject_id, university, exam_year DESC);

-- 5. Row Level Security (RLS) on New Catalog & Solution Tables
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

-- 6. Safe Realtime Registration for New Catalog Tables
DO $$
DECLARE
  tbl TEXT;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH tbl IN ARRAY ARRAY[
      'universities', 'courses', 'academic_semesters', 'academic_regulations', 'university_curriculum', 'question_solutions'
    ]
    LOOP
      IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = tbl
      ) THEN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', tbl);
      END IF;
    END LOOP;
  END IF;
END $$;

-- 7. Seed Verified University Portal References Only (Zero Fabricated Codes)
INSERT INTO public.universities (slug, name, short_name, location, official_website, is_verified, verification_status)
VALUES
  ('anna-university', 'Anna University', 'AU', 'Chennai, Tamil Nadu', 'https://www.annauniv.edu', TRUE, 'verified_portal'),
  ('periyar-university', 'Periyar University', 'PU', 'Salem, Tamil Nadu', 'https://www.periyaruniversity.ac.in', TRUE, 'verified_portal'),
  ('bharathiar-university', 'Bharathiar University', 'BU', 'Coimbatore, Tamil Nadu', 'https://b-u.ac.in', TRUE, 'verified_portal'),
  ('madras-university', 'University of Madras', 'UNOM', 'Chennai, Tamil Nadu', 'https://www.unom.ac.in', TRUE, 'verified_portal'),
  ('general-commerce', 'General / Autonomous / Other Universities', 'All Universities', 'India', '', TRUE, 'verified_portal')
ON CONFLICT (slug) DO NOTHING;
