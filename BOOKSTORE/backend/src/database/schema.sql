-- ============================================================================
-- Online Book Selling Platform - Complete Supabase PostgreSQL Schema
-- Run this single SQL file in the Supabase SQL Editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Auto-update updated_at timestamp
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. PROFILES
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  full_name text not null default '',
  phone text unique,
  avatar_url text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles alter column email drop not null;
alter table public.profiles add column if not exists is_logged_in boolean not null default false;
alter table public.profiles add column if not exists last_login_at timestamptz;
create unique index if not exists idx_profiles_phone on public.profiles(phone) where phone is not null;

create index if not exists idx_profiles_role on public.profiles(role);
drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.handle_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.phone, new.raw_user_meta_data->>'phone'),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper function to check if current auth user is an active admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and is_active = true
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. CATEGORIES
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_categories_slug on public.categories(slug);
drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at before update on public.categories
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 3. BOOKS
-- ----------------------------------------------------------------------------
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  author text not null,
  description text not null default '',
  publisher text,
  isbn text unique,
  language text not null default 'English',
  publication_date date,
  pages_count integer check (pages_count is null or pages_count > 0),
  format text not null default 'physical' check (format in ('physical', 'digital', 'both')),
  category_id uuid references public.categories(id) on delete set null,
  cover_url text,
  price numeric(10, 2) not null check (price >= 0),
  discount_percent numeric(5, 2) not null default 0 check (discount_percent >= 0 and discount_percent <= 95),
  digital_price numeric(10, 2) check (digital_price is null or digital_price >= 0),
  digital_file_path text,
  is_featured boolean not null default false,
  is_bestseller boolean not null default false,
  is_trending boolean not null default false,
  is_published boolean not null default true,
  average_rating numeric(3, 2) not null default 0,
  ratings_count integer not null default 0,
  sales_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_books_category_id on public.books(category_id);
create index if not exists idx_books_slug on public.books(slug);
create index if not exists idx_books_published on public.books(is_published);
create index if not exists idx_books_featured on public.books(is_featured) where is_featured = true;
create index if not exists idx_books_bestseller on public.books(is_bestseller) where is_bestseller = true;
create index if not exists idx_books_trending on public.books(is_trending) where is_trending = true;
create index if not exists idx_books_price on public.books(price);
drop trigger if exists trg_books_updated_at on public.books;
create trigger trg_books_updated_at before update on public.books
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 4. BOOK IMAGES
-- ----------------------------------------------------------------------------
create table if not exists public.book_images (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  image_url text not null,
  alt_text text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_book_images_book_id on public.book_images(book_id);

-- ----------------------------------------------------------------------------
-- 5. BOOK PREVIEWS (Sample PDF Configuration)
-- ----------------------------------------------------------------------------
create table if not exists public.book_previews (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null unique references public.books(id) on delete cascade,
  preview_pdf_url text not null,
  sample_start_page integer not null default 1 check (sample_start_page >= 1),
  sample_end_page integer not null default 10 check (sample_end_page >= sample_start_page),
  total_sample_pages integer not null default 10 check (total_sample_pages >= 1),
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_book_previews_updated_at on public.book_previews;
create trigger trg_book_previews_updated_at before update on public.book_previews
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 6. INVENTORY
-- ----------------------------------------------------------------------------
create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null unique references public.books(id) on delete cascade,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  reserved_quantity integer not null default 0 check (reserved_quantity >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  sku text unique,
  updated_at timestamptz not null default now()
);

create index if not exists idx_inventory_low_stock on public.inventory(stock_quantity, low_stock_threshold);
drop trigger if exists trg_inventory_updated_at on public.inventory;
create trigger trg_inventory_updated_at before update on public.inventory
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 7. CARTS & CART ITEMS
-- ----------------------------------------------------------------------------
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_carts_updated_at on public.carts;
create trigger trg_carts_updated_at before update on public.carts
  for each row execute function public.handle_updated_at();

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  format text not null default 'physical' check (format in ('physical', 'digital')),
  quantity integer not null default 1 check (quantity > 0 and quantity <= 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, book_id, format)
);

create index if not exists idx_cart_items_cart_id on public.cart_items(cart_id);
drop trigger if exists trg_cart_items_updated_at on public.cart_items;
create trigger trg_cart_items_updated_at before update on public.cart_items
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 8. WISHLISTS
-- ----------------------------------------------------------------------------
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, book_id)
);

