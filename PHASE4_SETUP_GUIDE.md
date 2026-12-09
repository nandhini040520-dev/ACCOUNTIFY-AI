# Accountify AI — Complete Platform Setup, Security & Deployment Guide

> **Tagline:** *Learn Accounting. Practice Accounting. Master Finance.*

---

## 1. Database Setup & Migrations (Supabase PostgreSQL)

Run your SQL migrations in the Supabase SQL Editor (in exact chronological order):

1. `supabase/schema.sql` (Phase 2 core tables, RLS, Storage bucket `study-materials`)
2. `supabase/migrations/20261205_phase3_ai_tables.sql` (Phase 3 AI conversations, scanner extractions, rate limits)
3. `supabase/migrations/20261206_phase4_complete_platform.sql` (Phase 4 tables, views, RPCs, indexes & strict RLS):
   - Extends `public.profiles` with `department`, `current_semester`, `account_status`, `last_login_at`
   - Adds `public.solved_examples`, `public.study_materials`, `public.practice_questions`, `public.practice_attempts`, `public.student_progress`, `public.login_history`, `public.admin_activity`
   - Creates views `public.subjects`, `public.youtube_videos`, `public.test_results` for unified querying while keeping Phase 2 tables compatible
   - Creates `admin_get_platform_stats()` RPC restricted strictly to admins (`public.is_admin()`)

---

## 2. Secure Role-Based Admin Account Configuration

**SECURITY RULE:** No administrator email check, password, or `service_role` key is ever hardcoded in frontend HTML, CSS, JavaScript, or SQL migration scripts.

To configure an authorized administrator:

1. **Option A (Recommended — Supabase Dashboard Auth UI):**
   - Open your Supabase project -> **Authentication -> Users -> Add user -> Create new user**.
   - Enter your administrator email, set a strong password directly inside Supabase Auth, and tick **Auto Confirm User**.
2. **Option B (Existing Signed-Up User):**
   - Register once via `register.html` and verify email.
3. **Promote the account to `admin` in SQL Editor:**
   ```sql
   update public.profiles
   set role = 'admin', account_status = 'active'
   where id = (select id from auth.users where lower(email) = lower('<YOUR_ADMIN_EMAIL>'));
   ```
4. Sign in via **`admin-login.html`**.
   - Non-admin student accounts signing in through `admin-login.html` are immediately rejected by role + server RPC verification (`admin_get_platform_stats()`) and signed out; `admin.html` also enforces `<body data-require-admin="true">` via `js/auth-guard.js`.

---

## 3. Multi-Provider AI Evaluation & Configuration

Accountify AI integrates a **server-side multi-provider router** (`supabase/functions/_shared/ai-provider.ts`) inside Supabase Edge Functions so students and admins never touch API keys:

| Option | Provider (`AI_PROVIDER`) | Best For | Secret Variables Required |
| :--- | :--- | :--- | :--- |
| **Option A (Default)** | `gemini` | Fast, bilingual (English & தமிழ்), vision OCR (`gemini-2.5-flash` / `gemini-3.8-flash` via `GEMINI_MODEL`), structured JSON schemas | `GEMINI_API_KEY`, optional `GEMINI_MODEL` |
| **Option B (Local Self-Hosted)** | `ollama` | Zero-cost local privacy with Llama / Qwen / DeepSeek models | `AI_PROVIDER=ollama`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL` |
| **Option C (OpenAI-Compatible)** | `openai_compatible` | Groq, OpenRouter, Together, or self-hosted vLLM JSON endpoints | `AI_PROVIDER=openai_compatible`, `OPENAI_COMPAT_BASE_URL`, `OPENAI_COMPAT_API_KEY`, `OPENAI_COMPAT_MODEL` |

### Why Step-by-Step Verification + Programmatic Checks?
- Pure LLM grading can hallucinate math or grant 100% marks when a student writes only a final answer.
- `ai-practice-evaluator` uses **configurable rubrics** + `reconcilePracticeMarks()` in `supabase/functions/ai-practice-evaluator/handler.ts`:
  - Clamps scores to `[0, maxMarks]`
  - Prevents full marks if `workingStepsPresent === false` or any incorrect/missing/formula/calculation flaw exists
  - Validates structured tables via `validateAccountingTable()` (`supabase/functions/_shared/accounting-validator.ts`)
  - Flags `evaluationUncertain = true` instead of guessing when problem data is incomplete.

### Configuring Supabase Edge Function Secrets

```bash
# Default Option A: Google Gemini
supabase secrets set GEMINI_API_KEY="YOUR_SECRET_KEY"

# Optional override model
supabase secrets set GEMINI_MODEL="gemini-2.5-flash"

# Optional Option B: Ollama
supabase secrets set AI_PROVIDER="ollama" OLLAMA_BASE_URL="https://your-tunnel.example.com" OLLAMA_MODEL="qwen2.5:14b"

# Optional Option C: Groq / OpenRouter (OpenAI-compatible)
supabase secrets set AI_PROVIDER="openai_compatible" OPENAI_COMPAT_BASE_URL="https://api.groq.com/openai/v1/chat/completions" OPENAI_COMPAT_API_KEY="YOUR_KEY" OPENAI_COMPAT_MODEL="llama-3.3-70b-versatile"
```

---

## 4. Deploying All Supabase Edge Functions

```bash
supabase functions deploy ai-tutor
supabase functions deploy ai-accounting-solver
supabase functions deploy ai-question-scanner
supabase functions deploy ai-error-detective
supabase functions deploy ai-practice-evaluator
```

---

## 5. Connecting Frontend to Supabase

> **Current Centralized Architecture:** For local development and Node hosting, configure `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in root **`.env`** (see [`BACKEND_AND_DEPLOYMENT_GUIDE.md`](BACKEND_AND_DEPLOYMENT_GUIDE.md)) and run `npm start` (`node server/index.js`) so the browser loads config automatically from `GET /api/config/public` (`js/supabase-config.js` does not read legacy `window.ACCOUNTIFY_*` globals).

For pure static hosting without the Express backend only, set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` directly in [`js/supabase-config.js`](js/supabase-config.js).
