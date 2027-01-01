-- supabase/migrations/008_security_hardening.sql
-- Run manually in the Supabase SQL Editor.
-- HIGH RISK: tightens column-level SELECT grants on public.users.
-- After running, test: login, session refresh, comments author names,
-- /admin/users, and /dashboard user management.

-- ============================================================
-- 1a) Restrict public.users SELECT so `email` is not publicly readable
-- ============================================================
revoke select on public.users from anon, authenticated;
grant select (id, display_name, role, status, created_at) on public.users to anon, authenticated;

-- Admins can list all users including email via a security-definer RPC.
create or replace function public.admin_list_users()
returns table (
  id uuid,
  email text,
  display_name text,
  role text,
  status text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Not authorized';
  end if;

  return query
  select
    u.id,
    u.email::text,
    u.display_name::text,
    u.role::text,
    u.status::text,
    u.created_at
  from public.users u
  order by u.created_at desc;
end;
$$;

grant execute on function public.admin_list_users() to authenticated;

-- ============================================================
-- 1c) Prevent self-approval on UPDATE for content tables
-- ============================================================
create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role::text
  from public.users
  where id = auth.uid();
$$;

grant execute on function public.current_app_role() to anon, authenticated;

create or replace function public.enforce_content_status_on_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  -- Trusted server contexts (SQL editor, service role) bypass guard.
  if auth.uid() is null then
    return new;
  end if;

  -- Admins can do anything.
  if public.is_admin() then
    return new;
  end if;

  -- Non-admins cannot reassign ownership.
  if new.created_by is distinct from old.created_by then
    raise exception 'Cannot change created_by';
  end if;

  v_role := public.current_app_role();

  -- Contributors may keep or set approved.
  if v_role = 'contributor' then
    return new;
  end if;

  -- Regular users:
  -- - Never set status to 'approved'.
  -- - Editing an approved row forces it back to 'pending'.
  -- - Resubmitting a rejected row as 'pending' is allowed.
  if new.status::text = 'approved' and old.status::text is distinct from 'approved' then
    new.status := 'pending';
  elsif old.status::text = 'approved' then
    new.status := 'pending';
  end if;

  return new;
end;
$$;

grant execute on function public.enforce_content_status_on_update() to authenticated;

-- Attach BEFORE UPDATE trigger to all content tables that have status + created_by.
do $$
declare
  t text;
begin
  foreach t in array array['places', 'notes', 'territories', 'routes', 'people', 'tribes'] loop
    if exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = t and column_name = 'status'
    ) and exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = t and column_name = 'created_by'
    ) then
      execute format('drop trigger if exists enforce_%I_status_on_update on public.%I', t, t);
      execute format(
        'create trigger enforce_%I_status_on_update before update on public.%I for each row execute function public.enforce_content_status_on_update()',
        t, t
      );
    end if;
  end loop;
end;
$$;
