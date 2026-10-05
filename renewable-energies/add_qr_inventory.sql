-- ============================================================
-- QR CODE INVENTORY SYSTEM
-- Run this AFTER add_technician.sql
-- ============================================================

-- 1. Create inventory_items table (one row per physical unit)
CREATE TABLE IF NOT EXISTS public.inventory_items (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id  uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  token       uuid UNIQUE NOT NULL DEFAULT uuid_generate_v4(),
  status      text NOT NULL DEFAULT 'IN_STOCK'
                CHECK (status IN ('IN_STOCK', 'SOLD', 'INSTALLED')),
  sale_id     uuid REFERENCES public.sales(id) ON DELETE SET NULL,
  sold_at     timestamptz,
  installed_at timestamptz,
  created_at  timestamptz DEFAULT now()
);

-- 2. Add inventory_item_id column to sales (links a sale to the physical unit)
ALTER TABLE public.sales
  ADD COLUMN IF NOT EXISTS inventory_item_id uuid
  REFERENCES public.inventory_items(id) ON DELETE SET NULL;

-- 3. Enable RLS
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies

-- Owner can do everything
CREATE POLICY "owner_all_inventory" ON public.inventory_items
  FOR ALL TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- Authenticated users (workers, technicians) can SELECT
CREATE POLICY "authenticated_select_inventory" ON public.inventory_items
  FOR SELECT TO authenticated
  USING (auth.role() = 'authenticated');

-- Authenticated users can UPDATE (burn to SOLD or INSTALLED)
CREATE POLICY "authenticated_update_inventory" ON public.inventory_items
  FOR UPDATE TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- 5. Index for fast token lookups (QR scan = token lookup)
CREATE INDEX IF NOT EXISTS inventory_items_token_idx ON public.inventory_items(token);
CREATE INDEX IF NOT EXISTS inventory_items_product_id_idx ON public.inventory_items(product_id);
CREATE INDEX IF NOT EXISTS inventory_items_status_idx ON public.inventory_items(status);
CREATE INDEX IF NOT EXISTS inventory_items_sale_id_idx ON public.inventory_items(sale_id);

-- Done!
-- After running this, go to the app:
--   1. Owner → Inventory QR → Select product → Enter quantity → Generate QR codes → Print
--   2. Worker → New Sale → Scan QR → Fill customer details → Confirm
--   3. Technician → My Jobs → Verify QR → Mark Done → Collect Review
