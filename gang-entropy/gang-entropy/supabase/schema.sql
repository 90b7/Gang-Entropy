-- =====================================================================
-- Gang Entropy — قاعدة البيانات الكاملة (آمنة لإعادة التشغيل أكثر من مرة)
-- شغّله في: Supabase Dashboard > SQL Editor > New query > Run
-- لا تضع مفتاح service_role في الواجهة أو GitHub أبداً.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1) gangs
-- ---------------------------------------------------------------------
create table if not exists public.gangs (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  created_at timestamptz not null default now()
);

alter table public.gangs
  add column if not exists logo_url    text,
  add column if not exists color       text not null default '#c69b45',
  add column if not exists leader_name text,
  add column if not exists status      text not null default 'active',
  add column if not exists updated_at  timestamptz not null default now();

alter table public.gangs drop constraint if exists gangs_status_check;
alter table public.gangs add  constraint gangs_status_check check (status in ('active','suspended'));
alter table public.gangs drop constraint if exists gangs_color_check;
alter table public.gangs add  constraint gangs_color_check check (color ~ '^#[0-9a-fA-F]{6}$');
alter table public.gangs drop constraint if exists gangs_name_check;
alter table public.gangs add  constraint gangs_name_check check (char_length(btrim(name)) between 1 and 80);

-- ---------------------------------------------------------------------
-- 2) profiles  (مرتبط بـ Supabase Auth)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  role       text not null default 'gang' check (role in ('admin','gang')),
  gang_id    uuid references public.gangs(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists username text;

-- الإصلاح: القيد القديم كان يمنع إنشاء أي مستخدم جديد (role=gang مع gang_id فارغ)
-- القيد الجديد: الأدمن بلا عصابة. حساب gang بلا عصابة = "معلّق" ولا يرى شيئاً.
alter table public.profiles drop constraint if exists profile_role_assignment;
alter table public.profiles add  constraint profile_role_assignment check (role <> 'admin' or gang_id is null);
alter table public.profiles drop constraint if exists profiles_username_check;
alter table public.profiles add  constraint profiles_username_check check (username is null or username ~ '^[a-z0-9_.-]{3,32}$');
create unique index if not exists profiles_username_key on public.profiles (username);
create index if not exists profiles_gang_id_idx on public.profiles (gang_id);

-- ---------------------------------------------------------------------
-- 3) gang_entries
-- ---------------------------------------------------------------------
create table if not exists public.gang_entries (
  id         uuid primary key default gen_random_uuid(),
  gang_id    uuid not null references public.gangs(id) on delete cascade,
  created_by uuid not null default auth.uid() references auth.users(id),
  title      text not null,
  details    text not null default '',
  status     text not null default 'new',
  created_at timestamptz not null default now()
);

alter table public.gang_entries
  add column if not exists entry_type  text not null default 'عام',
  add column if not exists member_name text,
  add column if not exists updated_at  timestamptz not null default now();

alter table public.gang_entries drop constraint if exists gang_entries_title_check;
alter table public.gang_entries add  constraint gang_entries_title_check check (char_length(btrim(title)) between 1 and 200);
create index if not exists gang_entries_gang_created_idx on public.gang_entries (gang_id, created_at desc);

-- ---------------------------------------------------------------------
-- 4) activity_logs  (سجل عمليات لا يُعدَّل ولا يُحذف من الواجهة)
-- gang_id بدون مفتاح أجنبي عمداً حتى يبقى السجل بعد حذف العصابة.
-- ---------------------------------------------------------------------
create table if not exists public.activity_logs (
  id         bigint generated always as identity primary key,
  user_id    uuid references auth.users(id) on delete set null,
  action     text not null,
  details    jsonb not null default '{}'::jsonb,
  gang_id    uuid,
  created_at timestamptz not null default now()
);
create index if not exists activity_logs_gang_created_idx on public.activity_logs (gang_id, created_at desc);

-- ---------------------------------------------------------------------
-- 5) دوال مساعدة للصلاحيات
-- ---------------------------------------------------------------------
create or replace function public.current_user_is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.user_id = (select auth.uid()) and p.role = 'admin'
  );
$$;

-- عصابة المستخدم أياً كانت حالتها (لعرض بياناتها له)
create or replace function public.current_user_own_gang_id()
returns uuid language sql stable security definer set search_path = ''
as $$
  select p.gang_id from public.profiles p
  where p.user_id = (select auth.uid()) and p.role = 'gang'
