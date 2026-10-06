-- ============================================================
-- ALLOW PUBLIC CUSTOMERS TO VIEW PRODUCTS ON HOMEPAGE
-- Run this in Supabase SQL Editor (optional, since /api/products already serves live products)
-- ============================================================

-- 1. Ensure Anyone (including anonymous public visitors) can view active, non-archived products
DROP POLICY IF EXISTS "Anyone can view non-archived products" ON public.products;
DROP POLICY IF EXISTS "Public can view non-archived products" ON public.products;

CREATE POLICY "Anyone can view non-archived products"
  ON public.products FOR SELECT
  USING (is_archived = false);

-- 2. Ensure Anyone can view company names (for brand badges on product cards)
DROP POLICY IF EXISTS "Anyone can view companies" ON public.companies;
CREATE POLICY "Anyone can view companies"
  ON public.companies FOR SELECT
  USING (true);
