insert into public.tm_catalog (tm_number, move_key, price) values
  (1,  'focus-punch', 3000),
  (15, 'hyper-beam',  7500),
  (22, 'solar-beam',  3500),
  (28, 'dig',         2500)
on conflict (tm_number) do nothing;