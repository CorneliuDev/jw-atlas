-- supabase/migrations/007_role_management_hardening.sql
-- Run manually in the Supabase SQL Editor.

-- Helper: avoids recursive RLS when policies need to ask "is the caller an admin?"
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users
    where id = auth.uid() and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- Admins can update any user row (role/status changes).
drop policy if exists "Admins can update any user" on public.users;
create policy "Admins can update any user"
  on public.users for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Guard: only admins may change role or status, and nobody may change their own role.
-- auth.uid() is null for trusted server-side contexts (SQL editor, service role), which stay allowed.
create or replace function public.enforce_role_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null then
    if new.role is distinct from old.role or new.status is distinct from old.status then
      if not public.is_admin() then
        raise exception 'Only admins can change role or status';
      end if;
    end if;

    if new.role is distinct from old.role and auth.uid() = old.id then
      raise exception 'You cannot change your own role';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_role_status_change on public.users;

create trigger enforce_role_status_change
  before update on public.users
  for each row execute function public.enforce_role_status_change();
