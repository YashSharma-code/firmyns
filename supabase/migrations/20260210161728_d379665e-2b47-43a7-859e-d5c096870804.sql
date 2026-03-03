
-- PO payment stages to track milestone-based payment terms
CREATE TABLE IF NOT EXISTS public.po_payment_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  purchase_order_id uuid NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  stage_name text NOT NULL,
  stage_order integer NOT NULL DEFAULT 1,
  percentage numeric(5,2) NOT NULL DEFAULT 0,
  amount numeric(14,2) NOT NULL DEFAULT 0,
  due_condition text,
  status text NOT NULL DEFAULT 'pending',
  paid_date date,
  paid_amount numeric(14,2) NOT NULL DEFAULT 0,
  payment_ref text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.po_payment_stages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can manage PO payment stages"
  ON public.po_payment_stages FOR ALL
  USING (is_company_member(company_id))
  WITH CHECK (is_company_member(company_id));

CREATE INDEX idx_po_payment_stages_po ON public.po_payment_stages(purchase_order_id);
