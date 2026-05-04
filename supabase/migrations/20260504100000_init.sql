-- =============================================================================
-- 0001 init — schema, enums, tables, indexes, profile-creation trigger
-- =============================================================================

create extension if not exists pgcrypto;

-- ----- Enums ----------------------------------------------------------------
create type public.statement_status as enum (
  'uploaded',
  'processing',
  'processed',
  'failed',
  'requires_ocr'
);

create type public.transaction_type as enum (
  'income',
  'expense'
);

create type public.insight_type as enum (
  'forecast',
  'alert',
  'recommendation',
  'report',
  'spending_pattern',
  'anomaly',
  'goal_progress'
);

-- ----- profiles  (id IS auth.users.id) --------------------------------------
create table public.profiles (
  id                  uuid primary key references auth.users(id) on delete cascade,
  email               text not null,
  full_name           text,
  avatar_url          text,
  preferred_language  text not null default 'ro' check (preferred_language in ('ro','en')),
  default_currency    char(3) not null default 'RON',
  onboarded_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- ----- bank_statements ------------------------------------------------------
create table public.bank_statements (
  id                      uuid primary key default gen_random_uuid(),
  user_id                 uuid not null references auth.users(id) on delete cascade,
  original_filename       text not null,
  storage_path            text not null unique,
  file_size_bytes         bigint,
  mime_type               text not null default 'application/pdf',
  status                  public.statement_status not null default 'uploaded',
  processing_phase        text,
  processing_started_at   timestamptz,
  extracted_text          text,
  page_count              int,
  bank_name               text,
  period_start            date,
  period_end              date,
  error_message           text,
  uploaded_at             timestamptz not null default now(),
  processed_at            timestamptz,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

-- ----- transactions ---------------------------------------------------------
create table public.transactions (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  statement_id      uuid not null references public.bank_statements(id) on delete cascade,
  date              date not null,
  amount            numeric(14,2) not null check (amount >= 0),
  currency          char(3) not null default 'RON',
  type              public.transaction_type not null,
  category          text not null default 'Other',
  merchant_name     text,
  description       text,
  raw_text          text,
  confidence_score  numeric(4,3) check (
                      confidence_score is null
                      or (confidence_score >= 0 and confidence_score <= 1)
                    ),
  ignored           boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ----- budgets --------------------------------------------------------------
create table public.budgets (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  category        text not null,
  monthly_limit   numeric(14,2) not null check (monthly_limit >= 0),
  currency        char(3) not null default 'RON',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (user_id, category)
);

-- ----- financial_goals ------------------------------------------------------
create table public.financial_goals (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  title           text not null,
  description     text,
  target_amount   numeric(14,2) not null check (target_amount > 0),
  current_amount  numeric(14,2) not null default 0 check (current_amount >= 0),
  currency        char(3) not null default 'RON',
  deadline        date,
  achieved_at     timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ----- ai_insights ----------------------------------------------------------
create table public.ai_insights (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  type            public.insight_type not null,
  title           text not null,
  content         text not null,
  metadata_json   jsonb not null default '{}'::jsonb,
  severity        text not null default 'info' check (severity in ('info','warning','critical')),
  dismissed_at    timestamptz,
  created_at      timestamptz not null default now()
);

-- ----- updated_at trigger helper --------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger bank_statements_set_updated_at
  before update on public.bank_statements
  for each row execute function public.set_updated_at();
create trigger transactions_set_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();
create trigger budgets_set_updated_at
  before update on public.budgets
  for each row execute function public.set_updated_at();
create trigger financial_goals_set_updated_at
  before update on public.financial_goals
  for each row execute function public.set_updated_at();

-- ----- Indexes --------------------------------------------------------------
create index transactions_user_date_idx
  on public.transactions (user_id, date desc);
create index transactions_user_category_date_idx
  on public.transactions (user_id, category, date desc);
create index transactions_user_type_date_idx
  on public.transactions (user_id, type, date desc);
create index transactions_statement_idx
  on public.transactions (statement_id);

create index bank_statements_user_uploaded_idx
  on public.bank_statements (user_id, uploaded_at desc);
create index bank_statements_user_status_idx
  on public.bank_statements (user_id, status);

-- budgets: unique constraint already creates an index on (user_id, category)

create index financial_goals_user_idx
  on public.financial_goals (user_id, deadline);

create index ai_insights_user_type_created_idx
  on public.ai_insights (user_id, type, created_at desc);

-- ----- Profile auto-creation trigger on auth.users -------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name',
             new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
