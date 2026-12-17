-- Step Cakes: характеристики пирожного «Картошка».
-- Создаём отдельные группы для ассорти и необязательной начинки.
-- Варианты ассорти и начинки владелец добавит через админ-панель.
-- Повторный запуск безопасен.

with potato as (
  select id
  from public.product_types
  where slug = 'potato'
  limit 1
),
new_groups as (
  insert into public.option_groups
    (name, description, input_type, required, active, sort_order)
  select
    v.name,
    v.description,
    v.input_type,
    v.required,
    true,
    v.sort_order
  from (values
    ('Ассорти', 'Выберите варианты и укажите количество каждого. Минимум 4 штуки каждого выбранного варианта.', 'flavor_quantity', true, 1),
    ('Начинка', 'Необязательный выбор. Можно выбрать несколько вариантов.', 'multiple', false, 2)
  ) as v(name, description, input_type, required, sort_order)
  where not exists (
    select 1
    from public.product_type_option_groups link
    join public.option_groups existing on existing.id = link.group_id
    join potato p on p.id = link.product_type_id
    where existing.name = v.name
  )
  returning id, name
)
insert into public.product_type_option_groups
  (product_type_id, group_id, sort_order)
select p.id, g.id,
       case when g.name = 'Ассорти' then 1 else 2 end
from potato p
cross join new_groups g
on conflict (product_type_id, group_id) do nothing;

-- На случай повторного запуска или если группы уже были созданы ранее:
-- убеждаемся, что обе характеристики привязаны к виду «Картошка».
insert into public.product_type_option_groups
  (product_type_id, group_id, sort_order)
select t.id, g.id,
       case when g.name = 'Ассорти' then 1 else 2 end
from public.product_types t
join public.option_groups g
  on (g.name = 'Ассорти' and g.input_type = 'flavor_quantity')
  or (g.name = 'Начинка' and g.input_type = 'multiple')
where t.slug = 'potato'
  and not exists (
    select 1
    from public.product_type_option_groups x
    where x.product_type_id = t.id and x.group_id = g.id
  )
  and not exists (
    select 1
    from public.product_type_option_groups x
    join public.option_groups old_group on old_group.id = x.group_id
    where x.product_type_id = t.id and old_group.name = g.name
  );