$$;

-- عصابة المستخدم فقط إذا كانت مفعّلة (تُستخدم في صلاحيات السجلات)
create or replace function public.current_user_gang_id()
returns uuid language sql stable security definer set search_path = ''
as $$
  select p.gang_id
  from public.profiles p
  join public.gangs g on g.id = p.gang_id
  where p.user_id = (select auth.uid()) and p.role = 'gang' and g.status = 'active'
$$;

-- ---------------------------------------------------------------------
-- 6) إنشاء profile تلقائياً عند إنشاء مستخدم في Auth
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_username text;
begin
  v_username := lower(regexp_replace(split_part(coalesce(new.email, ''), '@', 1), '[^a-zA-Z0-9_.-]', '', 'g'));
  if v_username !~ '^[a-z0-9_.-]{3,32}$' then v_username := null; end if;

  insert into public.profiles(user_id, role, gang_id, username)
  values (new.id, 'gang', null, v_username)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------
-- 7) Triggers لحماية gang_entries
--    * gang_id يُحدَّد تلقائياً من حساب المستخدم (العصابة لا تستطيع اختيار غيره)
--    * created_by لا يُزوَّر، و gang_id لا يتغيّر على غير الأدمن
-- ---------------------------------------------------------------------
create or replace function public.gang_entries_before_write()
returns trigger language plpgsql set search_path = ''
as $$
declare
  v_uid  uuid := (select auth.uid());
  v_gang uuid;
begin
  if tg_op = 'INSERT' then
    if v_uid is not null then
      new.created_by := v_uid;
      if not public.current_user_is_admin() then
        v_gang := public.current_user_gang_id();
        if v_gang is null then
          raise exception 'لا توجد عصابة مفعّلة مرتبطة بهذا الحساب' using errcode = '42501';
        end if;
        new.gang_id := v_gang;
      end if;
    end if;
  elsif tg_op = 'UPDATE' then
    new.id         := old.id;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    if v_uid is not null and not public.current_user_is_admin() then
      new.gang_id := old.gang_id;
    end if;
    new.updated_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists gang_entries_before_write on public.gang_entries;
create trigger gang_entries_before_write
before insert or update on public.gang_entries
for each row execute function public.gang_entries_before_write();

create or replace function public.touch_gangs_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists gangs_touch_updated_at on public.gangs;
create trigger gangs_touch_updated_at
before update on public.gangs
for each row execute function public.touch_gangs_updated_at();

-- ---------------------------------------------------------------------
-- 8) تسجيل العمليات تلقائياً في activity_logs
--    (العمليات التي تتم من SQL Editor أو Edge Function لا تُسجَّل هنا؛
--     الـ Edge Function تسجّل عملياتها بنفسها)
-- ---------------------------------------------------------------------
create or replace function public.log_entry_activity()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  r public.gang_entries;
begin
  if v_uid is null then return null; end if;
  if tg_op = 'DELETE' then r := old; else r := new; end if;
  insert into public.activity_logs(user_id, action, details, gang_id)
  values (v_uid, 'entry.' || lower(tg_op), jsonb_build_object('entry_id', r.id, 'title', r.title), r.gang_id);
  return null;
end;
$$;

drop trigger if exists gang_entries_log on public.gang_entries;
create trigger gang_entries_log
after insert or update or delete on public.gang_entries
for each row execute function public.log_entry_activity();

create or replace function public.log_gang_activity()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then return null; end if;
  if tg_op = 'INSERT' then
    insert into public.activity_logs(user_id, action, details, gang_id)
    values (v_uid, 'gang.insert', jsonb_build_object('name', new.name), new.id);
  elsif tg_op = 'UPDATE' then
    insert into public.activity_logs(user_id, action, details, gang_id)
    values (v_uid, 'gang.update',
            jsonb_build_object('name', new.name, 'status', new.status, 'previous_name', old.name, 'previous_status', old.status),
            new.id);
  else
    insert into public.activity_logs(user_id, action, details, gang_id)
    values (v_uid, 'gang.delete', jsonb_build_object('name', old.name), old.id);
  end if;
  return null;
end;
$$;

drop trigger if exists gangs_log on public.gangs;
create trigger gangs_log
after insert or update or delete on public.gangs
for each row execute function public.log_gang_activity();

