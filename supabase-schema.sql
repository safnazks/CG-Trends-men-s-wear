-- Run this in Supabase SQL Editor.
-- Public visitors can read collections. Only explicitly listed staff can write.
create table if not exists public.staff_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Other',
  price numeric(10,2),
  description text,
  image_url text not null,
  storage_path text not null,
  created_at timestamptz not null default now()
);
alter table public.staff_members enable row level security;
alter table public.collections enable row level security;

create or replace function public.is_cg_trends_staff()
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.staff_members where user_id = auth.uid()); $$;

drop policy if exists "Staff can read own staff record" on public.staff_members;
create policy "Staff can read own staff record" on public.staff_members
for select to authenticated using (user_id = auth.uid());

drop policy if exists "Anyone can view collections" on public.collections;
create policy "Anyone can view collections" on public.collections
for select to anon, authenticated using (true);

drop policy if exists "Staff can insert collections" on public.collections;
create policy "Staff can insert collections" on public.collections
for insert to authenticated with check (public.is_cg_trends_staff());

drop policy if exists "Staff can update collections" on public.collections;
create policy "Staff can update collections" on public.collections
for update to authenticated using (public.is_cg_trends_staff()) with check (public.is_cg_trends_staff());

drop policy if exists "Staff can delete collections" on public.collections;
create policy "Staff can delete collections" on public.collections
for delete to authenticated using (public.is_cg_trends_staff());

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('collections','collections',true,8388608,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=8388608,allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists "Public can view collection images" on storage.objects;
create policy "Public can view collection images" on storage.objects
for select to anon, authenticated using (bucket_id='collections');

drop policy if exists "Staff can upload collection images" on storage.objects;
create policy "Staff can upload collection images" on storage.objects
for insert to authenticated with check (bucket_id='collections' and public.is_cg_trends_staff());

drop policy if exists "Staff can update collection images" on storage.objects;
create policy "Staff can update collection images" on storage.objects
for update to authenticated using (bucket_id='collections' and public.is_cg_trends_staff())
with check (bucket_id='collections' and public.is_cg_trends_staff());

drop policy if exists "Staff can delete collection images" on storage.objects;
create policy "Staff can delete collection images" on storage.objects
for delete to authenticated using (bucket_id='collections' and public.is_cg_trends_staff());

-- After creating a staff user in Supabase Authentication > Users,
-- add their auth user UUID here (replace the UUID):
-- insert into public.staff_members(user_id) values ('PASTE-AUTH-USER-UUID-HERE');
