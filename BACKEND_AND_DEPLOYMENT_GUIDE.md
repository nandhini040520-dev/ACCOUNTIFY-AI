# Accountify AI — Master Backend, Supabase & Deployment Guide

## 1. Architecture Overview

```text
Frontend (HTML5 + CSS3 + Vanilla ES Modules)
   └──► Centralized Node.js / Express Backend Server (`server/`)
          ├── Auth & Role Guard Middleware (`server/middleware/auth.js`)
          ├── Supabase Auth & PostgreSQL RLS (`server/routes/auth.js`, `student.js`, `exams.js`, `admin.js`)
          ├── Supabase Storage Signed URLs & Uploads (`server/routes/student.js`, `admin.js`)
          └── Server-Side Gemini AI & Evaluators (`server/routes/ai.js` + `supabase/functions/`)
```

Static fallback mode is also preserved cleanly: if hosted purely statically (e.g., GitHub Pages) with public `SUPABASE_URL` & `SUPABASE_PUBLISHABLE_KEY` set in [`js/supabase-config.js`](js/supabase-config.js), frontend modules fall back smoothly to direct Supabase Auth, RLS, and deployed Edge Functions (`/functions/v1/*`).

---

## 2. Centralized Configuration (`.env` / `.env.local` & Hosting Environments)

1. Copy `.env.example` to `.env` (or `.env.local`) in the repository root (`D:\accountancy ai\.env`) — `.gitignore` excludes `.env`, `.env.*`, and `.vercel/` automatically:
   - `SUPABASE_URL` — existing Supabase Project URL (`https://<ref>.supabase.co`)
   - `SUPABASE_PUBLISHABLE_KEY` — public publishable/anon key (also accepts legacy `SUPABASE_ANON_KEY`; exposed cleanly to browser UI via `GET /api/config/public`)
   - `SUPABASE_SERVICE_ROLE_KEY` — **strictly server-side** (never placed in `js/`, `.html`, or `VITE_*`)
   - `GEMINI_API_KEY` & `GEMINI_MODEL` (`gemini-3.8-flash`) — **strictly server-side**
   - `ADMIN_EMAIL` (`nandhu@45gmail.com`) & `ADMIN_INITIAL_PASSWORD` (used only by local `npm run setup:admin` CLI)

### Environment Matrix by Deployment Target

- **Local Development (`node server/index.js`):** Place variables in `D:\accountancy ai\.env` or `.env.local`. Precedence: OS `process.env` > `.env.<NODE_ENV>.local` > `.env.local` > `.env.<NODE_ENV>` > `.env`. Check `GET /api/health` → `configCheck` to verify variable availability (boolean statuses only, zero secrets logged).
- **Framework Note:** Frontend is vanilla HTML + ES Modules served behind Express `/api/config/public` (no Vite build step, so `VITE_*` variables are unnecessary unless migrating to Vite — in which case only browser-safe `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` may use `VITE_`, never `SERVICE_ROLE_KEY` or `GEMINI_API_KEY`).
- **Vercel / Node Hosting (Development, Preview, Production):** Configure `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `AI_PROVIDER`, `GEMINI_MODEL`, and `CORS_ORIGIN` separately for **Development**, **Preview**, and **Production** scopes in your host Dashboard (never commit `.env` to Git).
- **Supabase Edge Functions:** Set secrets via `supabase secrets set SUPABASE_URL=... SUPABASE_ANON_KEY=... SUPABASE_SERVICE_ROLE_KEY=... GEMINI_API_KEY=...` (Edge functions read via `Deno.env.get(...)`).

---

## 3. Database Setup (Reuse Existing Supabase Project)

Run either:
- [`supabase/migrations/20261208_phase6_master_backend.sql`](supabase/migrations/20261208_phase6_master_backend.sql) (plus earlier phase migrations if upgrading from Phase 1–4), **OR**
- [`supabase/schema.sql`](supabase/schema.sql) (idempotent complete schema) in **Supabase Dashboard → SQL Editor**.

---

## 4. Secure Initial Administrator Setup (`nandhu@45gmail.com`)

**Method A — Automated CLI Setup (requires `SUPABASE_SERVICE_ROLE_KEY` & `ADMIN_INITIAL_PASSWORD` in `.env`):**
```bash
npm run setup:admin
```

**Method B — Supabase Dashboard + SQL Promotion (no password in `.env` required):**
1. Create or register `nandhu@45gmail.com` in **Supabase Dashboard → Authentication → Users** (mark email verified).
2. Run in **SQL Editor**:
   ```sql
   UPDATE public.profiles
   SET role = 'admin', account_status = 'active'
   WHERE id = (SELECT id FROM auth.users WHERE lower(email) = lower('nandhu@45gmail.com'));

   INSERT INTO public.user_roles (user_id, role)
   SELECT id, 'admin' FROM auth.users WHERE lower(email) = lower('nandhu@45gmail.com')
   ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
   ```

---

## 5. REST API Reference

| Group | Endpoint | Auth | Purpose |
|---|---|---|---|
| System | `GET /api/health` | Public | Verifies Node server + Supabase Auth/DB schema readiness |
| System | `GET /api/config/public` | Public | Returns public `supabaseUrl` & `supabasePublishableKey` only |
| Auth | `POST /api/auth/register` | Public (throttled) | Registers verified Supabase Auth user + student profile |
| Auth | `POST /api/auth/login` | Public (throttled) | Signs in via `signInWithPassword`, handles unverified/suspended states |
| Auth | `POST /api/auth/admin-login` | Public (throttled) | Signs in & enforces `profiles.role === 'admin'` / `user_roles` |
| Auth | `POST /api/auth/forgot-password`, `resend-verification` | Public (throttled) | Sends reset or verification emails cleanly |
| Student | `GET/PUT /api/student/profile` | Bearer JWT | Reads/updates permitted student profile columns (`role` stripped) |
| Student | `GET /api/student/dashboard` | Bearer JWT | Loads dashboard stats, attempts, progress, bookmarks |
| Student | `GET /api/learning/content` | Bearer JWT | Loads subjects, chapters, lessons, formulas, videos, materials |
| Storage | `POST /api/storage/signed-url` | Bearer JWT | Issues short-lived signed download URLs (cross-student blocked) |
| Storage | `POST /api/storage/student-document` | Bearer JWT | Validates & uploads student PDF/image (<=10MB) to `student-documents` |
| AI | `POST /api/ai/tutor`, `accounting-solver`, `question-scanner`, `error-detective`, `practice-evaluator`, `exam-evaluator` | Bearer JWT | Server-side Gemini execution with rate limits & `ai_usage` logging |
| AI | `GET /api/ai/conversations`, `/conversations/:id/messages` | Bearer JWT | Fetches authenticated student's AI session history |
| Exams | `GET /api/exams/overview`, `POST /attempts`, `PUT /answers`, `GET/POST/DELETE /revision-plans` | Bearer JWT | Timed exam persistence & revision planner CRUD |
| Admin | `GET /api/admin/stats`, `/students`, `PATCH /students/:id`, `POST /subjects`, `/videos`, `/questions`, `/storage/upload`, `POST /api/ai/paper-extractor` | Admin Role Only | Platform analytics, CMS & Storage uploads |

---

## 6. Running & Deploying

```bash
# Install dependencies (once)
npm install

