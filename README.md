# AI Personal Finance Dashboard

Premium full-stack SaaS that turns bank-statement PDFs into a categorized, AI-analyzed financial dashboard. Upload a statement (BCR, BT, ING, Raiffeisen, Revolut, Erste, etc.), the backend extracts transactions, categorizes them via AI, and the dashboard surfaces budgets, goals, predictions, alerts, recommendations, and monthly reports. Romanian-first UI with RO/EN switcher.

No bank-API integration (Plaid / Salt Edge / Open Banking). Everything starts from PDF upload.

---

## Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui (New York, neutral) · next-intl 4 (default `ro`, `as-needed` prefix) · TanStack Query v5 · React Hook Form + Zod · Recharts 3 · sonner · lucide-react · `@supabase/ssr` 0.7 |
| Backend | FastAPI 0.136 · Python 3.12+ · Pydantic v2 (camelCase wire format via `AliasGenerator`) · `supabase-py` 2.29 async · PyJWT (JWKS RS256/ES256, HS256 fallback) · pypdf (license-clean) · OpenAI SDK (used for OpenRouter + OpenAI direct) · `google-genai` (Gemini) · loguru with secret scrubber |
| Database / Auth / Storage | Supabase (Postgres 15+) · RLS on every table · Storage bucket `bank-statements` (private, 10 MiB cap, MIME-locked to `application/pdf`) · auto-profile trigger on `auth.users` |
| AI | Default `AI_PROVIDER=openrouter` with `AI_MODEL=openai/gpt-4o-mini`. OpenAI direct and Gemini selectable via env. Structured output via Pydantic schemas (Chat Completions `parse` for OpenAI/OpenRouter, `response_schema` for Gemini). |
| PDF | `pypdf` (BSD-3) inside `FastAPI.BackgroundTasks`. OCR is a pluggable interface with a stub raising `OCRRequiredError`; Tesseract integration is a post-MVP swap (~1 file). |
| Job runtime | FastAPI in-process `BackgroundTasks` with `asyncio.Semaphore(BG_CONCURRENCY_LIMIT)`. No Redis / Celery in MVP. |

---

## Prerequisites

