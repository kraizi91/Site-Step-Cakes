-- Step Cakes: характеристики назначаются категориям, а не отдельным товарам.
-- Существующие характеристики и варианты сохраняются. Старые привязки товаров
-- копируются в новую таблицу по категории товара.
create table if not exists public.category_option_groups (
  category_id uuid not null references public.product_categories(id) on delete cascade,
  group_id uuid not null references public.option_groups(id) on delete cascade,
  sort_order integer not null default 0,
  required_override boolean,
  primary key (category_id, group_id)
);

alter table public.category_option_groups enable row level security;

drop policy if exists "public reads active category option groups" on public.category_option_groups;
create policy "public reads active category option groups"
  on public.category_option_groups for select to anon, authenticated
  using (
    exists (select 1 from public.product_categories c where c.id = category_id and c.active = true)
    and exists (select 1 from public.option_groups g where g.id = group_id and g.active = true)
  );

drop policy if exists "admin manages category option groups" on public.category_option_groups;
create policy "admin manages category option groups"
  on public.category_option_groups for all to authenticated
  using (public.is_stepcakes_admin())
  with check (public.is_stepcakes_admin());

grant select on public.category_option_groups to anon, authenticated;
grant insert, update, delete on public.category_option_groups to authenticated;

-- На всякий случай связываем товары с категорией по старому текстовому полю,
-- если при предыдущем переносе category_id остался пустым.
update public.products p
set category_id = c.id
from public.product_categories c
where p.category_id is null
  and (lower(trim(p.category)) = lower(c.slug) or lower(trim(p.category)) = lower(c.name));

-- Переносим старые настройки каждого товара на его категорию.
-- Если одна и та же группа уже назначена категории, повторный запуск не создаст дубль.
insert into public.category_option_groups (category_id, group_id, sort_order, required_override)
select distinct on (p.category_id, pog.group_id)
  p.category_id, pog.group_id, pog.sort_order, pog.required_override
from public.product_option_groups pog
join public.products p on p.id = pog.product_id
where p.category_id is not null
order by p.category_id, pog.group_id, pog.sort_order
on conflict (category_id, group_id) do nothing;
