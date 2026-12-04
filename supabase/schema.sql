create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  emoji text not null default '✅',
  color text not null default '#22c55e',
  days smallint[] not null default '{0,1,2,3,4,5,6}', -- JS getDay(): 0=Minggu
  sort_order int not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.checkins (
  habit_id uuid not null references public.habits on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  created_at timestamptz not null default now(),
  primary key (habit_id, day)
);
alter table public.habits enable row level security;
alter table public.checkins enable row level security;
create policy "own habits" on public.habits for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own checkins" on public.checkins for all using (user_id = auth.uid()) with check (user_id = auth.uid());
alter table public.checkins replica identity full;
alter publication supabase_realtime add table public.habits, public.checkins;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.habits, public.checkins to authenticated;
