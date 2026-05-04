-- =============================================================================
-- seed.sql — idempotent demo data. Runs after `supabase db reset` (local only).
-- Requires that scripts/seed_demo.py was run first to provision auth.users.
-- =============================================================================

do $$
declare
  v_user_id      uuid;
  v_statement_id uuid;
  v_d            date;
  v_month_offset int;
begin
  select id into v_user_id from auth.users where email = 'demo@example.com';
  if v_user_id is null then
    raise notice 'Demo user not found; run scripts/seed_demo.py first.';
    return;
  end if;

  -- Profile already exists via handle_new_user trigger; just enrich it.
  update public.profiles
     set full_name          = 'Demo User',
         default_currency   = 'RON',
         preferred_language = 'ro',
         onboarded_at       = now()
   where id = v_user_id;

  -- Bank statement (parent for transactions)
  insert into public.bank_statements
    (user_id, original_filename, storage_path, status, bank_name,
     period_start, period_end, processed_at)
  values
    (v_user_id, 'demo_statement.pdf',
     v_user_id || '/demo_statement.pdf',
     'processed', 'Demo Bank',
     (current_date - interval '90 days')::date,
     current_date, now())
  on conflict (storage_path) do update
     set status       = excluded.status,
         processed_at = excluded.processed_at
  returning id into v_statement_id;

  -- 3 months of transactions
  if not exists (select 1 from public.transactions where statement_id = v_statement_id) then
    for v_month_offset in 0..2 loop
      v_d := (current_date - (v_month_offset || ' months')::interval)::date;

      insert into public.transactions
        (user_id, statement_id, date, amount, currency, type, category,
         merchant_name, description, confidence_score)
      values
        (v_user_id, v_statement_id, v_d,        4500.00, 'RON', 'income',  'Income',              'ACME Corp',          'Salariu lunar',           0.99),
        (v_user_id, v_statement_id, v_d + 2,    1450.00, 'RON', 'expense', 'Rent / Mortgage',     'City Realty',        'Chirie',                  0.98),
        (v_user_id, v_statement_id, v_d + 4,     320.50, 'RON', 'expense', 'Food & Groceries',    'Kaufland',           'Cumparaturi saptamanale', 0.95),
        (v_user_id, v_statement_id, v_d + 7,      85.20, 'RON', 'expense', 'Utilities',           'Enel',               'Energie electrica',       0.97),
        (v_user_id, v_statement_id, v_d + 10,     42.00, 'RON', 'expense', 'Transport',           'STB',                'Abonament transport',     0.96),
        (v_user_id, v_statement_id, v_d + 13,    120.00, 'RON', 'expense', 'Restaurants & Cafes', 'Caru cu Bere',       'Cina',                    0.92),
        (v_user_id, v_statement_id, v_d + 17,     65.40, 'RON', 'expense', 'Subscriptions',       'Netflix',            'Abonament',               0.94),
        (v_user_id, v_statement_id, v_d + 22,    210.00, 'RON', 'expense', 'Shopping',            'Emag',               'Cumparaturi diverse',     0.88);
    end loop;
  end if;

  -- Budgets
  insert into public.budgets (user_id, category, monthly_limit, currency) values
    (v_user_id, 'Food & Groceries',    400.00, 'RON'),
    (v_user_id, 'Restaurants & Cafes', 200.00, 'RON'),
    (v_user_id, 'Subscriptions',       100.00, 'RON'),
    (v_user_id, 'Transport',            80.00, 'RON')
  on conflict (user_id, category) do update set monthly_limit = excluded.monthly_limit;

  -- Financial goal
  insert into public.financial_goals
    (user_id, title, description, target_amount, current_amount, deadline)
  select v_user_id, 'Fond de urgenta', 'Cheltuieli pentru 6 luni', 15000.00, 4200.00,
         (current_date + interval '12 months')::date
  where not exists (
    select 1 from public.financial_goals
     where user_id = v_user_id and title = 'Fond de urgenta'
  );

  -- AI insights
  insert into public.ai_insights (user_id, type, title, content, severity, metadata_json)
  select v_user_id, 'spending_pattern',
         'Cheltuieli restaurante in crestere',
         'Ai cheltuit 360 RON pe restaurante luna aceasta, cu 23%% mai mult decat luna trecuta.',
         'info', '{"category":"Restaurants & Cafes","delta_pct":23}'::jsonb
  where not exists (
    select 1 from public.ai_insights
     where user_id = v_user_id and title = 'Cheltuieli restaurante in crestere'
  );

  insert into public.ai_insights (user_id, type, title, content, severity, metadata_json)
  select v_user_id, 'alert',
         'Buget alimente la 80%%',
         'Ai folosit 80%% din bugetul de alimente cu 8 zile ramase din luna.',
         'warning', '{"category":"Food & Groceries","used_pct":80}'::jsonb
  where not exists (
    select 1 from public.ai_insights
     where user_id = v_user_id and title = 'Buget alimente la 80%%'
  );
end $$;
