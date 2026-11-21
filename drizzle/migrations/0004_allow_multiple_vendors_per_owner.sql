ALTER TABLE public.vendors DROP CONSTRAINT IF EXISTS vendors_owner_id_key;
CREATE INDEX IF NOT EXISTS vendors_owner_id_idx ON public.vendors (owner_id);
CREATE INDEX IF NOT EXISTS products_vendor_id_idx ON public.products (vendor_id);