# Accountify AI — Secure Google Gemini API & Supabase Edge Functions Setup Guide

This guide explains how to securely configure **Google Gemini AI**, apply the **Phase 3 Supabase SQL migration**, and deploy the **4 Supabase Edge Functions** (`ai-tutor`, `ai-accounting-solver`, `ai-question-scanner`, `ai-error-detective`).

---

## Security Architecture (Why Keys Never Touch the Frontend)

1. **Zero Frontend Secrets:** `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are **never** placed in HTML, CSS, or browser JavaScript (`js/`).
2. **Server-Side Edge Functions:** All Gemini requests pass through Supabase Edge Functions (Deno runtime) using `Deno.env.get("GEMINI_API_KEY")` and send the key only in the `x-goog-api-key` HTTP header.
3. **Verified Session Identity:** Every Edge Function authenticates the student via `supabase.auth.getUser(token)` from the `Authorization: Bearer <jwt>` header—never trusting a `user_id` sent in the request body.
4. **PostgreSQL Row Level Security (RLS):** `public.ai_conversations`, `public.ai_messages`, and `public.ai_usage` enforce `auth.uid() = user_id`, and `ai_usage` blocks client `INSERT`/`UPDATE`/`DELETE` so rate limits cannot be tampered with.

---

## Step 1: Obtain a Google Gemini API Key

1. Open **[Google AI Studio](https://aistudio.google.com/apikey)** and sign in with your Google account.
2. Click **Create API Key** and select or create a Google Cloud project.
3. Copy the generated key (store it securely in a password manager; never paste it into frontend JS or commit it to Git).

### Supported Gemini API Endpoint & Model
- **Official REST Endpoint:**
  `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`
- **Default Model Used:** `gemini-3.8-flash` (supports multimodal text + vision OCR, `systemInstruction`, and structured JSON output via `responseMimeType: "application/json"`).
- You can optionally override the model using the `GEMINI_MODEL` secret (for example `gemini-4-hydrogen` or `gemini-3.5-flash-lite`) without modifying code.

---

## Step 2: Apply the Phase 3 Database Migration

Run the Phase 3 SQL migration after Phase 2 (`supabase/schema.sql`) has been applied:

### Option A — Supabase Dashboard SQL Editor
1. Open **Supabase Dashboard → SQL Editor**.
2. Open [`supabase/migrations/20261205_phase3_ai_tables.sql`](supabase/migrations/20261205_phase3_ai_tables.sql), copy its contents, and click **Run**.

### Option B — Supabase CLI
```powershell
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

This provisions:
- `public.ai_conversations` (RLS-protected student conversation metadata)
- `public.ai_messages` (RLS-protected messages with parent conversation ownership check)
- `public.ai_usage` (server-logged rate-limit and quota tracking)

---

## Step 3: Set `GEMINI_API_KEY` as a Supabase Edge Function Secret

Install the [Supabase CLI](https://supabase.com/docs/guides/cli) if you have not already, authenticate, link your project, and set your secret:

```powershell
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase secrets set GEMINI_API_KEY="YOUR_ACTUAL_GEMINI_API_KEY"
```

Optional model override:
```powershell
supabase secrets set GEMINI_MODEL="gemini-3.8-flash"
```

Verify secrets are registered (values remain hidden):
```powershell
supabase secrets list
```

> **Local Development Only:** If testing Edge Functions locally via `supabase functions serve`, copy `.env.example` to `.env.local` (ignored by `.gitignore`) and run:
> ```powershell
> supabase functions serve --env-file .env.local
> ```

---

## Step 4: Deploy All 4 Edge Functions

Run from the repository root (`d:\accountancy ai`):

```powershell
supabase functions deploy ai-tutor
supabase functions deploy ai-accounting-solver
supabase functions deploy ai-question-scanner
supabase functions deploy ai-error-detective
```

---

## Step 5: Verify Centralized Configuration

1. Configure `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `GEMINI_API_KEY` in root **`.env`** and run `npm start` (`node server/index.js`). Verify `GET /api/health` shows `ok: true` and `configCheck.readyForAuth: true`.
2. For Edge Function standalone mode, `getEdgeFunctionsBaseUrl()` automatically resolves to:
   `https://<project-ref>.supabase.co/functions/v1`
3. If testing against a local `supabase functions serve` instance, you may temporarily set `EDGE_FUNCTIONS_URL` in [`js/supabase-config.js`](js/supabase-config.js) (or `localStorage.setItem('accountify_edge_functions_url_v1', 'http://127.0.0.1:54321/functions/v1')`).

---

## Step 6: Verification Checklist

1. **Missing API Key Test:** Deploy without setting `GEMINI_API_KEY` -> UI shows `MISSING_GEMINI_API_KEY` configuration instructions (never fabricates answers).
2. **Unauthorized Test:** Call an Edge Function without an `Authorization: Bearer` header -> returns `HTTP 401 UNAUTHORIZED`.
3. **English & Tamil Test:** Ask a Journal Entry question in `tutor.html` and toggle between `English` and `தமிழ் (Tamil)` -> verify follow-up memory works and history persists after refresh.
4. **Question Scanner Test:** Upload a JPG/PNG problem photo on `question-scanner.html` -> verify extracted OCR text is editable and requires explicit confirmation before solving.
5. **Error Detective Test:** Test both a mistake (wrong Dr/Cr) and a valid/alternative treatment on `error-detective.html`.