create index if not exists idx_wishlists_user_id on public.wishlists(user_id);

-- ----------------------------------------------------------------------------
-- 9. ADDRESSES
-- ----------------------------------------------------------------------------
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  full_name text not null,
  phone text not null,
  address_line1 text not null,
  address_line2 text,
  landmark text,
  city text not null,
  state text not null,
  postal_code text not null,
  country text not null default 'India',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.addresses add column if not exists landmark text;

create index if not exists idx_addresses_user_id on public.addresses(user_id);
drop trigger if exists trg_addresses_updated_at on public.addresses;
create trigger trg_addresses_updated_at before update on public.addresses
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 10. COUPONS
-- ----------------------------------------------------------------------------
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text,
  discount_type text not null check (discount_type in ('percentage', 'fixed')),
  discount_value numeric(10, 2) not null check (discount_value > 0),
  min_order_amount numeric(10, 2) not null default 0 check (min_order_amount >= 0),
  max_discount_amount numeric(10, 2) check (max_discount_amount is null or max_discount_amount > 0),
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  used_count integer not null default 0 check (used_count >= 0),
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_coupons_code on public.coupons(code);
drop trigger if exists trg_coupons_updated_at on public.coupons;
create trigger trg_coupons_updated_at before update on public.coupons
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 11. ORDERS & ORDER ITEMS
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references public.profiles(id) on delete restrict,
  address_snapshot jsonb,
  coupon_id uuid references public.coupons(id) on delete set null,
  coupon_code text,
  subtotal numeric(10, 2) not null check (subtotal >= 0),
  discount_amount numeric(10, 2) not null default 0 check (discount_amount >= 0),
  shipping_amount numeric(10, 2) not null default 0 check (shipping_amount >= 0),
  total_amount numeric(10, 2) not null check (total_amount >= 0),
  status text not null default 'pending' check (
    status in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded')
  ),
  payment_status text not null default 'pending' check (
    payment_status in ('pending', 'paid', 'failed', 'refunded')
  ),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_user_id on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at before update on public.orders
  for each row execute function public.handle_updated_at();

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete restrict,
  title_snapshot text not null,
  author_snapshot text not null,
  cover_snapshot text,
  format text not null check (format in ('physical', 'digital')),
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  discount_percent numeric(5, 2) not null default 0,
  quantity integer not null check (quantity > 0),
  line_total numeric(10, 2) not null check (line_total >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_order_items_book_id on public.order_items(book_id);

-- ----------------------------------------------------------------------------
-- 12. PAYMENTS
-- ----------------------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete restrict,
  provider text not null default 'razorpay',
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  razorpay_signature text,
  amount numeric(10, 2) not null check (amount >= 0),
  currency text not null default 'INR',
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  refund_id text,
  refund_amount numeric(10, 2),
  raw_payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payments_order_id on public.payments(order_id);
create index if not exists idx_payments_razorpay_order_id on public.payments(razorpay_order_id);
alter table public.payments add column if not exists idempotency_key text unique;
drop trigger if exists trg_payments_updated_at on public.payments;
create trigger trg_payments_updated_at before update on public.payments
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 13. SHIPMENTS
-- ----------------------------------------------------------------------------
create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  carrier text,
  tracking_number text,
  tracking_url text,
  status text not null default 'pending' check (
    status in ('pending', 'packed', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled')
  ),
  shipped_at timestamptz,
  estimated_delivery timestamptz,
  delivered_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_shipments_order_id on public.shipments(order_id);
drop trigger if exists trg_shipments_updated_at on public.shipments;
create trigger trg_shipments_updated_at before update on public.shipments
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 14. DIGITAL PURCHASES
-- ----------------------------------------------------------------------------
create table if not exists public.digital_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  granted_at timestamptz not null default now(),
  last_accessed_at timestamptz,
  unique (user_id, book_id)
);

create index if not exists idx_digital_purchases_user_id on public.digital_purchases(user_id);

-- ----------------------------------------------------------------------------
-- 15. REVIEWS
-- ----------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating >= 1 and rating <= 5),
  title text,
  comment text not null,
  is_approved boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (book_id, user_id)
);

