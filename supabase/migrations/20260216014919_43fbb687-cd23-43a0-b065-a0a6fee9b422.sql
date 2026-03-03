
-- Add E-way Bill tracking fields to invoices
ALTER TABLE public.invoices 
  ADD COLUMN IF NOT EXISTS eway_bill_number TEXT,
  ADD COLUMN IF NOT EXISTS eway_bill_date DATE,
  ADD COLUMN IF NOT EXISTS eway_bill_validity DATE,
  ADD COLUMN IF NOT EXISTS vehicle_number TEXT,
  ADD COLUMN IF NOT EXISTS distance_km INTEGER,
  ADD COLUMN IF NOT EXISTS transporter_id TEXT,
  ADD COLUMN IF NOT EXISTS eway_bill_status TEXT DEFAULT 'not_required';
