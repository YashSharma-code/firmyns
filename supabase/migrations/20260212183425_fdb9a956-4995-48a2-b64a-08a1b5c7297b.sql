
-- 1. Add payment_type, bank_account_id, and void columns to expense_payments
ALTER TABLE public.expense_payments 
  ADD COLUMN IF NOT EXISTS payment_type text NOT NULL DEFAULT 'part_payment',
  ADD COLUMN IF NOT EXISTS bank_account_id uuid REFERENCES public.bank_accounts(id),
  ADD COLUMN IF NOT EXISTS is_voided boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS voided_at timestamptz,
  ADD COLUMN IF NOT EXISTS voided_by uuid,
  ADD COLUMN IF NOT EXISTS void_reason text,
  ADD COLUMN IF NOT EXISTS vendor_id uuid REFERENCES public.contacts(id),
  ADD COLUMN IF NOT EXISTS project_id uuid REFERENCES public.projects(id),
  ADD COLUMN IF NOT EXISTS budget_head_id uuid REFERENCES public.project_budget_heads(id);

-- 2. Make expense_id nullable for advance payments (before bill exists)
ALTER TABLE public.expense_payments ALTER COLUMN expense_id DROP NOT NULL;

-- 3. Add retention columns to expenses
ALTER TABLE public.expenses
  ADD COLUMN IF NOT EXISTS retention_percentage numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS retention_amount numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS retention_due_date date,
  ADD COLUMN IF NOT EXISTS retention_status text DEFAULT 'none';

-- 4. Add payment duplicate detection index
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_dedup 
  ON public.expense_payments(bank_account_id, reference, amount, payment_date) 
  WHERE bank_account_id IS NOT NULL AND reference IS NOT NULL AND NOT is_voided;

-- 5. Update the refresh_expense_paid_amount trigger to exclude voided payments
CREATE OR REPLACE FUNCTION public.refresh_expense_paid_amount()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.expenses e
  SET paid_amount = coalesce((
    SELECT sum(p.amount) FROM public.expense_payments p
    WHERE p.expense_id = e.id AND NOT p.is_voided
    AND p.payment_type IN ('advance', 'part_payment', 'final_payment', 'retention_released')
  ), 0)
  WHERE e.id = coalesce(NEW.expense_id, OLD.expense_id);
  RETURN NULL;
END;
$function$;

-- 6. Add trigger on expense_payments if not exists
DROP TRIGGER IF EXISTS trg_refresh_expense_paid ON public.expense_payments;
CREATE TRIGGER trg_refresh_expense_paid
  AFTER INSERT OR UPDATE OR DELETE ON public.expense_payments
  FOR EACH ROW EXECUTE FUNCTION public.refresh_expense_paid_amount();
