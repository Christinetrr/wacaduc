-- One row per player. Emails and passwords stay in Supabase's own auth.users table.
create table public.profiles (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_]{3,16}$'),
  created_at timestamptz not null default now()
);


create unique index profiles_username_key on public.profiles (lower(username));

-- Players can only see and change their own row
alter table public.profiles enable row level security;

create policy "Players see their own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

create policy "Players create their own profile" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));

create policy "Players change their own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- The username is the only thing a player can write
revoke all on public.profiles from anon, authenticated;
grant select, insert (username), update (username) on public.profiles to authenticated;
