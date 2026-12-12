-- create products
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) > 0),
  price integer not null check (price >= 0),
  image_url text not null check (length(image_url) > 0)
);

-- ログイン済みユーザー全員が商品を共有して CRUD できる（未ログインの anon には何も許可しない）
alter table public.products enable row level security;
grant select, insert, update, delete on public.products to authenticated;
create policy products_authenticated_all on public.products
  for all to authenticated using (true) with check (true);
