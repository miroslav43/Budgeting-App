-- =============================================================================
-- 0002 rls_policies — enable RLS, define per-table policies, storage bucket
-- =============================================================================

alter table public.profiles         enable row level security;
alter table public.bank_statements  enable row level security;
alter table public.transactions     enable row level security;
alter table public.budgets          enable row level security;
alter table public.financial_goals  enable row level security;
alter table public.ai_insights      enable row level security;

alter table public.profiles         force row level security;
alter table public.bank_statements  force row level security;
alter table public.transactions     force row level security;
alter table public.budgets          force row level security;
alter table public.financial_goals  force row level security;
alter table public.ai_insights      force row level security;

-- ----- profiles -------------------------------------------------------------
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ----- bank_statements (full CRUD by owner; service role bypasses) ---------
create policy "bs_select_own"
  on public.bank_statements for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "bs_insert_own"
  on public.bank_statements for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "bs_update_own"
  on public.bank_statements for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "bs_delete_own"
  on public.bank_statements for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----- transactions (no INSERT for authenticated; backend-only) ------------
create policy "tx_select_own"
  on public.transactions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "tx_update_own"
  on public.transactions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "tx_delete_own"
  on public.transactions for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----- budgets (full CRUD) --------------------------------------------------
create policy "b_select"
  on public.budgets for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "b_insert"
  on public.budgets for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "b_update"
  on public.budgets for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "b_delete"
  on public.budgets for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ----- financial_goals (full CRUD) -----------------------------------------
create policy "g_select"
  on public.financial_goals for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "g_insert"
  on public.financial_goals for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "g_update"
  on public.financial_goals for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "g_delete"
  on public.financial_goals for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ----- ai_insights (no INSERT for authenticated; backend-only) -------------
create policy "ai_select"
  on public.ai_insights for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "ai_update"
  on public.ai_insights for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "ai_delete"
  on public.ai_insights for delete to authenticated
  using ((select auth.uid()) = user_id);

-- =============================================================================
-- Storage bucket and RLS
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'bank-statements',
  'bank-statements',
  false,
  10485760,
  array['application/pdf']
)
on conflict (id) do update set
  public             = excluded.public,
  file_size_limit    = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "storage_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'bank-statements'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "storage_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'bank-statements'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "storage_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'bank-statements'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  )
  with check (
    bucket_id = 'bank-statements'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "storage_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'bank-statements'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );
