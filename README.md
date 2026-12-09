# Accountify AI

**"Learn Accounting. Practice Accounting. Master Finance."**

Accountify AI is a bilingual (**English & தமிழ்**) AI-powered Accountancy Education, Practice, and Evaluation Platform designed for **School Students (11th & 12th)**, **College Commerce Students (B.Com, BBA, B.Com CA, M.Com)**, and **Accounting Practitioners**.

---

## Key Features

- **Student Authentication & Profile Management ([login.html](login.html), [register.html](register.html), [forgot-password.html](forgot-password.html), [reset-password.html](reset-password.html), [profile.html](profile.html)):** Supabase Auth signup with email verification, password strength meter, college/degree/department/semester profile sync (`public.profiles`), password reset recovery, suspension enforcement, and login audit trail (`login_history`).
- **Role-Protected Admin Dashboard & Analytics ([admin-login.html](admin-login.html), [admin.html](admin.html), [js/admin.js](js/admin.js)):** Server-verified role authorization (`profiles.role = 'admin'` & `public.is_admin()`). Manages registered students, account status, login history, practice & test results, uploaded files across Storage buckets, curriculum seeding (`Sync Catalog to Supabase`), subjects/chapters/lessons, books/PDFs, YouTube links, notes, formulas, mock tests, and AI usage statistics.
- **13-Subject Bilingual Learning Library ([subjects.html](subjects.html), [js/subjects.js](js/subjects.js), [js/library-data.js](js/library-data.js)):** Covers Financial, Corporate, Cost, Management, Partnership, Advanced Accounting, Taxation, GST, Auditing, Financial Management, Banking & Finance, Accounting Standards, and Computerized Accounting with unit-wise lessons, bilingual definitions, solved tables, exam/practice questions, and `student_progress` tracking.
- **Tamil & English Support ([js/i18n.js](js/i18n.js)):** Instant UI and educational content toggle between English and தமிழ் synced with `public.profiles.preferred_language`.
- **Verified YouTube Video Learning Centre ([videos.html](videos.html), [js/videos.js](js/videos.js)):** Tamil and English educational videos & playlists with privacy-enhanced embeds (`youtube-nocookie.com`), channel attribution, level/category/subject filters, watch tracking (`video_progress`), and bookmarks.
- **Open-Source Books & Legal PDF Library ([books.html](books.html), [js/books.js](js/books.js)):** Open-access resources (`OpenStax`, `Open Textbook Library / Lyryx`, `ICAI BoS`, `IFRS Foundation`, `AccountingCoach`) and Administrator-uploaded Storage PDFs with signed download URLs (`getSignedStorageUrl`) and `uploaded_files` metadata.
- **19-Method Formula & Problem-Solving Database ([formulas.html](formulas.html), [js/formulas.js](js/formulas.js), [js/formulas-data.js](js/formulas-data.js)):** Journal, Ledger, Trial Balance, Trading, P&L, Balance Sheet, BRS, Depreciation, Rectification of Errors, Bills of Exchange, Partnership, Company Accounts, Cost Sheet, Marginal Costing, BEP, Ratio Analysis, Cash Flow, GST, and Financial Statement Analysis—with variables, when-to-use guides, worked & practical examples, common mistakes, and interactive answer verification.
- **AI Accounting Practice & Step-Marking Panel ([practice-panel.html](practice-panel.html), [js/practice-panel.js](js/practice-panel.js)):** Evaluates complete student working steps against configurable maximum marks via Edge Function `ai-practice-evaluator` (step-by-step rubric grading, Dr/Cr & arithmetic verification, missing-step penalty, alternative valid methods, full solution tables, and saved `practice_attempts`).
- **Gemini AI Modules ([tutor.html](tutor.html), [solver.html](solver.html), [question-scanner.html](question-scanner.html), [error-detective.html](error-detective.html)):**
  - `ai-tutor`: Bilingual College Accountancy Professor with multi-turn follow-up memory (`ai_conversations` / `ai_messages`).
  - `ai-accounting-solver`: 8-section structured solutions with programmatic accounting table validation.
  - `ai-question-scanner`: JPG/PNG upload & camera OCR with mandatory human confirmation before solving.
  - `ai-error-detective`: Audits student calculations and Dr/Cr entries while recognizing valid alternative accounting treatments.
