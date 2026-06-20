-- =============================================================================
-- Add subcategory to transactions
--
-- The AI classifier now assigns a canonical category AND a subcategory
-- (e.g. "Food & Groceries" → "Supermarket"). `subcategory` is a plain nullable
-- text column, mirroring the flat-text approach used for `category` (no FK), and
-- is normalized in application code against the taxonomy in
-- app/schemas/categories.py.
-- =============================================================================

alter table public.transactions
  add column if not exists subcategory text;

-- Speeds up category + subcategory rollups in the statistics endpoints.
create index if not exists transactions_user_cat_subcat_date_idx
  on public.transactions (user_id, category, subcategory, date desc);
