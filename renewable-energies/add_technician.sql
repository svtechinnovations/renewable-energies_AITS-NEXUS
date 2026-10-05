-- ============================================================
-- SERVICE TECHNICIAN FEATURE - Run in Supabase SQL Editor
-- ============================================================

-- 1. Allow 'technician' as a valid role in profiles
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('owner', 'worker', 'technician'));

-- 2. Add address column to sales
ALTER TABLE public.sales ADD COLUMN IF NOT EXISTS customer_address text;

-- 3. Create service_jobs table
CREATE TABLE IF NOT EXISTS public.service_jobs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  sale_id uuid REFERENCES public.sales(id) ON DELETE SET NULL,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  customer_address text,
  product_name text,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Done')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 4. Create reviews table
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  service_job_id uuid REFERENCES public.service_jobs(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text text NOT NULL,
  is_visible boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- 5. Trigger: auto-create service job on sale insert
CREATE OR REPLACE FUNCTION create_service_job_on_sale()
RETURNS TRIGGER AS $$
DECLARE
  product_name_val text;
BEGIN
  SELECT name INTO product_name_val FROM public.products WHERE id = NEW.product_id;
  INSERT INTO public.service_jobs (
    sale_id, product_id, customer_name, customer_phone, customer_address, product_name, status
  ) VALUES (
    NEW.id, NEW.product_id, NEW.customer_name, NEW.customer_phone,
    NEW.customer_address, product_name_val, 'Pending'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_sale_create_service_job ON public.sales;
CREATE TRIGGER on_sale_create_service_job
  AFTER INSERT ON public.sales
  FOR EACH ROW EXECUTE FUNCTION create_service_job_on_sale();

-- 6. Seed existing sales into service_jobs (backfill)
INSERT INTO public.service_jobs (sale_id, product_id, customer_name, customer_phone, product_name, status)
SELECT s.id, s.product_id, s.customer_name, s.customer_phone, p.name, 'Pending'
FROM public.sales s
LEFT JOIN public.products p ON p.id = s.product_id
WHERE NOT EXISTS (
  SELECT 1 FROM public.service_jobs sj WHERE sj.sale_id = s.id
);

-- 7. RLS for service_jobs
ALTER TABLE public.service_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read service jobs" ON public.service_jobs;
CREATE POLICY "Authenticated users can read service jobs"
  ON public.service_jobs FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated users can update service jobs" ON public.service_jobs;
CREATE POLICY "Authenticated users can update service jobs"
  ON public.service_jobs FOR UPDATE
  TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated users can insert service jobs" ON public.service_jobs;
CREATE POLICY "Authenticated users can insert service jobs"
  ON public.service_jobs FOR INSERT
  TO authenticated WITH CHECK (true);

-- 8. RLS for reviews
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read visible reviews" ON public.reviews;
DROP POLICY IF EXISTS "Public reads visible reviews, owner reads all" ON public.reviews;
CREATE POLICY "Public reads visible reviews, owner reads all"
  ON public.reviews FOR SELECT
  USING (is_visible = true OR public.is_owner());

DROP POLICY IF EXISTS "Authenticated users can insert reviews" ON public.reviews;
CREATE POLICY "Authenticated users can insert reviews"
  ON public.reviews FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Owner can update reviews" ON public.reviews;
CREATE POLICY "Owner can update reviews"
  ON public.reviews FOR UPDATE
  TO authenticated USING (public.is_owner());

DROP POLICY IF EXISTS "Owner can delete reviews" ON public.reviews;
CREATE POLICY "Owner can delete reviews"
  ON public.reviews FOR DELETE
  TO authenticated USING (public.is_owner());
