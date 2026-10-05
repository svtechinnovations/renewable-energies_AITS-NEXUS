-- ============================================================
-- RENEWABLE ENERGIES - Inventory Management System
-- Supabase SQL Schema
-- Run this in Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- WAREHOUSES
-- ============================================================
create table public.warehouses (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  location text,
  created_at timestamptz default now()
);

-- Insert default warehouse
insert into public.warehouses (name, location) values ('Main Warehouse', 'Primary Location');

-- ============================================================
-- PROFILES (extends Supabase auth.users)
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null,
  role text not null check (role in ('owner', 'worker')),
  warehouse_id uuid references public.warehouses(id),
  created_at timestamptz default now()
);

-- ============================================================
-- COMPANIES
-- ============================================================
create table public.companies (
  id uuid primary key default uuid_generate_v4(),
  name text not null unique,
  created_at timestamptz default now()
);

-- Insert default companies
insert into public.companies (name) values 
  ('HM'),
  ('ORG'),
  ('Pentair');

-- ============================================================
-- PRODUCTS
-- ============================================================
create table public.products (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  company_id uuid references public.companies(id) on delete set null,
  warehouse_id uuid references public.warehouses(id) on delete set null,
  category text not null default 'General',
  total_quantity integer not null default 0 check (total_quantity >= 0),
  sold_quantity integer not null default 0 check (sold_quantity >= 0),
  -- available_quantity is computed: total_quantity - sold_quantity
  selling_price numeric(12,2) not null default 0,
  margin numeric(12,2) not null default 0,  -- owner only
  is_archived boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- SALES
-- ============================================================
create table public.sales (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid references public.products(id) on delete set null,
  sold_by uuid references public.profiles(id) on delete set null,
  warehouse_id uuid references public.warehouses(id),
  customer_name text not null,
  customer_phone text not null,
  quantity_sold integer not null check (quantity_sold > 0),
  sale_date date not null default current_date,
  payment_mode text not null check (payment_mode in ('Cash', 'Online')),
  total_amount numeric(12,2),
  created_at timestamptz default now()
);

-- ============================================================
-- AUTO-UPDATE available quantity via trigger
-- ============================================================
-- Update product sold_quantity when a sale is inserted
create or replace function update_product_sold_quantity()
returns trigger as $$
begin
  -- Check available qty won't go negative
  if (select (total_quantity - sold_quantity) from public.products where id = NEW.product_id) < NEW.quantity_sold then
    raise exception 'Insufficient stock. Cannot sell more than available quantity.';
  end if;

  -- Update sold_quantity on product
  update public.products
  set 
    sold_quantity = sold_quantity + NEW.quantity_sold,
    updated_at = now()
  where id = NEW.product_id;

  -- Set total_amount
  NEW.total_amount := (select selling_price from public.products where id = NEW.product_id) * NEW.quantity_sold;

  return NEW;
end;
$$ language plpgsql security definer;

create trigger on_sale_insert
  before insert on public.sales
  for each row execute function update_product_sold_quantity();

-- ============================================================
-- AUTO-UPDATE updated_at on products
-- ============================================================
create or replace function update_updated_at()
returns trigger as $$
begin
  NEW.updated_at = now();
  return NEW;
end;
$$ language plpgsql;

create trigger products_updated_at
  before update on public.products
  for each row execute function update_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

alter table public.profiles enable row level security;
alter table public.warehouses enable row level security;
alter table public.companies enable row level security;
alter table public.products enable row level security;
alter table public.sales enable row level security;

-- PROFILES policies
create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Owner can view all profiles"
  on public.profiles for select
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'owner')
  );

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- WAREHOUSES policies
create policy "All authenticated users can view warehouses"
  on public.warehouses for select
  to authenticated using (true);

create policy "Only owner can manage warehouses"
  on public.warehouses for all
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'owner')
  );

-- COMPANIES policies
create policy "All authenticated users can view companies"
  on public.companies for select
  to authenticated using (true);

create policy "Only owner can manage companies"
  on public.companies for all
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'owner')
  );

-- PRODUCTS policies
create policy "All authenticated users can view non-archived products"
  on public.products for select
  to authenticated using (is_archived = false);

create policy "Only owner can insert products"
  on public.products for insert
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'owner')
  );

create policy "Only owner can update products"
  on public.products for update
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'owner')
  );

-- SALES policies
create policy "Workers see only their own sales"
  on public.sales for select
  using (
    sold_by = auth.uid() or
    exists (select 1 from public.profiles where id = auth.uid() and role = 'owner')
  );

create policy "Authenticated users can insert sales"
  on public.sales for insert
  to authenticated with check (true);

-- ============================================================
-- HANDLE NEW USER SIGNUP → auto-create profile
-- ============================================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, name, role, warehouse_id)
  values (
    NEW.id,
    NEW.email,
    coalesce(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    coalesce(NEW.raw_user_meta_data->>'role', 'worker'),
    (NEW.raw_user_meta_data->>'warehouse_id')::uuid
  );
  return NEW;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- USEFUL VIEWS
-- ============================================================

-- Dead stock view (products with no sales in last 60 days)
create or replace view public.dead_stock_analysis as
select
  p.id,
  p.name,
  c.name as company_name,
  p.category,
  p.total_quantity,
  p.sold_quantity,
  (p.total_quantity - p.sold_quantity) as available_quantity,
  p.selling_price,
  p.margin,
  p.updated_at,
  max(s.sale_date) as last_sale_date,
  count(s.id) as total_sales_count,
  coalesce(sum(s.quantity_sold), 0) as total_sold_last_90_days,
  -- Days since last sale
  case 
    when max(s.sale_date) is null then 999
    else extract(day from now() - max(s.sale_date)::timestamptz)
  end as days_since_last_sale,
  -- Risk score (0-100)
  case
    when max(s.sale_date) is null or extract(day from now() - max(s.sale_date)::timestamptz) > 90 then 90
    when extract(day from now() - max(s.sale_date)::timestamptz) > 60 then 70
    when extract(day from now() - max(s.sale_date)::timestamptz) > 30 then 40
    else 10
  end as risk_score,
  -- Risk level label
  case
    when max(s.sale_date) is null or extract(day from now() - max(s.sale_date)::timestamptz) > 90 then 'Dead Stock'
    when extract(day from now() - max(s.sale_date)::timestamptz) > 60 then 'At Risk'
    when extract(day from now() - max(s.sale_date)::timestamptz) > 30 then 'Slow Moving'
    else 'Healthy'
  end as risk_level,
  -- Capital locked
  (p.total_quantity - p.sold_quantity) * p.selling_price as capital_locked
from public.products p
left join public.companies c on p.company_id = c.id
left join public.sales s on s.product_id = p.id 
  and s.sale_date >= current_date - interval '90 days'
where p.is_archived = false
group by p.id, p.name, c.name, p.category, p.total_quantity, p.sold_quantity, 
         p.selling_price, p.margin, p.updated_at;
