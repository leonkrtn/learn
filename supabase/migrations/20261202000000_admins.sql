-- The admins are the accounts with these email addresses (replaces the single address in 20261030000000).
create or replace function public.is_admin() returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.users u
    where u.id = (select auth.uid()) and lower(u.email) in ('claude@wa-profis.de', 'leonkirsten@gmx.net')
  );
$$;
grant execute on function public.is_admin() to authenticated;
