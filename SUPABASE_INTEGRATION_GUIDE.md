# Accountify AI — Existing Supabase Project Connection & Setup Guide

Follow these steps to connect Accountify AI to your **existing Supabase project** safely without creating a new project or overwriting existing production data.

---

## Step 1: Enter Your Existing Supabase URL and Publishable Key

Open [`js/supabase-config.js`](js/supabase-config.js) lines 12–13 and replace the two placeholders with your existing Supabase project credentials (from **Supabase Dashboard → Project Settings → API**):

```javascript
export const SUPABASE_URL = 'https://your-existing-project-ref.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'your-existing-publishable-or-anon-key';
```

> **Security Note:** Never paste your Supabase `service_role` key, `sb_secret_...` key, or database password into `js/supabase-config.js` or any frontend file.

Alternatively, for quick testing without editing files yet, you can enter the Project URL and Publishable Key inside the **"Connect Supabase"** setup box on `login.html`, `register.html`, or `admin-login.html` and click **Save & Connect Supabase** (which verifies both Auth and database connectivity).

---

## Step 2: Run the Idempotent Database Schema (`supabase/schema.sql`)

Open **Supabase Dashboard → SQL Editor**, paste the entire contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**.

The script is 100% safe for existing Supabase projects:
- Uses `CREATE TABLE IF NOT EXISTS` and `ADD COLUMN IF NOT EXISTS` (never drops existing production tables or rows).
- Provisions all core and extended tables:
  - `profiles`, `learning_subjects` (+ `subjects` view), `chapters`, `lessons`, `formulas`, `solved_examples`, `notes`, `videos` (+ `youtube_videos` view), `study_materials`, `uploaded_files`, `mock_tests`, `questions`, `test_attempts` (+ `test_results` view), `practice_questions`, `practice_attempts`, `accounting_lab_runs`, `student_progress`, `user_bookmarks`, `video_progress`, `student_exam_reminders`, `ai_conversations`, `ai_messages`, `ai_usage`, `login_history`, `admin_activity`, and `subscriptions`.
- Enables strict **Row Level Security (RLS)** on every table and column protection triggers on `profiles` so students cannot escalate their own `role`, `subscription_tier`, or `account_status`.
- Creates private Storage buckets (`study-materials`, `books`, `notes`, `images`, `documents`) with size limits and Storage RLS policies.
- Registers core content & progress tables on `supabase_realtime`.

---

## Step 3: Configure Auth Redirect URLs & Role-Based Admin Access

1. In **Supabase Dashboard → Authentication → URL Configuration**, set your Site URL (e.g. `http://localhost:8080`) and add allowed redirect URLs:
   - `http://localhost:8080/login.html`
   - `http://localhost:8080/reset-password.html`
   - `http://localhost:8080/dashboard.html`
2. To grant administrator access to an account created in Supabase Auth (**Authentication → Users**), run in **SQL Editor**:
   ```sql
   UPDATE public.profiles
   SET role = 'admin', account_status = 'active'
   WHERE id = (
     SELECT id FROM auth.users WHERE lower(email) = lower('<YOUR_ADMIN_EMAIL>')
   );
   ```
   Admin privileges are verified strictly by PostgreSQL (`profiles.role = 'admin'` and `public.is_admin()`)—never by a hardcoded email check in frontend JavaScript.

---

## Step 4: Sync Curriculum Catalog & Deploy AI Edge Functions

1. Sign in via `admin-login.html` → open **Admin Dashboard & CMS (`admin.html`)**.
2. Click **"Sync Catalog to Supabase"** in the Overview tab to populate all 13 subjects, chapters, 19 accounting methods, verified Tamil/English YouTube videos, open-access textbooks, notes, and mock tests into PostgreSQL.
3. Deploy the 5 Supabase Edge Functions (`ai-tutor`, `ai-accounting-solver`, `ai-question-scanner`, `ai-error-detective`, `ai-practice-evaluator`) and configure `GEMINI_API_KEY` via `supabase secrets set`.
