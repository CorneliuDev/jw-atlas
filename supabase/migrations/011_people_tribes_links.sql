-- supabase/migrations/011_people_tribes_links.sql
-- Run manually in the Supabase SQL Editor.
-- Idempotently ensures join tables referenced by the app exist with RLS & grants.

create table if not exists public.person_places (
  person_id uuid not null references public.people(id) on delete cascade,
  place_id uuid not null references public.places(id) on delete cascade,
  primary key (person_id, place_id)
);

create table if not exists public.person_territories (
  person_id uuid not null references public.people(id) on delete cascade,
  territory_id uuid not null references public.territories(id) on delete cascade,
  primary key (person_id, territory_id)
);

create table if not exists public.person_routes (
  person_id uuid not null references public.people(id) on delete cascade,
  route_id uuid not null references public.routes(id) on delete cascade,
  primary key (person_id, route_id)
);

create table if not exists public.tribe_places (
  tribe_id uuid not null references public.tribes(id) on delete cascade,
  place_id uuid not null references public.places(id) on delete cascade,
  primary key (tribe_id, place_id)
);

create table if not exists public.tribe_territories (
  tribe_id uuid not null references public.tribes(id) on delete cascade,
  territory_id uuid not null references public.territories(id) on delete cascade,
  primary key (tribe_id, territory_id)
);

do $$
declare
  t text;
begin
  foreach t in array array[
    'person_places',
    'person_territories',
    'person_routes',
    'tribe_places',
    'tribe_territories'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "Links are publicly readable" on public.%I', t);
    execute format('create policy "Links are publicly readable" on public.%I for select using (true)', t);
    execute format('drop policy if exists "Active users can manage links" on public.%I', t);
    execute format(
      'create policy "Active users can manage links" on public.%I for all to authenticated using (public.current_app_status() = ''active'') with check (public.current_app_status() = ''active'')',
      t
    );
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, delete on public.%I to authenticated', t);
  end loop;
end;
$$;
