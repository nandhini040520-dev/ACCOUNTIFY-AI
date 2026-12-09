-- ============================================================================
-- Accountify AI — View Security Invoker & Protected Access Hardening Migration
-- Safe & Idempotent: Ensures all compatibility views enforce caller RLS
-- (`WITH (security_invoker = true)`) and restricts access to `authenticated`.
-- ============================================================================

CREATE OR REPLACE VIEW public.subjects WITH (security_invoker = true) AS
  SELECT * FROM public.learning_subjects;

CREATE OR REPLACE VIEW public.youtube_videos WITH (security_invoker = true) AS
  SELECT * FROM public.videos;

CREATE OR REPLACE VIEW public.test_results WITH (security_invoker = true) AS
  SELECT * FROM public.test_attempts;

CREATE OR REPLACE VIEW public.books WITH (security_invoker = true) AS
  SELECT * FROM public.study_materials WHERE material_kind IN ('book', 'pdf');

CREATE OR REPLACE VIEW public.question_bank WITH (security_invoker = true) AS
  SELECT * FROM public.exam_questions;

CREATE OR REPLACE VIEW public.bookmarks WITH (security_invoker = true) AS
  SELECT * FROM public.user_bookmarks;

REVOKE ALL ON public.subjects, public.youtube_videos, public.test_results, public.books, public.question_bank, public.bookmarks FROM PUBLIC, anon;
GRANT SELECT ON public.subjects, public.youtube_videos, public.test_results, public.books, public.question_bank, public.bookmarks TO authenticated;
