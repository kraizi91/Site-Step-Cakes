-- Step Cakes: стандартные размеры наборов пирожного «Картошка».
-- Доступны наборы 4, 6, 9 и 12 штук.
-- Произвольное количество покупатель сможет указать отдельно в конфигураторе.
-- Повторный запуск безопасен: существующие записи не перезаписываются.

insert into public.product_type_pack_sizes
  (product_type_id, quantity, label, price_delta, active, sort_order)
select
  t.id,
  v.quantity,
  v.label,
  0,
  true,
  v.sort_order
from public.product_types t
cross join (values
  (4,  'Набор 4 шт.',  1),
  (6,  'Набор 6 шт.',  2),
  (9,  'Набор 9 шт.',  3),
  (12, 'Набор 12 шт.', 4)
) as v(quantity, label, sort_order)
where t.slug = 'potato'
on conflict (product_type_id, quantity) do nothing;
