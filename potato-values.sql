-- Step Cakes: готовые варианты ассорти и начинок для пирожного «Картошка».
-- Базовая цена товара остаётся 250 ₽/шт.
-- Ассорти: доплата за каждую штуку выбранного варианта.
-- Начинка: доплата один раз за заказ за каждый выбранный вариант.
-- Повторный запуск безопасен: существующие варианты не дублируются и не перезаписываются.

with potato_type as (
  select id
  from public.product_types
  where slug = 'potato'
),
potato_groups as (
  select g.id, g.name, g.input_type
  from public.product_type_option_groups link
  join potato_type p on p.id = link.product_type_id
  join public.option_groups g on g.id = link.group_id
  where g.active = true
    and (
      (g.name = 'Ассорти' and g.input_type = 'flavor_quantity')
      or
      (g.name = 'Начинка' and g.input_type = 'multiple')
    )
),
seed_values as (
  select 'Ассорти'::text as group_name, 'Классическая'::text as name, 0::numeric as price_delta, 1 as sort_order
  union all select 'Ассорти', 'Шоколадная', 20, 2
  union all select 'Ассорти', 'Кокосовая', 20, 3
  union all select 'Ассорти', 'Ореховая', 30, 4
  union all select 'Начинка', 'Варёная сгущёнка', 30, 1
  union all select 'Начинка', 'Вишнёвая', 30, 2
  union all select 'Начинка', 'Шоколадная', 30, 3
)
insert into public.option_values
  (group_id, name, description, price_delta, active, sort_order)
select
  g.id,
  v.name,
  '',
  v.price_delta,
  true,
  v.sort_order
from potato_groups g
join seed_values v on v.group_name = g.name
where not exists (
  select 1
  from public.option_values existing
  where existing.group_id = g.id
    and lower(trim(existing.name)) = lower(trim(v.name))
);

-- Проверка результата после выполнения:
select
  g.name as characteristic,
  ov.name as option,
  ov.price_delta,
  case
    when g.input_type = 'flavor_quantity' then '₽ за штуку'
    else '₽ за заказ'
  end as surcharge
from public.product_type_option_groups link
join public.product_types t on t.id = link.product_type_id
join public.option_groups g on g.id = link.group_id
join public.option_values ov on ov.group_id = g.id
where t.slug = 'potato'
  and g.name in ('Ассорти', 'Начинка')
order by link.sort_order, ov.sort_order, ov.name;
