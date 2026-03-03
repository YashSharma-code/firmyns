-- Add 'committed' and 'booked' to expense_status enum
ALTER TYPE public.expense_status ADD VALUE IF NOT EXISTS 'committed' BEFORE 'draft';
ALTER TYPE public.expense_status ADD VALUE IF NOT EXISTS 'booked' AFTER 'committed';

-- Add payment detail fields to expenses table
ALTER TABLE public.expenses
  ADD COLUMN IF NOT EXISTS payment_date date,
  ADD COLUMN IF NOT EXISTS payment_mode text,
  ADD COLUMN IF NOT EXISTS transaction_ref text,
  ADD COLUMN IF NOT EXISTS payment_bank_account_id uuid REFERENCES public.bank_accounts(id),
  ADD COLUMN IF NOT EXISTS payment_proof_document_id uuid REFERENCES public.documents(id);