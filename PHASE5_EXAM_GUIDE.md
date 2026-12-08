# Accountify AI — Phase 5 Setup & Examination System Guide

**Phase 5: Smart Exam Preparation & AI-Powered Assessment System** upgrades Accountify AI into a complete bilingual (**English & தமிழ்**) university Accountancy examination preparation and assessment suite integrated with your existing Supabase project.

---

## 1. Database Migration (Supabase PostgreSQL + Storage + RLS)

Run either:
- [`supabase/migrations/20261207_phase5_exam_platform.sql`](supabase/migrations/20261207_phase5_exam_platform.sql) on your existing Phase 1–4 database, **or**
- [`supabase/schema.sql`](supabase/schema.sql) (idempotent full schema).

### Tables Added & Extended
- **`public.exam_subjects`** — 10 core university exam subjects with bilingual intros, revision summaries & weightage.
- **`public.exam_syllabus`** — University / College / Degree / Semester syllabus templates & Section A/B/C pattern configs.
- **`public.exam_units`** — Units 1–5+ per subject with bilingual topics, definitions, and revision notes.
- **`public.exam_questions`** — Bilingual question bank supporting 2/5/10/13/16-mark patterns and all 9 question formats (`mcq`, `true_false`, `fill_blank`, `short_answer`, `long_answer`, `numerical`, `journal_entry`, `ledger`, `financial_statement`).
- **`public.exam_papers`** — Uploaded Previous Year Question Paper metadata & admin extraction review state (`pending_review` -> `approved`).
- **`public.mock_tests`** (extended cleanly with `maximum_marks`, `test_configuration`, `difficulty`, `unit_id`, `scheduled_date`, `reveal_answers_at`, `is_official_pattern`, `university_name`).
- **`public.mock_test_attempts`** & **`public.mock_test_answers`** — Refresh-safe timed exam tracking (`expires_at`, `status`, question snapshots, per-question auto-save & evaluation feedback).
- **`public.revision_plans`** & **`public.revision_progress`** — Student target exam dates, daily goals, and pending/completed unit tracking.
- Private Storage bucket **`exam-papers`** (`public = FALSE`, 15 MB PDF/Image limit, strict `public.is_admin()` upload/delete policies).

---

## 2. Deploy Phase 5 Edge Functions

Ensure `GEMINI_API_KEY` (and optional `GEMINI_MODEL`) are configured in **Supabase Edge Function Secrets**, then deploy:

```bash
supabase functions deploy ai-exam-evaluator
supabase functions deploy ai-paper-extractor
```

---

## 3. Initial Data Sync in Admin CMS

1. Sign in at `admin-login.html` with a verified `profiles.role = 'admin'` account.
2. Open **Admin CMS (`admin.html`) → Exam Management**.
3. Click **"Sync 10-Subject Exam Bank to Supabase"** to populate `exam_subjects`, 50 `exam_units`, reference syllabi, and bilingual practice questions cleanly.

---

## 4. Academic Integrity & Exam Behavior Notes

- **Verified vs Practice Bank Attribution:** Pre-seeded practice questions are labeled **`Practice Bank`** (`is_verified: false`). Only admin-curated/approved university papers & syllabus entries display **`Verified Source`**. AI-generated questions from the Study Assistant are labeled as practice aids, never as official university PYQs.
- **AI Marking Transparency:** Objective items (`mcq`, `true_false`, `fill_blank`) are evaluated deterministically. Non-objective accounting answers evaluated without an official university marking scheme display **`AI-Estimated Step Mark`** badges.
- **Browser-Based Timed Exam Scope:** Countdown timers use server-recorded `expires_at` timestamps with auto-save (`mock_test_answers`) and duplicate submission protection, eliminating refresh timer resets. Standard browser apps cannot lock external operating-system windows without specialized proctoring software.
