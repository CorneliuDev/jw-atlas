-- supabase/migrations/009_ban_and_silence.sql
-- Run manually in the Supabase SQL Editor.

-- Audit log for user status changes (separate from role_change_log).
create table if not exists public.user_status_change_log (
  id uuid primary key default gen_random_uuid(),
  target_user_id uuid not null references public.users(id) on delete cascade,
  changed_by uuid not null references public.users(id) on delete cascade,
  old_status text not null,
  new_status text not null,
  created_at timestamptz not null default now()
);

alter table public.user_status_change_log enable row level security;

drop policy if exists "Admins can view status change log" on public.user_status_change_log;
create policy "Admins can view status change log"
  on public.user_status_change_log for select to authenticated
  using (public.is_admin());

drop policy if exists "Admins can insert status change log" on public.user_status_change_log;
create policy "Admins can insert status change log"
  on public.user_status_change_log for insert to authenticated
  with check (public.is_admin());

grant select, insert on public.user_status_change_log to authenticated;

-- Helper to get caller status without RLS recursion.
create or replace function public.current_app_status()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select status::text
  from public.users
  where id = auth.uid();
$$;

grant execute on function public.current_app_status() to anon, authenticated;

-- Reject inserts/updates on content tables when caller is silenced or banned.
create or replace function public.block_inactive_writers()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if public.current_app_status() is distinct from 'active' then
    raise exception 'Your account is not active and cannot create or edit content.';
  end if;

  return new;
end;
$$;

grant execute on function public.block_inactive_writers() to authenticated;

-- Reject inserts/updates on comments/bookmarks/share_links when caller is banned.
-- Silenced users are still allowed to comment and bookmark.
create or replace function public.block_banned_writers()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if public.current_app_status() = 'banned' then
    raise exception 'Your account is banned.';
  end if;

  return new;
end;
$$;

grant execute on function public.block_banned_writers() to authenticated;

-- Attach block_inactive_writers to content tables that exist.
do $$
declare
  t text;
begin
  foreach t in array array['places', 'notes', 'territories', 'routes', 'people', 'tribes'] loop
    if exists (
      select 1 from information_schema.tables
      where table_schema = 'public' and table_name = t
    ) then
      execute format('drop trigger if exists block_inactive_writers_%I on public.%I', t, t);
      execute format(
        'create trigger block_inactive_writers_%I before insert or update on public.%I for each row execute function public.block_inactive_writers()',
        t, t
      );
    end if;
  end loop;
end;
$$;

-- Attach block_banned_writers to comments and bookmarks if they exist.
do $$
declare
  t text;
begin
  foreach t in array array['comments', 'bookmarks'] loop
    if exists (
      select 1 from information_schema.tables
      where table_schema = 'public' and table_name = t
    ) then
      execute format('drop trigger if exists block_banned_writers_%I on public.%I', t, t);
      execute format(
        'create trigger block_banned_writers_%I before insert or update on public.%I for each row execute function public.block_banned_writers()',
        t, t
      );
    end if;
  end loop;
end;
$$;
