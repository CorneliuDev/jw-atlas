-- supabase/migrations/013_share_links.sql
-- Run manually in the Supabase SQL Editor.

create table if not exists public.share_links (
  id uuid primary key default gen_random_uuid(),
  token text unique not null,
  kind text not null check (kind in ('item', 'collection')),
  content_type text null,
  content_id uuid null,
  collection_name text null,
  created_by uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  revoked_at timestamptz null
);

alter table public.share_links enable row level security;

drop policy if exists "Owners can view own share links" on public.share_links;
create policy "Owners can view own share links"
  on public.share_links for select to authenticated
  using (auth.uid() = created_by or public.is_admin());

drop policy if exists "Owners can create share links" on public.share_links;
create policy "Owners can create share links"
  on public.share_links for insert to authenticated
  with check (auth.uid() = created_by);

drop policy if exists "Owners and admins can revoke share links" on public.share_links;
create policy "Owners and admins can revoke share links"
  on public.share_links for update to authenticated
  using (auth.uid() = created_by or public.is_admin())
  with check (auth.uid() = created_by or public.is_admin());

-- No direct access for anon; public reads go through get_shared_content().
revoke all on public.share_links from anon;
grant select, insert, update on public.share_links to authenticated;

drop trigger if exists block_banned_writers_share_links on public.share_links;
create trigger block_banned_writers_share_links
  before insert or update on public.share_links
  for each row execute function public.block_banned_writers();

-- Public read RPC for /s/[token]. Returns ONLY safe public approved fields.
create or replace function public.get_shared_content(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_link public.share_links%rowtype;
  v_item jsonb;
  v_items jsonb := '[]'::jsonb;
  v_pending_count integer := 0;
  v_bm record;
begin
  select * into v_link
  from public.share_links
  where token = p_token
    and revoked_at is null
  limit 1;

  if not found then
    return null;
  end if;

  if v_link.kind = 'item' then
    if v_link.content_type = 'place' then
      select jsonb_build_object(
        'content_type', 'place',
        'id', p.id,
        'title', p.name,
        'description', p.description,
        'scripture_reference', p.scripture_reference,
        'source_reference', p.source_reference,
        'source_url', p.source_url,
        'latitude', p.latitude,
        'longitude', p.longitude
      ) into v_item
      from public.places p
      where p.id = v_link.content_id and p.status = 'approved';
    elsif v_link.content_type = 'note' then
      select jsonb_build_object(
        'content_type', 'note',
        'id', n.id,
        'title', n.title,
        'description', n.body,
        'date_display', n.date_display
      ) into v_item
      from public.notes n
      where n.id = v_link.content_id and n.status = 'approved';
    elsif v_link.content_type = 'territory' then
      select jsonb_build_object(
        'content_type', 'territory',
        'id', t.id,
        'title', t.name,
        'description', t.description,
        'source_reference', t.source_reference,
        'source_url', t.source_url
      ) into v_item
      from public.territories t
      where t.id = v_link.content_id and t.status = 'approved';
    elsif v_link.content_type = 'route' then
      select jsonb_build_object(
        'content_type', 'route',
        'id', r.id,
        'title', r.name,
        'description', r.description,
        'scripture_reference', r.scripture_reference
      ) into v_item
      from public.routes r
      where r.id = v_link.content_id and r.status = 'approved';
    elsif v_link.content_type = 'person' then
      select jsonb_build_object(
        'content_type', 'person',
        'id', pe.id,
        'title', pe.name,
        'description', pe.description,
        'scripture_reference', pe.scripture_reference
      ) into v_item
      from public.people pe
      where pe.id = v_link.content_id and pe.status = 'approved';
    elsif v_link.content_type = 'tribe' then
      select jsonb_build_object(
        'content_type', 'tribe',
        'id', tr.id,
        'title', tr.name,
        'description', tr.description
      ) into v_item
      from public.tribes tr
      where tr.id = v_link.content_id and tr.status = 'approved';
    end if;

    if v_item is null then
      return null;
    end if;

    return jsonb_build_object(
      'kind', 'item',
      'item', v_item
    );
  end if;

  -- kind = 'collection'
  for v_bm in
    select content_type, content_id
    from public.bookmarks
    where user_id = v_link.created_by
      and collection_name = v_link.collection_name
    order by created_at asc
  loop
    v_item := null;
    if v_bm.content_type = 'place' then
      select jsonb_build_object(
        'content_type', 'place', 'id', p.id, 'title', p.name,
        'description', p.description, 'latitude', p.latitude, 'longitude', p.longitude
      ) into v_item
      from public.places p where p.id = v_bm.content_id and p.status = 'approved';
    elsif v_bm.content_type = 'note' then
      select jsonb_build_object(
        'content_type', 'note', 'id', n.id, 'title', n.title,
        'description', n.body, 'date_display', n.date_display
      ) into v_item
      from public.notes n where n.id = v_bm.content_id and n.status = 'approved';
    elsif v_bm.content_type = 'territory' then
      select jsonb_build_object(
        'content_type', 'territory', 'id', t.id, 'title', t.name, 'description', t.description
      ) into v_item
      from public.territories t where t.id = v_bm.content_id and t.status = 'approved';
    elsif v_bm.content_type = 'route' then
      select jsonb_build_object(
        'content_type', 'route', 'id', r.id, 'title', r.name, 'description', r.description
      ) into v_item
      from public.routes r where r.id = v_bm.content_id and r.status = 'approved';
    elsif v_bm.content_type = 'person' then
      select jsonb_build_object(
        'content_type', 'person', 'id', pe.id, 'title', pe.name, 'description', pe.description
      ) into v_item
      from public.people pe where pe.id = v_bm.content_id and pe.status = 'approved';
    elsif v_bm.content_type = 'tribe' then
      select jsonb_build_object(
        'content_type', 'tribe', 'id', tr.id, 'title', tr.name, 'description', tr.description
      ) into v_item
      from public.tribes tr where tr.id = v_bm.content_id and tr.status = 'approved';
    end if;

    if v_item is not null then
      v_items := v_items || jsonb_build_array(v_item);
    else
      v_pending_count := v_pending_count + 1;
    end if;
  end loop;

  return jsonb_build_object(
    'kind', 'collection',
    'collection_name', v_link.collection_name,
    'items', v_items,
    'unavailable_count', v_pending_count
  );
end;
$$;

grant execute on function public.get_shared_content(text) to anon, authenticated;
