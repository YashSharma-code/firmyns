-- Add GST compliance fields to expenses table
ALTER TABLE public.expenses
  ADD COLUMN IF NOT EXISTS hsn_sac TEXT,
  ADD COLUMN IF NOT EXISTS cgst_amount NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sgst_amount NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS igst_amount NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS gst_type TEXT,
  ADD COLUMN IF NOT EXISTS place_of_supply TEXT,
  ADD COLUMN IF NOT EXISTS vendor_gstin TEXT,
  ADD COLUMN IF NOT EXISTS eway_bill_number TEXT,
  ADD COLUMN IF NOT EXISTS eway_bill_date DATE,
  ADD COLUMN IF NOT EXISTS eway_bill_valid_until DATE;