- **Python** 3.12 or newer
- **Node.js** 20 or newer; `pnpm` recommended (falls back to `npm`)
- **Supabase CLI** v2.71+ (`brew install supabase/tap/supabase` or [docs](https://supabase.com/docs/guides/cli))
- A Supabase project (free tier is enough) **or** Docker for local Supabase

Optional but recommended:
- `uv` for faster Python package install (`curl -LsSf https://astral.sh/uv/install.sh | sh`)

---

## Quick Start

```bash
# 1. Configure environment
cp .env.example .env
# Edit .env: Supabase URL, anon + service-role keys, at least one AI provider key.
# OPENROUTER_API_KEY is the recommended default (one key, multiple models).

# 2. Make scripts executable
chmod +x scripts/*.sh

# 3. First-time only: apply migrations to your Supabase project
#    -- if linked to a cloud project --
supabase link --project-ref <YOUR_PROJECT_REF>
supabase db push
#    -- or for local Supabase --
# supabase start
# supabase db reset

# 4. Optional: provision the demo user (demo@example.com / DemoPass!2026)
python scripts/seed_demo.py
# Local-only: re-running `supabase db reset` now seeds 3 months of demo data
# tied to that user, plus 4 budgets, 1 goal, 2 insights.

# 5. Boot frontend + backend
./scripts/start.sh
```

Open:
- **Frontend** &nbsp; <http://localhost:3000>
- **Backend API docs** &nbsp; <http://localhost:8000/docs>
- **Healthcheck** &nbsp; <http://localhost:8000/healthz>

Stop everything: `./scripts/stop.sh` &nbsp;·&nbsp; restart: `./scripts/restart.sh` &nbsp;·&nbsp; foreground dev with tailed logs: `./scripts/dev.sh`.

---

## Configuring AI providers

The AI layer is abstracted (`backend/app/services/ai/base.py`) with three implementations selected by `AI_PROVIDER`:

| Provider | `AI_PROVIDER` | Model env | Notes |
|---|---|---|---|
| OpenRouter (default) | `openrouter` | `AI_MODEL=openai/gpt-4o-mini` | Single key, swap models freely. Uses the `openai` SDK against `https://openrouter.ai/api/v1`. |
| OpenAI direct | `openai` | `AI_MODEL_OPENAI=gpt-4o-mini` | Sends to OpenAI's own endpoint. |
| Google Gemini | `gemini` | `AI_MODEL_GEMINI=gemini-2.5-flash` | Uses the new `google-genai` SDK (NOT the deprecated `google-generativeai`). |

Switch by setting `AI_PROVIDER` in `.env` and restarting. The same Pydantic schema (`ExtractionResult`) constrains output across all three providers; the first parse failure triggers a retry with a stricter system message.

---

## Supabase setup, end to end

1. **Create the project** at <https://supabase.com> (or run `supabase start` for the local stack).
2. Copy the project's `URL`, `anon` and `service_role` keys into `.env`.
3. **Apply migrations:** `supabase db push` (cloud) — applies `supabase/migrations/*.sql` in order:
   - `20260504100000_init.sql` — schema, enums, indexes, profile trigger.
   - `20260504100100_rls_policies.sql` — RLS on every table + storage bucket + storage RLS.
4. **Verify RLS** by opening the project SQL editor and running `select * from public.transactions` — it should return zero rows even though the service role would bypass RLS, because Studio sessions go through `authenticated` here.
5. **Auth redirect URLs** — in the Supabase dashboard under Authentication → URL configuration, add:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/en/auth/callback`
   - `http://localhost:3000/auth/reset-password`
   - `http://localhost:3000/en/auth/reset-password`
6. **JWT signing keys.** Newer Supabase projects use asymmetric keys (RS256/ES256) by default. The backend verifies via JWKS automatically. Legacy projects on HS256 still work — set `SUPABASE_JWT_SECRET` and the backend falls back transparently.
7. **Storage bucket** `bank-statements` is created by the second migration (private, 10 MiB cap, MIME-locked to `application/pdf`).

---

## Environment variables, in detail

The single `.env` at the repo root is read by **both** frontend and backend. Edit `.env.example` for the canonical list; key entries:

```bash
# Frontend (NEXT_PUBLIC_* are exposed to the browser)
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_SUPABASE_URL=…
NEXT_PUBLIC_SUPABASE_ANON_KEY=…
NEXT_PUBLIC_DEFAULT_LOCALE=ro
NEXT_PUBLIC_MAX_UPLOAD_BYTES=10485760

# Backend
BACKEND_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3000
SUPABASE_URL=…
SUPABASE_ANON_KEY=…
SUPABASE_SERVICE_ROLE_KEY=…           # backend only — NEVER ship to frontend
SUPABASE_JWT_SECRET=                  # legacy HS256 fallback only
SUPABASE_STORAGE_BUCKET=bank-statements

# AI
AI_PROVIDER=openrouter
AI_MODEL=openai/gpt-4o-mini
OPENROUTER_API_KEY=…
# OPENAI_API_KEY / GEMINI_API_KEY needed only if you switch AI_PROVIDER

# Upload
MAX_UPLOAD_SIZE_MB=10
UPLOAD_TMP_DIR=./tmp_uploads
```

Security guard: `SUPABASE_SERVICE_ROLE_KEY` must NEVER have a `NEXT_PUBLIC_` prefix and must NEVER be committed. The backend's loguru config redacts JWT-shaped strings from logs as a second line of defense.

---

## Project structure

```
.
├── frontend/                              Next.js (App Router)
│   ├── messages/{ro,en}.json              Full i18n with all namespaces
│   ├── public/
│   └── src/
│       ├── middleware.ts                  Combined next-intl + Supabase
│       ├── app/
│       │   ├── layout.tsx
│       │   ├── auth/callback/route.ts     Supabase OAuth callback (outside [locale])
│       │   └── [locale]/
│       │       ├── layout.tsx             Providers, theme, NextIntl, Toaster
│       │       ├── (marketing)/           /, /features, /pricing, /about, /contact
│       │       ├── (auth)/                /login, /signup, /forgot-password, /reset-password
│       │       └── dashboard/             /dashboard/*: upload, statements, transactions, budgets, goals, insights, reports, settings
│       ├── components/
│       │   ├── ui/                        shadcn primitives (24 components incl. sidebar block)
│       │   ├── marketing/                 Hero, FeatureGrid, PricingTable, FAQ, etc.
│       │   ├── dashboard/                 AppSidebar, TopBar, charts, stats cards, dashboard-content (data orchestrator)
│       │   ├── transactions/              Table, filters, edit-category dialog, confidence indicator
│       │   ├── statements/                Dropzone, table, status badge, processing-phase indicator
│       │   ├── budgets/, goals/, insights/, forms/
│       │   ├── locale-switcher.tsx, theme-toggle.tsx, theme-provider.tsx, providers.tsx, brand-mark.tsx
│       ├── lib/
│       │   ├── supabase/{client,server,middleware}.ts
│       │   ├── api/{fetcher.ts, queries/*.ts}
│       │   ├── i18n/{routing,request,navigation}.ts
│       │   ├── query/get-query-client.ts
│       │   ├── format.ts, categories.ts, utils.ts
│       ├── hooks/                         use-update-category, use-toggle-ignored, use-statement-status, use-upload-pdf, use-dismiss-insight
│       └── types/index.ts                 Frontend types mirroring backend (camelCase, matched 1:1 with API)
├── backend/                               FastAPI
│   ├── pyproject.toml
│   └── app/
│       ├── main.py                        CORS, Starlette upload-size override, router mount, /healthz
│       ├── config.py                      pydantic-settings reading ../.env
│       ├── supabase_client.py             get_service_client() and get_user_client(jwt)
│       ├── auth/jwt.py                    CurrentUser, JWKS-first JWT verification with HS256 fallback
│       ├── routers/                       auth, statements, transactions, dashboard, budgets, goals, insights, reports
│       ├── schemas/                       Pydantic v2 with AliasGenerator(to_camel) for camelCase wire format
│       ├── services/
│       │   ├── statements/                pipeline.py (BackgroundTask orchestrator), persistence.py
│       │   ├── transactions/repository.py
│       │   ├── pdf/                       PypdfExtractor + OCR Protocol stub
│       │   ├── ai/                        AIProvider ABC, factory, OpenRouter / OpenAI / Gemini implementations, prompts
│       │   ├── analytics/                 core, recurring (z-merchant + amount band), outliers, budget, forecast
│       │   ├── insights/generator.py      AI explainer wrapping deterministic analytics
│       │   └── reports/monthly.py
│       └── utils/                         loguru with secret scrubber, domain errors
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   │   ├── 20260504100000_init.sql        Tables, enums, indexes, profile-creation trigger
│   │   └── 20260504100100_rls_policies.sql RLS, storage bucket, storage RLS
│   └── seed.sql                            Idempotent demo data (runs on `supabase db reset` only)
├── scripts/
│   ├── start.sh, stop.sh, restart.sh, dev.sh
│   └── seed_demo.py                        Provisions demo@example.com via Supabase Admin API
├── docker-compose.yml                      Placeholder for future local services (Redis if Celery is added post-MVP)
├── .env.example
└── README.md (this file)
```

---

## How processing works

```
User uploads PDF
  → POST /api/statements/upload (validates MIME + Content-Length)
  → Backend service-role uploads to Storage at {user_id}/{statement_id}.pdf
  → Backend INSERTs bank_statements row (status='uploaded')
  → BackgroundTask enqueued: process_statement(statement_id, user_id, storage_path)

BackgroundTask phases (status + processing_phase updated each step):
  downloading      → pull bytes from Supabase Storage (service role)
  extracting_text  → pypdf; if scanned (heuristic), route to OCR stub
                     → stub raises OCRRequiredError → status=requires_ocr
  ai_extracting    → AIProvider.extract_transactions_from_pdf_text()
                     → Pydantic-validated structured output, retry once on failure
  persisting       → bulk insert transactions (idempotent: deletes prior partial inserts)
  categorizing     → re-categorize rows with confidence < 0.7 in one batch AI call
  processed        ← terminal success state

Frontend polls GET /api/statements/{id} (refetchInterval=2000 while status='processing').
```

Concurrency cap: `asyncio.Semaphore(BG_CONCURRENCY_LIMIT)` (default 3) prevents a flood of uploads from saturating the worker. If a BackgroundTask is interrupted by a backend restart, the row stays in `processing`. A POST `/api/statements/{id}/process` retry is idempotent.

---

## How analytics + AI cooperate

Strict separation:

- **Deterministic** code in `backend/app/services/analytics/` produces every number: totals, savings rate, by-category, monthly trend, top expenses, MoM, average monthly spend, recurring detection (normalized merchant + amount band ±5%, ≥3 hits, median 25–35 day interval), z-score outliers, month-end forecast (running mean × days remaining), goal progress.
- **AI** in `backend/app/services/ai/` and `backend/app/services/insights/generator.py` is fed those numbers and writes natural-language explanations, recommendations, forecasts, and monthly-report narratives. AI never computes a sum.

This bounds AI cost, makes results reproducible, and prevents AI hallucination from leaking into financial figures.

---

## i18n (RO/EN)

Default locale: `ro`. Locale prefix: `as-needed`. So `https://app/` renders Romanian, `https://app/en` renders English. The combined `middleware.ts` runs `next-intl` first (it can short-circuit a 308 redirect for locale prefixes), then carries the response forward to Supabase's `getUser()` so cookies refresh correctly. Auth callback at `/auth/callback` is **outside** the `[locale]` segment because Supabase needs a stable redirect URL.

Translations live at `frontend/messages/ro.json` and `frontend/messages/en.json` with namespaces: `Common`, `Marketing.{Nav,Hero,Problem,Solution,HowItWorks,Features,Security,Pricing,About,Contact,FAQ,Footer}`, `Header`, `Footer`, `Login`, `Signup`, `ForgotPassword`, `ResetPassword`, `Sidebar`, `Dashboard`, `Statements`, `Transactions`, `Budgets`, `Goals`, `Insights`, `Reports`, `Settings`, `Categories`, `StatementStatus`, `Errors`, `Toasts`. Categories are stored canonically in English in the DB; the UI displays the localized label via `messages.Categories[canonical]`.

---

## Demo data

```bash
python scripts/seed_demo.py
```

This provisions `demo@example.com` / `DemoPass!2026` via the Supabase Admin API. The user-id is written to `supabase/.demo_user_id` (gitignored). On a local Supabase stack, follow up with `supabase db reset` and `seed.sql` will populate 3 months of transactions, 4 budgets, 1 goal, and 2 insights for that user.

> Rotate the demo password before pushing to any non-local environment.

---

## Troubleshooting

**Upload returns 413 / 422 with size error.** &nbsp; Bump `MAX_UPLOAD_SIZE_MB` in `.env` and restart the backend. The Starlette `MultiPartParser` limit is set in `backend/app/main.py` from this env var.

**Statement stuck on `processing` after a restart.** &nbsp; BackgroundTasks are in-process and lost on backend restart. POST `/api/statements/{id}/process` to retry — the pipeline is idempotent (deletes partial transactions before re-inserting). A scheduled stale-job sweeper is a post-MVP addition.

**`401 Token expired` on every request.** &nbsp; The frontend Supabase client refreshes automatically on its own clock. If the access token expires faster than expected, check the Supabase dashboard for a non-default JWT expiry. Verify `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are correct.

**`401 Invalid token: unable to find a signing key`.** &nbsp; The backend can't reach the JWKS endpoint at `${SUPABASE_URL}/auth/v1/.well-known/jwks.json`. Set `SUPABASE_JWT_SECRET` as a fallback.

**Signup gets stuck on the email-confirm screen.** &nbsp; Either disable email confirmations in Supabase (Authentication → Providers → Email) for development, or check the inbox / Inbucket (`http://localhost:54324` for local Supabase).

**Dashboard cards show 0 RON everywhere.** &nbsp; Either the user has no transactions yet (upload a PDF) or RLS is misfiring. Run `select count(*) from public.transactions` from a service-role psql session to confirm rows exist.

**`pypdf` extracts garbage from a scanned PDF.** &nbsp; The pipeline's `is_scanned` heuristic (≤40 alphanumerics per page) routes scanned PDFs to the OCR stub which raises `OCRRequiredError` and sets status `requires_ocr`. Real OCR is a post-MVP integration (`pytesseract` + Poppler).

**OpenRouter rate-limits / refuses structured output.** &nbsp; Pin `AI_MODEL` to `openai/gpt-4o-mini` or `openai/gpt-4o` — both honor strict mode. Non-OpenAI models on OpenRouter advertise OpenAI compatibility but don't always honor `response_format` strict mode.

**`supabase db push` fails with permission errors.** &nbsp; You're not linked. Run `supabase link --project-ref <ref>` first.

---

## Development tips

- The frontend uses **TanStack Query everywhere** — server-component data is generally fetched via `useQuery` in client components below the `[locale]/layout.tsx` providers boundary. Server-side prefetch with `<HydrationBoundary>` is set up but used sparingly.
- **Optimistic updates** are wired for: changing a transaction's category, toggling `ignored`, and dismissing an insight.
- **Currency** is stored per-transaction (preserves the original from the PDF). Display formatting uses `Intl.NumberFormat(locale, {style:'currency', currency: tx.currency})`.
- **Decimal math** stays on the backend. The frontend receives numbers from JSON and formats. Do NOT do `+`/`*` on currency values in JS — the project never does, but be careful when adding new code.
- **Wire format is camelCase**, internal Python is snake_case. Pydantic v2 `AliasGenerator` does the translation transparently. Both forms are accepted on input; output is always camelCase.

---

## What's next (post-MVP)

- OCR for scanned PDFs via `pytesseract` + Poppler (drop-in replacement for `StubOCRProvider`).
- Move BackgroundTasks → Hatchet / ARQ / RQ when scale demands it.
- Stale-job sweeper via `pg_cron` or Supabase scheduled function.
- Export PDF reports (`@react-pdf/renderer` or `weasyprint`).
- Multi-account per user (multiple bank accounts with aggregation).
- Email notifications for critical insights.
- Audit log table + `pgaudit`.
- 2FA via Supabase Auth MFA.
- Categorization ML model client-side to reduce AI cost.

---

## Plan and design references

The full implementation plan (architecture, schema, RLS policies, AI provider abstraction, deterministic analytics, end-to-end verification, risks) is at `/home/miro/.claude/plans/effervescent-leaping-phoenix.md`. The supporting research artifacts (frontend, backend, Supabase) are alongside under `effervescent-leaping-phoenix-agent-*.md`.

---

## License

Private / proprietary. Adjust as needed before publishing.
