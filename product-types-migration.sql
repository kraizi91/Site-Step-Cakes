-- Step Cakes: виды изделий внутри категорий и отдельные характеристики для каждого вида.
-- Миграция добавочная: существующие категории, товары и характеристики не удаляются.
-- Повторный запуск безопасен.

create table if not exists public.product_types (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.product_categories(id) on delete cascade,
  name text not null,
  slug text not null,
  description text not null default '',
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (category_id, slug)
);

alter table public.products
  add column if not exists product_type_id uuid
  references public.product_types(id) on delete set null;

create index if not exists products_product_type_id_idx
  on public.products(product_type_id);

create table if not exists public.product_type_option_groups (
  product_type_id uuid not null references public.product_types(id) on delete cascade,
  group_id uuid not null references public.option_groups(id) on delete cascade,
  sort_order integer not null default 0,
  required_override boolean,
  primary key (product_type_id, group_id)
);

create table if not exists public.product_type_pack_sizes (
  id uuid primary key default gen_random_uuid(),
  product_type_id uuid not null references public.product_types(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  label text not null default '',
  price_delta numeric(10,2) not null default 0 check (price_delta >= 0),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (product_type_id, quantity)
);

-- Специальный тип характеристики: покупатель распределяет общее количество
-- между несколькими вкусами (например, 6 моти разных вкусов).
alter table public.option_groups
  drop constraint if exists option_groups_input_type_check;

alter table public.option_groups
  add constraint option_groups_input_type_check
  check (input_type in ('single','multiple','text','number','flavor_quantity'));

alter table public.product_types enable row level security;
alter table public.product_type_option_groups enable row level security;
alter table public.product_type_pack_sizes enable row level security;

drop policy if exists "public reads active product types" on public.product_types;
create policy "public reads active product types"
  on public.product_types for select to anon, authenticated
  using (
    active = true
    and exists (
      select 1 from public.product_categories c
      where c.id = category_id and c.active = true
    )
  );

drop policy if exists "admin manages product types" on public.product_types;
create policy "admin manages product types"
  on public.product_types for all to authenticated
  using (public.is_stepcakes_admin())
  with check (public.is_stepcakes_admin());

drop policy if exists "public reads active type option groups" on public.product_type_option_groups;
create policy "public reads active type option groups"
  on public.product_type_option_groups for select to anon, authenticated
  using (
    exists (select 1 from public.product_types t where t.id = product_type_id and t.active = true)
    and exists (select 1 from public.option_groups g where g.id = group_id and g.active = true)
  );

drop policy if exists "admin manages type option groups" on public.product_type_option_groups;
create policy "admin manages type option groups"
  on public.product_type_option_groups for all to authenticated
  using (public.is_stepcakes_admin())
  with check (public.is_stepcakes_admin());

drop policy if exists "public reads active type pack sizes" on public.product_type_pack_sizes;
create policy "public reads active type pack sizes"
  on public.product_type_pack_sizes for select to anon, authenticated
  using (
    active = true
    and exists (select 1 from public.product_types t where t.id = product_type_id and t.active = true)
  );

drop policy if exists "admin manages type pack sizes" on public.product_type_pack_sizes;
create policy "admin manages type pack sizes"
  on public.product_type_pack_sizes for all to authenticated
  using (public.is_stepcakes_admin())
  with check (public.is_stepcakes_admin());

grant select on public.product_types, public.product_type_option_groups, public.product_type_pack_sizes to anon, authenticated;
grant insert, update, delete on public.product_types, public.product_type_option_groups, public.product_type_pack_sizes to authenticated;

-- Создаём два вида внутри категории «Десерты».
insert into public.product_types (category_id, name, slug, sort_order)
select c.id, v.name, v.slug, v.sort_order
from public.product_categories c
cross join (values
  ('Моти', 'moti', 1),
  ('Пирожное «Картошка»', 'potato', 2)
) as v(name, slug, sort_order)
where c.slug = 'desserts'
on conflict (category_id, slug) do nothing;

-- Привязываем существующие товары к соответствующим видам.
update public.products p
set product_type_id = t.id
from public.product_types t
join public.product_categories c on c.id = t.category_id
where p.category_id = c.id
  and c.slug = 'desserts'
  and (
    (t.slug = 'moti' and lower(trim(p.name)) = lower('Моти'))
    or
    (t.slug = 'potato' and lower(trim(p.name)) = lower('Пирожное «Картошка»'))
  );
