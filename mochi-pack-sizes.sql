-- Стандартные размеры наборов моти: 6, 9 и 12 штук.
-- Можно запускать повторно; существующие настройки не перезаписываются.
insert into public.product_type_pack_sizes (product_type_id, quantity, label, price_delta, active, sort_order)
select t.id, v.quantity, v.label, 0, true, v.sort_order
from public.product_types t
cross join (values
  (6, 'Набор 6 шт.', 1),
  (9, 'Набор 9 шт.', 2),
  (12, 'Набор 12 шт.', 3)
) as v(quantity, label, sort_order)
where t.slug = 'moti'
on conflict (product_type_id, quantity) do nothing;
