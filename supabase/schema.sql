create table if not exists profiles (
  user_id uuid primary key references auth.users on delete cascade,
  state jsonb not null default '{}',
  updated_at timestamptz default now()
);
alter table profiles enable row level security;
create policy "own row" on profiles for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