- **Student Dashboard, Accounting Lab & Mock Tests ([dashboard.html](dashboard.html), [accounting-lab.html](accounting-lab.html), [mock-tests.html](mock-tests.html), [exam-preparation.html](exam-preparation.html)):** Real-time Supabase telemetry, weak-topic analytics, interactive 10-tool Accounting Lab persisted to `accounting_lab_runs`, timed MCQ/True-False/Fill-Blank tests (`test_attempts`), and live exam revision tracking.
- **Smart Exam Preparation & Assessment System ([exam-preparation.html](exam-preparation.html), [mock-tests.html](mock-tests.html), [exam-analytics.html](exam-analytics.html), [revision-planner.html](revision-planner.html), [js/exam-data.js](js/exam-data.js)):** Complete Phase 5 bilingual (**English & தமிழ்**) university exam platform across 10 core Accountancy subjects (Units 1–5), 2/5/10/13/16-mark important questions, Previous Year Question Bank (`exam_papers`) with private `exam-papers` storage bucket & AI extraction (`ai-paper-extractor`) requiring admin review, syllabus-aware AI Study Assistant, Custom Mock Test Builder & Section A/B/C university patterns across all 9 formats (`mcq`, `true_false`, `fill_blank`, `short_answer`, `long_answer`, `numerical`, `journal_entry`, `ledger`, `financial_statement`), refresh-safe countdown exam runner, automatic programmatic + AI step-marking evaluation (`ai-exam-evaluator`), configurable `reveal_answers_at` answer-key lock, performance analytics, and revision scheduling.
- **Full Supabase Integration & Realtime Sync:** Idempotent schema, strict Row Level Security (RLS), private Storage buckets (`books`, `notes`, `documents`, `images`, `study-materials`, `exam-papers`), and `supabase_realtime` change subscriptions.

---

## Technology Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES Modules)
- **Backend & Database:** Supabase Authentication, Supabase PostgreSQL, Row Level Security (RLS), Supabase Storage, Supabase Realtime, Supabase Edge Functions (Deno / TypeScript)
- **AI Integration:** Server-side multi-provider router supporting Google Gemini API (`gemini` default), Ollama (`ollama`), and OpenAI-compatible endpoints (`openai_compatible`)

---

## Project Folder Structure

```text
accountancy ai/
  index.html
  login.html
  register.html
  admin-login.html
  forgot-password.html
  reset-password.html
  dashboard.html
  subjects.html
  books.html
  notes.html
  formulas.html
  videos.html
  practice-panel.html
  mock-tests.html
  accounting-lab.html
  exam-preparation.html
  exam-analytics.html
  revision-planner.html
  tutor.html
  solver.html
  question-scanner.html
  error-detective.html
  pricing.html
  profile.html
  admin.html
  coming-soon.html
  .gitignore
  .env.example
  assets/
    icons/
    images/
  css/
    style.css
    responsive.css
  js/
    supabase-config.js
    auth.js
    auth-guard.js
    profile.js
    i18n.js
    main.js
    data.js
    library-data.js
    formulas-data.js
    curriculum-data.js
    exam-data.js
    accounting-engine.js
    accounting-lab.js
    content-service.js
    subscription.js
    ai-service.js
    ai-renderer.js
    dashboard.js
    subjects.js
    books.js
    notes.js
    formulas.js
    videos.js
    practice-panel.js
    mock-tests.js
    exam-preparation.js
    exam-analytics.js
    revision-planner.js
    tutor.js
    solver.js
    question-scanner.js
    error-detective.js
    admin.js
  supabase/
    schema.sql
    migrations/
      20261205_phase3_ai_tables.sql
      20261206_phase4_complete_platform.sql
      20261207_phase5_exam_platform.sql
      20261208_phase6_master_backend.sql
      20261209_phase7_views_security_invoker.sql
    functions/
      _shared/
        accounting-validator.ts
        ai-provider.ts
        auth.ts
        cors.ts
        gemini.ts
        prompts.ts
        rate-limit.ts
      ai-tutor/
      ai-accounting-solver/
      ai-question-scanner/
      ai-error-detective/
      ai-practice-evaluator/
      ai-exam-evaluator/
      ai-paper-extractor/
  api/
    index.mjs
  server/
    app.js
    index.js
    config/
      env.js
    lib/
      supabase.js
      ai-bridge.js
    middleware/
      auth.js
    routes/
      health.js
      auth.js
      student.js
      ai.js
      exams.js
      admin.js
    scripts/
      setup-admin.js
  tests/
    phase3.test.mjs
    phase4.test.mjs
    phase5.test.mjs
    phase6-backend.test.mjs
  package.json
  Procfile
  railway.json
  render.yaml
  vercel.json
  README.md
  BACKEND_AND_DEPLOYMENT_GUIDE.md
  GEMINI_SETUP_README.md
  PHASE4_SETUP_GUIDE.md
  PHASE5_EXAM_GUIDE.md
  SUPABASE_INTEGRATION_GUIDE.md
```