create index if not exists idx_reviews_book_id on public.reviews(book_id);
drop trigger if exists trg_reviews_updated_at on public.reviews;
create trigger trg_reviews_updated_at before update on public.reviews
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 16. STORE SETTINGS
-- ----------------------------------------------------------------------------
create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  store_name text not null default 'Atelier Books',
  support_email text not null default 'support@atelierbooks.com',
  currency text not null default 'INR',
  shipping_flat_rate numeric(10, 2) not null default 49.00,
  free_shipping_threshold numeric(10, 2) not null default 499.00,
  tax_percent numeric(5, 2) not null default 0,
  updated_at timestamptz not null default now()
);

insert into public.store_settings (id) values (1) on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 17. NEWSLETTER SUBSCRIBERS
-- ----------------------------------------------------------------------------
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  is_active boolean not null default true,
  subscribed_at timestamptz not null default now()
);

create index if not exists idx_newsletter_email on public.newsletter_subscribers(email);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.books enable row level security;
alter table public.book_images enable row level security;
alter table public.book_previews enable row level security;
alter table public.inventory enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlists enable row level security;
alter table public.addresses enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.shipments enable row level security;
alter table public.digital_purchases enable row level security;
alter table public.reviews enable row level security;
alter table public.store_settings enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- PROFILES
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- CATALOG
drop policy if exists "Public read categories" on public.categories;
create policy "Public read categories" on public.categories
  for select using (is_active = true or public.is_admin());
drop policy if exists "Admin manage categories" on public.categories;
create policy "Admin manage categories" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read published books" on public.books;
create policy "Public read published books" on public.books
  for select using (is_published = true or public.is_admin());
drop policy if exists "Admin manage books" on public.books;
create policy "Admin manage books" on public.books
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read book images" on public.book_images;
create policy "Public read book images" on public.book_images
  for select using (true);
drop policy if exists "Admin manage book images" on public.book_images;
create policy "Admin manage book images" on public.book_images
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read enabled previews" on public.book_previews;
create policy "Public read enabled previews" on public.book_previews
  for select using (is_enabled = true or public.is_admin());
drop policy if exists "Admin manage previews" on public.book_previews;
create policy "Admin manage previews" on public.book_previews
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read inventory" on public.inventory;
create policy "Public read inventory" on public.inventory
  for select using (true);
drop policy if exists "Admin manage inventory" on public.inventory;
create policy "Admin manage inventory" on public.inventory
  for all using (public.is_admin()) with check (public.is_admin());

-- CARTS & CART ITEMS
drop policy if exists "Users manage own cart" on public.carts;
create policy "Users manage own cart" on public.carts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own cart items" on public.cart_items;
create policy "Users manage own cart items" on public.cart_items
  for all using (
    exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
  );

-- WISHLISTS & ADDRESSES
drop policy if exists "Users manage own wishlist" on public.wishlists;
create policy "Users manage own wishlist" on public.wishlists
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own addresses" on public.addresses;
create policy "Users manage own addresses" on public.addresses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- COUPONS
drop policy if exists "Authenticated read active coupons" on public.coupons;
create policy "Authenticated read active coupons" on public.coupons
  for select using (is_active = true or public.is_admin());
drop policy if exists "Admin manage coupons" on public.coupons;
create policy "Admin manage coupons" on public.coupons
  for all using (public.is_admin()) with check (public.is_admin());

-- ORDERS, ORDER ITEMS, PAYMENTS, SHIPMENTS
drop policy if exists "Users view own orders" on public.orders;
create policy "Users view own orders" on public.orders
  for select using (auth.uid() = user_id or public.is_admin());
