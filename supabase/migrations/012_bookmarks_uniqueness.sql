-- supabase/migrations/012_bookmarks_uniqueness.sql
-- Run manually in the Supabase SQL Editor.

create unique index if not exists bookmarks_user_item_collection_idx
  on public.bookmarks (user_id, content_type, content_id, collection_name);

alter table public.bookmarks enable row level security;

drop policy if exists "Users can view own bookmarks" on public.bookmarks;
create policy "Users can view own bookmarks"
  on public.bookmarks for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own bookmarks" on public.bookmarks;
create policy "Users can insert own bookmarks"
  on public.bookmarks for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own bookmarks" on public.bookmarks;
create policy "Users can update own bookmarks"
  on public.bookmarks for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own bookmarks" on public.bookmarks;
create policy "Users can delete own bookmarks"
  on public.bookmarks for delete to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.bookmarks to authenticated;
