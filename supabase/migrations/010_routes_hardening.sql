-- supabase/migrations/010_routes_hardening.sql
-- Run manually in the Supabase SQL Editor.
-- Brings routes and route_waypoints under version control idempotently.

create table if not exists public.routes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  scripture_reference text,
  date_sort_start integer,
  date_sort_end integer,
  status content_status not null default 'pending',
  visibility text not null default 'public',
  created_by uuid not null references public.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.route_waypoints (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes(id) on delete cascade,
  latitude double precision not null,
  longitude double precision not null,
  sequence_order integer not null,
  date_display text,
  date_sort_value integer
);

create index if not exists routes_date_range_idx
  on public.routes (date_sort_start, date_sort_end);

create index if not exists route_waypoints_route_order_idx
  on public.route_waypoints (route_id, sequence_order);

alter table public.routes enable row level security;
alter table public.route_waypoints enable row level security;

drop policy if exists "Approved routes are viewable by everyone" on public.routes;
create policy "Approved routes are viewable by everyone"
  on public.routes for select
  using (status = 'approved');

drop policy if exists "Users can view their own routes" on public.routes;
create policy "Users can view their own routes"
  on public.routes for select
  using (auth.uid() = created_by);

drop policy if exists "Admins can view all routes" on public.routes;
create policy "Admins can view all routes"
  on public.routes for select
  using (public.is_admin());

drop policy if exists "Active users can create routes" on public.routes;
create policy "Active users can create routes"
  on public.routes for insert to authenticated
  with check (auth.uid() = created_by and public.current_app_status() = 'active');

drop policy if exists "Creators and admins can update routes" on public.routes;
create policy "Creators and admins can update routes"
  on public.routes for update to authenticated
  using (auth.uid() = created_by or public.is_admin());

drop policy if exists "Waypoints readable with visible route" on public.route_waypoints;
create policy "Waypoints readable with visible route"
  on public.route_waypoints for select
  using (
    exists (
      select 1 from public.routes r
      where r.id = route_waypoints.route_id
        and (r.status = 'approved' or r.created_by = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "Route owners and admins manage waypoints" on public.route_waypoints;
create policy "Route owners and admins manage waypoints"
  on public.route_waypoints for all to authenticated
  using (
    exists (
      select 1 from public.routes r
      where r.id = route_waypoints.route_id
        and (r.created_by = auth.uid() or public.is_admin())
    )
  )
  with check (
    exists (
      select 1 from public.routes r
      where r.id = route_waypoints.route_id
        and (r.created_by = auth.uid() or public.is_admin())
    )
  );

grant select on public.routes to anon, authenticated;
grant insert, update on public.routes to authenticated;
grant select on public.route_waypoints to anon, authenticated;
grant insert, update, delete on public.route_waypoints to authenticated;

drop trigger if exists enforce_routes_status on public.routes;
create trigger enforce_routes_status
  before insert on public.routes
  for each row execute function public.enforce_content_status();

drop trigger if exists enforce_routes_status_on_update on public.routes;
create trigger enforce_routes_status_on_update
  before update on public.routes
  for each row execute function public.enforce_content_status_on_update();

drop trigger if exists block_inactive_writers_routes on public.routes;
create trigger block_inactive_writers_routes
  before insert or update on public.routes
  for each row execute function public.block_inactive_writers();
