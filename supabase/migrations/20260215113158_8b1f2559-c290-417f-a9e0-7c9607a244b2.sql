
-- =============================================
-- A) COMPLIANCE TEMPLATES TABLE
-- =============================================
CREATE TABLE public.compliance_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  entity_type TEXT NOT NULL, -- 'pvt_ltd', 'llp', 'partnership', 'proprietorship', 'section_8', 'trust'
  gst_required BOOLEAN NOT NULL DEFAULT false,
  employee_range TEXT, -- '0', '1-5', '6-20', '20+'
  state TEXT,
  compliance_name TEXT NOT NULL, -- plain language: "Monthly tax summary"
  legal_form_name TEXT NOT NULL, -- internal: "GSTR-3B"
  category TEXT NOT NULL DEFAULT 'general', -- 'gst', 'tds', 'mca', 'payroll', 'csr', 'general'
  frequency TEXT NOT NULL DEFAULT 'annual', -- 'monthly', 'quarterly', 'annual', 'event'
  due_rule TEXT NOT NULL, -- e.g. '20th_next_month', '30_days_after_fy', 'sep_30', etc.
  description TEXT,
  penalty_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.compliance_templates ENABLE ROW LEVEL SECURITY;

-- Templates are read-only for all authenticated users
CREATE POLICY "Anyone can read compliance templates"
  ON public.compliance_templates FOR SELECT TO authenticated
  USING (true);

-- =============================================
-- B) PENDING BANK TRANSACTIONS (for confirmation flow)
-- =============================================
CREATE TABLE public.pending_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  source TEXT NOT NULL DEFAULT 'bank_statement', -- 'bank_statement', 'upi_screenshot', 'sms'
  transaction_date TEXT,
  amount NUMERIC NOT NULL DEFAULT 0,
  direction TEXT NOT NULL DEFAULT 'out', -- 'in' or 'out'
  counterparty TEXT,
  reference TEXT,
  description TEXT,
  raw_text TEXT, -- original extracted text
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'confirmed', 'dismissed'
  confirmed_category TEXT,
  linked_project_id UUID REFERENCES public.projects(id),
  linked_expense_id UUID REFERENCES public.expenses(id),
  linked_invoice_id UUID REFERENCES public.invoices(id),
  is_recurring BOOLEAN DEFAULT false,
  recurring_label TEXT, -- 'salary', 'rent', 'subscription'
  confirmed_by UUID,
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.pending_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can manage pending transactions"
  ON public.pending_transactions FOR ALL TO authenticated
  USING (public.is_company_member(company_id))
  WITH CHECK (public.is_company_member(company_id));

-- =============================================
-- C) NOTIFICATION PREFERENCES (WhatsApp)
-- =============================================
CREATE TABLE public.notification_preferences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  user_id UUID NOT NULL,
  whatsapp_number TEXT,
  whatsapp_enabled BOOLEAN NOT NULL DEFAULT false,
  muted_categories TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(company_id, user_id)
);

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own notification preferences"
  ON public.notification_preferences FOR ALL TO authenticated
  USING (auth.uid() = user_id AND public.is_company_member(company_id))
  WITH CHECK (auth.uid() = user_id AND public.is_company_member(company_id));

CREATE TABLE public.notification_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  user_id UUID NOT NULL,
  channel TEXT NOT NULL DEFAULT 'whatsapp',
  category TEXT NOT NULL, -- 'compliance', 'receipt', 'milestone', 'runway', 'payroll'
  message TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'queued' -- 'queued', 'sent', 'failed'
);

ALTER TABLE public.notification_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view notification logs"
  ON public.notification_log FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

CREATE POLICY "System can insert notification logs"
  ON public.notification_log FOR INSERT TO authenticated
  WITH CHECK (public.is_company_member(company_id));

-- =============================================
-- D) COMPLIANCE PROFILE ON COMPANIES
-- =============================================
ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS entity_type TEXT,
  ADD COLUMN IF NOT EXISTS registration_state TEXT,
  ADD COLUMN IF NOT EXISTS gst_registered BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS employee_range TEXT DEFAULT '0',
  ADD COLUMN IF NOT EXISTS pays_salaries BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_csr_grant BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS compliance_seeded BOOLEAN DEFAULT false;