-- ---------------------------------------------------------------------
-- 9) Row Level Security
-- ---------------------------------------------------------------------
alter table public.gangs         enable row level security;
alter table public.profiles      enable row level security;
alter table public.gang_entries  enable row level security;
alter table public.activity_logs enable row level security;

-- profiles: قراءة فقط (الذات أو الأدمن). لا insert/update/delete من الواجهة إطلاقاً،
-- فلا يستطيع أي مستخدم تغيير role أو gang_id بنفسه.
drop policy if exists "profiles read self or admin" on public.profiles;
create policy "profiles read self or admin" on public.profiles
for select to authenticated
using (user_id = (select auth.uid()) or public.current_user_is_admin());

-- gangs: الأدمن يرى الكل، والعصابة ترى عصابتها فقط (تغيير: كانت القراءة مفتوحة لكل المسجّلين)
drop policy if exists "gangs read authenticated" on public.gangs;
drop policy if exists "gangs read own or admin" on public.gangs;
create policy "gangs read own or admin" on public.gangs
for select to authenticated
using (public.current_user_is_admin() or id = public.current_user_own_gang_id());

drop policy if exists "gangs admin insert" on public.gangs;
create policy "gangs admin insert" on public.gangs
for insert to authenticated with check (public.current_user_is_admin());

drop policy if exists "gangs admin update" on public.gangs;
create policy "gangs admin update" on public.gangs
for update to authenticated
using (public.current_user_is_admin()) with check (public.current_user_is_admin());

drop policy if exists "gangs admin delete" on public.gangs;
create policy "gangs admin delete" on public.gangs
for delete to authenticated using (public.current_user_is_admin());

-- gang_entries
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

-- activity_logs: قراءة فقط. الكتابة تتم من Triggers و Edge Function فقط.
drop policy if exists "logs read own gang or admin" on public.activity_logs;
create policy "logs read own gang or admin" on public.activity_logs
for select to authenticated
using (public.current_user_is_admin() or gang_id = public.current_user_gang_id());

-- ---------------------------------------------------------------------
-- 10) الأذونات (GRANT) — الحد الأدنى
-- ---------------------------------------------------------------------
revoke all on public.gangs, public.profiles, public.gang_entries, public.activity_logs from anon;
revoke all on public.gangs, public.profiles, public.gang_entries, public.activity_logs from authenticated;

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.gangs        to authenticated;
grant select                         on public.profiles     to authenticated;
grant select, insert, update, delete on public.gang_entries to authenticated;
grant select                         on public.activity_logs to authenticated;

revoke execute on function public.handle_new_user()           from public, anon, authenticated;
revoke execute on function public.gang_entries_before_write() from public, anon, authenticated;
revoke execute on function public.touch_gangs_updated_at()    from public, anon, authenticated;
revoke execute on function public.log_entry_activity()        from public, anon, authenticated;
revoke execute on function public.log_gang_activity()         from public, anon, authenticated;

revoke execute on function public.current_user_is_admin()       from public, anon;
revoke execute on function public.current_user_own_gang_id()    from public, anon;
revoke execute on function public.current_user_gang_id()        from public, anon;
grant  execute on function public.current_user_is_admin()       to authenticated;
grant  execute on function public.current_user_own_gang_id()    to authenticated;
grant  execute on function public.current_user_gang_id()        to authenticated;

-- ---------------------------------------------------------------------
-- 11) تخزين شعارات العصابات (الرفع للأدمن فقط، القراءة عامة عبر الرابط)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gang-logos', 'gang-logos', true, 2097152, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "gang logos admin select" on storage.objects;
create policy "gang logos admin select" on storage.objects
for select to authenticated
using (bucket_id = 'gang-logos' and public.current_user_is_admin());

drop policy if exists "gang logos admin insert" on storage.objects;
create policy "gang logos admin insert" on storage.objects
for insert to authenticated
with check (bucket_id = 'gang-logos' and public.current_user_is_admin());

drop policy if exists "gang logos admin update" on storage.objects;
create policy "gang logos admin update" on storage.objects
for update to authenticated
using (bucket_id = 'gang-logos' and public.current_user_is_admin())
with check (bucket_id = 'gang-logos' and public.current_user_is_admin());

drop policy if exists "gang logos admin delete" on storage.objects;
create policy "gang logos admin delete" on storage.objects
for delete to authenticated
using (bucket_id = 'gang-logos' and public.current_user_is_admin());

-- انتهى. الخطوة التالية: supabase/create_admin.sql
