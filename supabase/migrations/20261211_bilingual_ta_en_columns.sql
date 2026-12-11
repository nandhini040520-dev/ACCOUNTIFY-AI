-- ============================================================================
-- Accountify AI — Complete Tamil & English Medium Bilingual Schema Support
-- Add-only migration: preserves all existing rows, English source columns, and RLS.
-- Adds missing _ta/_en options, answers, formulas, remarks & subjects cleanly.
-- ============================================================================

-- 1. Bilingual Question Options & Keys on Existing Question Tables
ALTER TABLE public.exam_questions ADD COLUMN IF NOT EXISTS options_ta JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.exam_questions ADD COLUMN IF NOT EXISTS correct_answer_ta TEXT NOT NULL DEFAULT '';

ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS options_ta JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS correct_answer_ta TEXT NOT NULL DEFAULT '';

ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS options_ta JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS answer_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS answer_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS explanation_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.practice_questions ADD COLUMN IF NOT EXISTS explanation_ta TEXT NOT NULL DEFAULT '';

-- 2. Complete Tamil Fields on Existing Formulas Table
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS formula_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS formula_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS variables_ta_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS steps_ta_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS worked_example_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS practice_question_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS final_answer_text_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.formulas ADD COLUMN IF NOT EXISTS practice_solution_ta TEXT NOT NULL DEFAULT '';

-- 3. Bilingual Mock Test Metadata & Attempt Remarks
ALTER TABLE public.mock_tests ADD COLUMN IF NOT EXISTS description_en TEXT NOT NULL DEFAULT '';
ALTER TABLE public.mock_tests ADD COLUMN IF NOT EXISTS description_ta TEXT NOT NULL DEFAULT '';
ALTER TABLE public.mock_test_attempts ADD COLUMN IF NOT EXISTS overall_remark_ta TEXT NOT NULL DEFAULT '';

-- 4. Seed Business Mathematics & Business Statistics Subjects (Add-Only)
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