---

## Installation & Setup

> **Note:** GitHub stores source code, Edge Functions, and database schema/migration scripts only. Live student accounts, marks, progress, and files live inside your Supabase project.

### 1. Clone the Repository
```bash
git clone https://github.com/nandhini040520-dev/ACCOUNTIFY-AI.git
cd ACCOUNTIFY-AI
```

### 2. Supabase Database & Storage Configuration
1. Copy `.env.example` to `.env` in the repository root (`D:\accountancy ai\.env`, excluded from Git) and set your centralized `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (served automatically to the browser via `/api/config/public` — students never enter Supabase keys on `login.html`, and never expose `service_role` keys in frontend code).
2. Open **Supabase Dashboard → SQL Editor**, paste [`supabase/schema.sql`](supabase/schema.sql), and run it safely (idempotent setup creating tables, FKs, indexes, RLS policies, `security_invoker = true` views, private Storage buckets, and Realtime publication).
3. Promote an administrator account created in Supabase Auth:
   ```sql
   UPDATE public.profiles
   SET role = 'admin', account_status = 'active'
   WHERE id = (SELECT id FROM auth.users WHERE lower(email) = lower('<YOUR_ADMIN_EMAIL>'));
   ```
4. Sign in at `admin-login.html` → open `admin.html` → click **"Sync Catalog to Supabase"** to populate curriculum data into PostgreSQL.
5. Configure Auth Redirect URLs in **Supabase → Authentication → URL Configuration** (`login.html`, `reset-password.html`, `dashboard.html`).

See [`SUPABASE_INTEGRATION_GUIDE.md`](SUPABASE_INTEGRATION_GUIDE.md) and [`PHASE4_SETUP_GUIDE.md`](PHASE4_SETUP_GUIDE.md) for complete setup details.

### 3. AI API Configuration & Edge Function Deployment
Configure AI secrets strictly server-side using Supabase CLI (reference [`GEMINI_SETUP_README.md`](GEMINI_SETUP_README.md) and [`.env.example`](.env.example)):

```bash
supabase secrets set GEMINI_API_KEY="your-gemini-api-key"
supabase secrets set GEMINI_MODEL="gemini-3.8-flash"

supabase functions deploy ai-tutor
supabase functions deploy ai-accounting-solver
supabase functions deploy ai-question-scanner
supabase functions deploy ai-error-detective
supabase functions deploy ai-practice-evaluator
supabase functions deploy ai-exam-evaluator
supabase functions deploy ai-paper-extractor
```

### 4. Local Development (Node.js + Express Backend + Frontend)
Copy `.env.example` to `.env` with your existing Supabase URL, Publishable Key, Service Role Key, and Gemini API Key, then run:

```bash
npm install
npm start
```
Then open `http://localhost:8080/index.html`. See [`BACKEND_AND_DEPLOYMENT_GUIDE.md`](BACKEND_AND_DEPLOYMENT_GUIDE.md) for all API endpoints and admin setup.

### 5. Automated Offline Tests
Requires Node.js v22+ (verified on Node v26.14.0):
```bash
node --test tests/phase3.test.mjs tests/phase4.test.mjs tests/phase5.test.mjs tests/phase6-backend.test.mjs
```

### 6. Static Frontend Deployment
The frontend is 100% static HTML/CSS/Vanilla JS and can be deployed directly to **GitHub Pages**, **Vercel**, **Netlify**, or **Cloudflare Pages** once your public `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are configured in `js/supabase-config.js` and your production domain is added to Supabase Auth Redirect URLs.