# Run non-secret configuration diagnostic check
npm run check:env

# Run static lint & security hygiene scan
npm run lint

# Run full automated test suite
npm test

# Start full-stack server (API + Frontend at http://localhost:8080)
npm start
```

> **Static Files Note:** `/server`, `/supabase`, `/tests`, `/node_modules`, `/.git`, `.env*`, and `package*.json` are explicitly blocked from static HTTP serving in `server/app.js`.

---

## 7. Production Deployment & Pre-Push Checklist

1. **Before Starting Local Server:**
   - [ ] `D:\accountancy ai\.env` exists locally (copied from `.env.example`) with real `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (or `SUPABASE_ANON_KEY`), `SUPABASE_SERVICE_ROLE_KEY`, and `GEMINI_API_KEY`.
   - [ ] `npm run check:env:strict` exits `0` (`readyForAuth: true`, `readyForAdminSetup: true`).
   - [ ] `npm run lint` and `npm test` both pass with zero failures.
   - [ ] `GET http://localhost:8080/api/health` returns `200` with `"ok": true`.
2. **Before Hosting / Production Deployment (Node Host / Vercel / Railway / Render):**
   - [ ] Configure `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `AI_PROVIDER`, `GEMINI_MODEL`, and `CORS_ORIGIN` in the host's **Development**, **Preview**, and **Production** environment settings.
   - [ ] Set `NODE_ENV=production` on live production hosts.
   - [ ] Add your live production domain (`https://<your-domain>/login.html`, `/reset-password.html`, `/dashboard.html`) inside **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**.
   - [ ] Deploy Supabase Edge Functions if used standalone and set Edge Function secrets via `supabase secrets set`.
3. **Before Committing or Pushing to GitHub (`https://github.com/nandhini040520-dev/ACCOUNTIFY-AI.git`):**
   - [ ] Verify `.env` and `.env.*` are NOT tracked by Git (`git ls-files .env*` lists only `.env.example`).
   - [ ] Verify `npm run lint` reports zero leaked keys/tokens in tracked frontend files.

---

## 8. 24/7 Cloud Hosting Options (Vercel Serverless + Express & Railway)

- **Vercel Full-Stack Serverless (Frontend + Express API + 24/7 Edge):** Included [`vercel.json`](vercel.json) and [`api/index.mjs`](api/index.mjs) deploy the static HTML/CSS/JS frontend onto Vercel's Edge CDN while running every `/api/*` endpoint and `/vendor/supabase-js.min.js` on Vercel Node Serverless Functions without idle sleep. Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `AI_PROVIDER`, `GEMINI_MODEL`, `ADMIN_EMAIL`, and `CORS_ORIGIN` in **Vercel Project Settings → Environment Variables** (Production, Preview, and Development).
- **Railway (Persistent 24/7 Node Runtime):** Included [`railway.json`](railway.json) and [`Procfile`](Procfile) run `npm start` (`0.0.0.0:$PORT`) continuously with health checks on `/api/live`. Connect your GitHub repo (`nandhini040520-dev/ACCOUNTIFY-AI`), set the environment variables in Railway Variables, and check `/api/health` once live.
- **Render (Blueprint Ready):** Included [`render.yaml`](render.yaml) configures the Express Web Service (`npm install` / `npm start`, liveness `/api/live`, graceful `SIGTERM`). *(Note: Render Free instances spin down after 15 min idle; paid Starter plan keeps the process warm 24/7.)*
- **VPS / Ubuntu + PM2:** Clone repo, create `.env`, run `npm install`, then `pm2 start server/index.js --name accountify-ai && pm2 save`.
