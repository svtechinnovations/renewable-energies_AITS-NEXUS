-- ============================================================
-- RLS FIX: Fix Infinite Recursion on profiles & other tables
-- Run this in Supabase SQL Editor
-- ============================================================

-- 1. Helper function that bypasses RLS safely
create or replace function public.is_owner()
returns boolean as $$
begin
  return exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'owner'
  );
end;
$$ language plpgsql security definer set search_path = public;

-- 2. Fix PROFILES policy (drop recursive policies, allow authenticated to read profiles)
drop policy if exists "Users can view their own profile" on public.profiles;
drop policy if exists "Owner can view all profiles" on public.profiles;
drop policy if exists "Users can update their own profile" on public.profiles;
drop policy if exists "Authenticated users can read profiles" on public.profiles;

create policy "Authenticated users can read profiles"
  on public.profiles for select
  to authenticated using (true);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated using (auth.uid() = id);

-- 3. Fix WAREHOUSES
drop policy if exists "Owner can insert warehouses" on public.warehouses;
drop policy if exists "Owner can update warehouses" on public.warehouses;
drop policy if exists "Owner can delete warehouses" on public.warehouses;

create policy "Owner can insert warehouses" on public.warehouses for insert to authenticated with check (public.is_owner());
create policy "Owner can update warehouses" on public.warehouses for update to authenticated using (public.is_owner());
create policy "Owner can delete warehouses" on public.warehouses for delete to authenticated using (public.is_owner());

-- 4. Fix COMPANIES
drop policy if exists "Owner can insert companies" on public.companies;
drop policy if exists "Owner can update companies" on public.companies;
drop policy if exists "Owner can delete companies" on public.companies;

create policy "Owner can insert companies" on public.companies for insert to authenticated with check (public.is_owner());
create policy "Owner can update companies" on public.companies for update to authenticated using (public.is_owner());
create policy "Owner can delete companies" on public.companies for delete to authenticated using (public.is_owner());

-- 5. Fix PRODUCTS
drop policy if exists "Owner can insert products" on public.products;
drop policy if exists "Owner can update products" on public.products;

create policy "Owner can insert products" on public.products for insert to authenticated with check (public.is_owner());
create policy "Owner can update products" on public.products for update to authenticated using (public.is_owner());

-- 6. Fix SALES
drop policy if exists "Users see relevant sales" on public.sales;

create policy "Users see relevant sales" on public.sales for select to authenticated using (
  sold_by = auth.uid() or public.is_owner()
);
