-- ローカル開発用の初期データ（aws amplifygen3 local backend seed で投入。クラウドには流さない）
insert into public.products (id, name, price, image_url) values
  ('00000000-0000-4000-8000-000000000001', 'ワイヤレスマウス', 2980, 'https://picsum.photos/seed/mouse/100'),
  ('00000000-0000-4000-8000-000000000002', 'メカニカルキーボード', 12800, 'https://picsum.photos/seed/keyboard/100'),
  ('00000000-0000-4000-8000-000000000003', 'USB-Cハブ', 4500, 'https://picsum.photos/seed/hub/100')
on conflict (id) do nothing;
