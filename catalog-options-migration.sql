-- Step Cakes: универсальные категории и характеристики товаров.
-- Безопасная миграция: существующие товары, фото и слайды не удаляются.
create table if not exists public.product_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

insert into public.product_categories (name, slug, sort_order)
values
  ('Торты', 'cakes', 1),
  ('Десерты', 'desserts', 2),
  ('Наборы', 'sets', 3),
  ('Сезонное', 'seasonal', 4)
on conflict (slug) do nothing;

-- Категории больше не ограничены четырьмя значениями в старом поле products.category.
do $
declare constraint_name text;
begin
  for constraint_name in
    select conname
    from pg_constraint
    where conrelid = 'public.products'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%category%'
  loop
    execute format('alter table public.products drop constraint %I', constraint_name);
  end loop;
end $;

alter table public.products
  add column if not exists category_id uuid references public.product_categories(id) on delete set null;

update public.products p
set category_id = c.id
from public.product_categories c
where p.category_id is null and c.slug = p.category;

create table if not exists public.option_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  input_type text not null default 'single'
    check (input_type in ('single','multiple','text','number')),
  required boolean not null default false,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.option_values (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.option_groups(id) on delete cascade,
  name text not null,
  description text not null default '',
  price_delta numeric(10,2) not null default 0,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.product_option_groups (
  product_id uuid not null references public.products(id) on delete cascade,
  group_id uuid not null references public.option_groups(id) on delete cascade,
  sort_order integer not null default 0,
  required_override boolean,
  primary key (product_id, group_id)
);

alter table public.product_categories enable row level security;
alter table public.option_groups enable row level security;
alter table public.option_values enable row level security;
alter table public.product_option_groups enable row level security;

drop policy if exists "public reads active product categories" on public.product_categories;
create policy "public reads active product categories"
  on public.product_categories for select to anon, authenticated using (active = true);
drop policy if exists "admin manages product categories" on public.product_categories;
create policy "admin manages product categories"
  on public.product_categories for all to authenticated
  using (public.is_stepcakes_admin()) with check (public.is_stepcakes_admin());

drop policy if exists "public reads active option groups" on public.option_groups;
create policy "public reads active option groups"
  on public.option_groups for select to anon, authenticated using (active = true);
drop policy if exists "admin manages option groups" on public.option_groups;
create policy "admin manages option groups"
  on public.option_groups for all to authenticated
  using (public.is_stepcakes_admin()) with check (public.is_stepcakes_admin());

drop policy if exists "public reads active option values" on public.option_values;
create policy "public reads active option values"
  on public.option_values for select to anon, authenticated using (
    active = true and exists (
      select 1 from public.option_groups g where g.id = group_id and g.active = true
    )
  );
drop policy if exists "admin manages option values" on public.option_values;
create policy "admin manages option values"
  on public.option_values for all to authenticated
  using (public.is_stepcakes_admin()) with check (public.is_stepcakes_admin());

drop policy if exists "public reads product option groups" on public.product_option_groups;
create policy "public reads product option groups"
  on public.product_option_groups for select to anon, authenticated using (
    exists (select 1 from public.products p where p.id = product_id and p.active = true)
  );
drop policy if exists "admin manages product option groups" on public.product_option_groups;
create policy "admin manages product option groups"
  on public.product_option_groups for all to authenticated
  using (public.is_stepcakes_admin()) with check (public.is_stepcakes_admin());

grant select on public.product_categories, public.option_groups, public.option_values, public.product_option_groups to anon, authenticated;
grant insert, update, delete on public.product_categories, public.option_groups, public.option_values, public.product_option_groups to authenticated;
