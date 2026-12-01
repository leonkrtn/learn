-- Moderators correct the explanations of question types. The explanations stay in code (subjects/<slug>/explain);
-- an override replaces one section of one type's explanation for everyone while it is active. The admin names the
-- moderators and turns overrides off and on; a moderator cannot turn one back on. Every signed-in user can report a
-- mistake in an explanation, and moderators work through the reports.

-- ---------- roles ----------
create table if not exists public.moderators (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.moderators enable row level security;
drop policy if exists "read own or admin" on public.moderators;
create policy "read own or admin" on public.moderators for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "admin inserts" on public.moderators;
create policy "admin inserts" on public.moderators for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "admin deletes" on public.moderators;
create policy "admin deletes" on public.moderators for delete to authenticated using ((select public.is_admin()));

-- The admin counts as a moderator.
create or replace function public.is_moderator() returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin() or exists (select 1 from public.moderators m where m.user_id = (select auth.uid()));
$$;
grant execute on function public.is_moderator() to authenticated;

-- 'admin', 'moderator' or 'user'.
create or replace function public.my_role() returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.is_admin() then 'admin'
              when exists (select 1 from public.moderators m where m.user_id = (select auth.uid())) then 'moderator'
              else 'user' end;
$$;
grant execute on function public.my_role() to authenticated;

-- Moderators with their email address and display name; only the admin may list them.
create or replace function public.moderator_list() returns table (user_id uuid, email text, display_name text, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'Only the admin can list the moderators' using errcode = '42501'; end if;
  return query
    select m.user_id, u.email::text, p.display_name, m.created_at
    from public.moderators m
    join auth.users u on u.id = m.user_id
    left join public.profiles p on p.user_id = m.user_id
    order by m.created_at;
end $$;
grant execute on function public.moderator_list() to authenticated;

-- Makes the account with this email address a moderator.
create or replace function public.grant_moderator(p_email text) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  if not public.is_admin() then raise exception 'Only the admin can name moderators' using errcode = '42501'; end if;
  select u.id into v_user from auth.users u where lower(u.email) = lower(trim(p_email));
  if v_user is null then raise exception 'There is no account with the email address %', trim(p_email) using errcode = 'P0002'; end if;
  insert into public.moderators (user_id) values (v_user) on conflict (user_id) do nothing;
  return v_user;
end $$;
grant execute on function public.grant_moderator(text) to authenticated;

create or replace function public.revoke_moderator(p_user uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Only the admin can remove moderators' using errcode = '42501'; end if;
  delete from public.moderators where user_id = p_user;
end $$;
grant execute on function public.revoke_moderator(uuid) to authenticated;

-- ---------- explanation overrides ----------
-- type_key is the type that owns the explanation in code (references such as 'PS2.rating' -> 'L2.riskyDebt' resolved).
create table if not exists public.explain_overrides (
  subject_slug text not null references public.subjects (slug) on delete cascade,
  type_key text not null check (char_length(type_key) between 1 and 80),
  section text not null check (section in ('task', 'idea', 'steps', 'example', 'solution', 'answer', 'pitfalls')),
  body text not null check (char_length(btrim(body)) between 1 and 20000),
  active boolean not null default true,
  updated_by uuid references auth.users (id) on delete set null default auth.uid(),
  updated_at timestamptz not null default now(),
  primary key (subject_slug, type_key, section)
);

alter table public.explain_overrides enable row level security;
drop policy if exists "read active or moderate" on public.explain_overrides;
create policy "read active or moderate" on public.explain_overrides for select to authenticated
  using (active or (select public.is_moderator()));
drop policy if exists "moderators insert" on public.explain_overrides;
create policy "moderators insert" on public.explain_overrides for insert to authenticated with check ((select public.is_moderator()));
drop policy if exists "moderators update" on public.explain_overrides;
create policy "moderators update" on public.explain_overrides for update to authenticated
  using ((select public.is_moderator())) with check ((select public.is_moderator()));
-- A moderator may reset an active override to the code version; one the admin turned off stays until the admin decides.
drop policy if exists "moderators delete" on public.explain_overrides;
create policy "moderators delete" on public.explain_overrides for delete to authenticated
  using ((select public.is_admin()) or (active and (select public.is_moderator())));

-- Stamps the editor; only the admin switches an override on or off, and a new override from a moderator starts active.
create or replace function public.explain_override_stamp() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_admin() then new.active := true; end if;
  elsif new.active is distinct from old.active and not public.is_admin() then
    raise exception 'Only the admin can turn an explanation override on or off' using errcode = '42501';
  end if;
  if tg_op = 'INSERT' or new.body is distinct from old.body then
    new.updated_by := (select auth.uid());
    new.updated_at := now();
  else
    new.updated_by := old.updated_by;
    new.updated_at := old.updated_at;
  end if;
  return new;
end $$;

drop trigger if exists explain_override_stamp on public.explain_overrides;
create trigger explain_override_stamp before insert or update on public.explain_overrides
  for each row execute function public.explain_override_stamp();

-- ---------- reports ----------
-- section is a section of the explanation, 'calc' for the calculation with the question's numbers, or null for the
-- explanation as a whole. question is the question as plain text, so the moderator sees what the user saw.
create table if not exists public.explain_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null default auth.uid(),
  subject_slug text not null references public.subjects (slug) on delete cascade,
  type_key text not null check (char_length(type_key) between 1 and 80),
  section text check (section in ('task', 'idea', 'steps', 'example', 'solution', 'answer', 'pitfalls', 'calc')),
  message text not null check (char_length(btrim(message)) between 3 and 2000),
  question text check (char_length(question) <= 4000),
  status text not null default 'open' check (status in ('open', 'fixed', 'dismissed')),
  handled_by uuid references auth.users (id) on delete set null,
  handled_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists explain_reports_open on public.explain_reports (status, created_at desc);

alter table public.explain_reports enable row level security;
drop policy if exists "report as yourself" on public.explain_reports;
create policy "report as yourself" on public.explain_reports for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'open' and handled_by is null);
drop policy if exists "read own or moderate" on public.explain_reports;
create policy "read own or moderate" on public.explain_reports for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_moderator()));
drop policy if exists "moderators handle" on public.explain_reports;
create policy "moderators handle" on public.explain_reports for update to authenticated
  using ((select public.is_moderator())) with check ((select public.is_moderator()));
drop policy if exists "admin deletes" on public.explain_reports;
create policy "admin deletes" on public.explain_reports for delete to authenticated using ((select public.is_admin()));

-- Moderators change only the status; who handled it and when is stamped here.
create or replace function public.explain_report_stamp() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.id := old.id; new.user_id := old.user_id; new.subject_slug := old.subject_slug; new.type_key := old.type_key;
  new.section := old.section; new.message := old.message; new.question := old.question; new.created_at := old.created_at;
  if new.status is distinct from old.status then
    new.handled_by := case when new.status = 'open' then null else (select auth.uid()) end;
    new.handled_at := case when new.status = 'open' then null else now() end;
  else
    new.handled_by := old.handled_by; new.handled_at := old.handled_at;
  end if;
  return new;
end $$;

drop trigger if exists explain_report_stamp on public.explain_reports;
create trigger explain_report_stamp before update on public.explain_reports
  for each row execute function public.explain_report_stamp();
