-- Настройки состава конструктора наборов Step Cakes
create table if not exists public.set_builder_allowed_products (
  product_id uuid primary key references public.products(id) on delete cascade,
  active boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.set_builder_allowed_products enable row level security;

drop policy if exists "Public can read allowed set products" on public.set_builder_allowed_products;
create policy "Public can read allowed set products"
on public.set_builder_allowed_products for select
to anon, authenticated
using (active = true);

drop policy if exists "Step Cakes admins manage allowed set products" on public.set_builder_allowed_products;
create policy "Step Cakes admins manage allowed set products"
on public.set_builder_allowed_products for all
to authenticated
using (public.is_stepcakes_admin())
with check (public.is_stepcakes_admin());

grant select on public.set_builder_allowed_products to anon, authenticated;
grant insert, update, delete on public.set_builder_allowed_products to authenticated;
