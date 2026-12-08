-- Gang Entropy: initial schema with row-level security.
-- Run this in Supabase SQL Editor. Never put the service_role key in the browser.

create extension if not exists pgcrypto;

create table if not exists public.gangs (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'gang' check (role in ('admin','gang')),
  gang_id uuid references public.gangs(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint profile_role_assignment check (
    (role = 'admin' and gang_id is null) or
    (role = 'gang' and gang_id is not null)
  )
);

create table if not exists public.gang_entries (
  id uuid primary key default gen_random_uuid(),
  gang_id uuid not null references public.gangs(id) on delete cascade,
  created_by uuid not null default auth.uid() references auth.users(id),
  title text not null,
  details text not null default '',
  status text not null default 'new',
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles(user_id, role, gang_id)
  values (new.id, 'gang', null)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.current_user_is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where user_id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.current_user_gang_id()
returns uuid language sql stable security definer set search_path = ''
as $$
  select gang_id from public.profiles where user_id = (select auth.uid())
$$;

alter table public.gangs enable row level security;
alter table public.profiles enable row level security;
alter table public.gang_entries enable row level security;

drop policy if exists "profiles read self or admin" on public.profiles;
create policy "profiles read self or admin" on public.profiles
for select to authenticated
using (user_id = (select auth.uid()) or public.current_user_is_admin());

drop policy if exists "gangs read authenticated" on public.gangs;
create policy "gangs read authenticated" on public.gangs
for select to authenticated using (true);

drop policy if exists "gangs admin insert" on public.gangs;
create policy "gangs admin insert" on public.gangs
for insert to authenticated with check (public.current_user_is_admin());

drop policy if exists "gangs admin update" on public.gangs;
create policy "gangs admin update" on public.gangs
for update to authenticated using (public.current_user_is_admin())
with check (public.current_user_is_admin());

drop policy if exists "gangs admin delete" on public.gangs;
create policy "gangs admin delete" on public.gangs
for delete to authenticated using (public.current_user_is_admin());

drop policy if exists "entries read own gang or admin" on public.gang_entries;
create policy "entries read own gang or admin" on public.gang_entries
for select to authenticated
using (public.current_user_is_admin() or gang_id = public.current_user_gang_id());

drop policy if exists "entries insert own gang or admin" on public.gang_entries;
create policy "entries insert own gang or admin" on public.gang_entries
for insert to authenticated
with check (
  created_by = (select auth.uid()) and
  (public.current_user_is_admin() or gang_id = public.current_user_gang_id())
);

drop policy if exists "entries update own gang or admin" on public.gang_entries;
create policy "entries update own gang or admin" on public.gang_entries
for update to authenticated
using (public.current_user_is_admin() or gang_id = public.current_user_gang_id())
with check (public.current_user_is_admin() or gang_id = public.current_user_gang_id());

drop policy if exists "entries delete own gang or admin" on public.gang_entries;
create policy "entries delete own gang or admin" on public.gang_entries
for delete to authenticated
using (public.current_user_is_admin() or gang_id = public.current_user_gang_id());

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.gangs to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.gang_entries to authenticated;

-- After creating users in Supabase Auth and adding gangs, assign profiles:
-- Admin: update public.profiles set role='admin', gang_id=null where user_id='AUTH-USER-UUID';
-- Gang:  update public.profiles set role='gang', gang_id='GANG-UUID' where user_id='AUTH-USER-UUID';
-- IMPORTANT: do profile assignments only from Supabase SQL Editor as project owner.
