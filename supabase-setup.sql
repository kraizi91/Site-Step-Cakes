-- Step Cakes: выполнить в Supabase SQL Editor.
-- После выполнения пригласите СВОЙ email через Authentication -> Users -> Invite user.
-- Затем добавьте UUID своего пользователя в admin_users (инструкция в README).
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_stepcakes_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users a where a.id = (select auth.uid())
  );
$$;

revoke all on function public.is_stepcakes_admin() from public;
grant execute on function public.is_stepcakes_admin() to authenticated;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(10,2) not null default 0 check (price >= 0),
  category text not null default 'cakes' check (category in ('cakes','desserts','sets','seasonal')),
  description text not null default '',
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.seasonal_slides (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text not null default '',
  image_url text,
  active boolean not null default true,
  sort_order integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.seasonal_slides enable row level security;
alter table public.site_settings enable row level security;

-- Даже авторизованный пользователь без записи в admin_users не получает доступ к данным.
create policy "admin can read own admin row" on public.admin_users
  for select to authenticated using (id = (select auth.uid()) and public.is_stepcakes_admin());

create policy "public reads active products" on public.products
  for select to anon, authenticated using (active = true);
create policy "admin manages products" on public.products
  for all to authenticated using (public.is_stepcakes_admin()) with check (public.is_stepcakes_admin());

create policy "public reads images for active products" on public.product_images
  for select to anon, authenticated using (
    exists(select 1 from public.products p where p.id = product_id and p.active = true)
  );
create policy "admin manages product images" on public.product_images
  for all to authenticated using (public.is_stepcakes_admin()) with check (public.is_stepcakes_admin());

create policy "public reads active slides" on public.seasonal_slides
  for select to anon, authenticated using (active = true);
create policy "admin manages slides" on public.seasonal_slides
  for all to authenticated using (public.is_stepcakes_admin()) with check (public.is_stepcakes_admin());

create policy "public reads public settings" on public.site_settings
  for select to anon, authenticated using (key in ('public_contacts','public_links','public_delivery'));
create policy "admin manages settings" on public.site_settings
  for all to authenticated using (public.is_stepcakes_admin()) with check (public.is_stepcakes_admin());

-- Хранилище изображений: публичное чтение картинок сайта, загрузка/изменение/удаление только администратором.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('stepcakes-images','stepcakes-images',true,8388608,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true, file_size_limit=8388608, allowed_mime_types=array['image/jpeg','image/png','image/webp'];

create policy "public can view Step Cakes images" on storage.objects
  for select to anon, authenticated using (bucket_id = 'stepcakes-images');
create policy "only Step Cakes admin uploads images" on storage.objects
  for insert to authenticated with check (bucket_id = 'stepcakes-images' and public.is_stepcakes_admin());
create policy "only Step Cakes admin updates images" on storage.objects
  for update to authenticated using (bucket_id = 'stepcakes-images' and public.is_stepcakes_admin()) with check (bucket_id = 'stepcakes-images' and public.is_stepcakes_admin());
create policy "only Step Cakes admin deletes images" on storage.objects
  for delete to authenticated using (bucket_id = 'stepcakes-images' and public.is_stepcakes_admin());

-- Добавьте админа отдельной командой после приглашения пользователя:
-- insert into public.admin_users (id) select id from auth.users where email = 'ВАШ_EMAIL';
