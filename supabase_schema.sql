-- ============================================================
-- Student Finance Tracker - Supabase Schema
-- Run this in the Supabase SQL Editor (supabase.com → SQL Editor)
-- ============================================================

-- 1. EXPENSES TABLE
create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(10, 2) not null check (amount > 0),
  category text not null,
  description text not null,
  date date not null,
  note text,
  created_at timestamptz not null default now()
);

-- 2. SHARED EXPENSES TABLE
create table if not exists shared_expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  amount numeric(10, 2) not null check (amount > 0),
  split_between jsonb not null default '[]',
  paid_by text not null,
  category text,
  date date not null,
  created_at timestamptz not null default now()
);

-- 3. ROW LEVEL SECURITY
alter table expenses enable row level security;
alter table shared_expenses enable row level security;

-- Expenses: users can only see / insert / update / delete their own rows
create policy "Users can view own expenses"
  on expenses for select
  using (auth.uid() = user_id);

create policy "Users can insert own expenses"
  on expenses for insert
  with check (auth.uid() = user_id);

create policy "Users can update own expenses"
  on expenses for update
  using (auth.uid() = user_id);

create policy "Users can delete own expenses"
  on expenses for delete
  using (auth.uid() = user_id);

-- Shared expenses: same rules
create policy "Users can view own shared_expenses"
  on shared_expenses for select
  using (auth.uid() = user_id);

create policy "Users can insert own shared_expenses"
  on shared_expenses for insert
  with check (auth.uid() = user_id);

create policy "Users can update own shared_expenses"
  on shared_expenses for update
  using (auth.uid() = user_id);

create policy "Users can delete own shared_expenses"
  on shared_expenses for delete
  using (auth.uid() = user_id);

-- 4. HELPFUL INDEXES
create index if not exists expenses_user_id_idx on expenses(user_id);
create index if not exists expenses_date_idx on expenses(date desc);
create index if not exists shared_expenses_user_id_idx on shared_expenses(user_id);
