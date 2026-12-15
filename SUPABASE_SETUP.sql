-- Run this complete script in Supabase > SQL Editor.
-- Staff access is controlled by the app_metadata role, not by a public signup form.
create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 90),
  category text not null default 'Other',
  price numeric(10,2) check (price is null or price >= 0),
  description text not null default '',
  image_url text not null,
  image_path text not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;

drop policy if exists "Anyone can view products" on public.products;
create policy "Anyone can view products" on public.products
for select using (true);

drop policy if exists "Staff can add products" on public.products;
create policy "Staff can add products" on public.products
for insert to authenticated
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'staff');

drop policy if exists "Staff can remove products" on public.products;
create policy "Staff can remove products" on public.products
for delete to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'staff');

-- Create a public-read bucket for product photos. Upload and delete are staff-only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 6291456, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 6291456,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "Public can view product photos" on storage.objects;
create policy "Public can view product photos" on storage.objects
for select using (bucket_id = 'product-images');

drop policy if exists "Staff can upload product photos" on storage.objects;
create policy "Staff can upload product photos" on storage.objects
for insert to authenticated
with check (bucket_id = 'product-images' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'staff');

drop policy if exists "Staff can delete product photos" on storage.objects;
create policy "Staff can delete product photos" on storage.objects
for delete to authenticated
using (bucket_id = 'product-images' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'staff');

-- No public customer accounts or public product-management permissions are created.