drop policy if exists "Admin manage orders" on public.orders;
create policy "Admin manage orders" on public.orders
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users view own order items" on public.order_items;
create policy "Users view own order items" on public.order_items
  for select using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
    or public.is_admin()
  );

drop policy if exists "Users view own payments" on public.payments;
create policy "Users view own payments" on public.payments
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users view own shipments" on public.shipments;
create policy "Users view own shipments" on public.shipments
  for select using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
    or public.is_admin()
  );
drop policy if exists "Admin manage shipments" on public.shipments;
create policy "Admin manage shipments" on public.shipments
  for all using (public.is_admin()) with check (public.is_admin());

-- DIGITAL PURCHASES
drop policy if exists "Users view own digital purchases" on public.digital_purchases;
create policy "Users view own digital purchases" on public.digital_purchases
  for select using (auth.uid() = user_id or public.is_admin());

-- REVIEWS
drop policy if exists "Public read approved reviews" on public.reviews;
create policy "Public read approved reviews" on public.reviews
  for select using (is_approved = true or auth.uid() = user_id or public.is_admin());
drop policy if exists "Users manage own reviews" on public.reviews;
create policy "Users manage own reviews" on public.reviews
  for insert with check (auth.uid() = user_id);
drop policy if exists "Users update own reviews" on public.reviews;
create policy "Users update own reviews" on public.reviews
  for update using (auth.uid() = user_id or public.is_admin());
drop policy if exists "Users delete own reviews" on public.reviews;
create policy "Users delete own reviews" on public.reviews
  for delete using (auth.uid() = user_id or public.is_admin());

-- STORE SETTINGS
drop policy if exists "Public read store settings" on public.store_settings;
create policy "Public read store settings" on public.store_settings
  for select using (true);
drop policy if exists "Admin update store settings" on public.store_settings;
create policy "Admin update store settings" on public.store_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- NEWSLETTER
drop policy if exists "Admin view newsletter subscribers" on public.newsletter_subscribers;
create policy "Admin view newsletter subscribers" on public.newsletter_subscribers
  for select using (public.is_admin());

-- ============================================================================
-- SUPABASE STORAGE BUCKETS & POLICIES
-- ============================================================================
insert into storage.buckets (id, name, public) values
  ('book-covers', 'book-covers', true),
  ('book-preview', 'book-preview', true),
  ('digital-books', 'digital-books', false),
  ('user-avatars', 'user-avatars', true)
on conflict (id) do nothing;

drop policy if exists "Public read book-covers" on storage.objects;
create policy "Public read book-covers" on storage.objects
  for select using (bucket_id = 'book-covers');
drop policy if exists "Admin write book-covers" on storage.objects;
create policy "Admin write book-covers" on storage.objects
  for all using (bucket_id = 'book-covers' and public.is_admin())
  with check (bucket_id = 'book-covers' and public.is_admin());

drop policy if exists "Public read book-preview" on storage.objects;
create policy "Public read book-preview" on storage.objects
  for select using (bucket_id = 'book-preview');
drop policy if exists "Admin write book-preview" on storage.objects;
create policy "Admin write book-preview" on storage.objects
  for all using (bucket_id = 'book-preview' and public.is_admin())
  with check (bucket_id = 'book-preview' and public.is_admin());

drop policy if exists "Admin manage digital-books" on storage.objects;
create policy "Admin manage digital-books" on storage.objects
  for all using (bucket_id = 'digital-books' and public.is_admin())
  with check (bucket_id = 'digital-books' and public.is_admin());

drop policy if exists "Public read user-avatars" on storage.objects;
create policy "Public read user-avatars" on storage.objects
  for select using (bucket_id = 'user-avatars');
drop policy if exists "Users upload own avatar" on storage.objects;
create policy "Users upload own avatar" on storage.objects
  for insert with check (bucket_id = 'user-avatars' and auth.uid() is not null);

-- ============================================================================
-- ROLE GRANTS FOR SUPABASE API ROLES (anon, authenticated, service_role)
-- ============================================================================
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant all on all routines in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on routines to anon, authenticated, service_role;
