
-- =====================================================
-- 1. BOARD MEETINGS MODULE
-- =====================================================
CREATE TABLE public.board_meetings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  title TEXT NOT NULL,
  meeting_date DATE NOT NULL,
  meeting_time TIME,
  location TEXT,
  meeting_type TEXT NOT NULL DEFAULT 'board', -- board, agm, egm, committee
  status TEXT NOT NULL DEFAULT 'scheduled', -- scheduled, completed, cancelled
  agenda TEXT,
  minutes_path TEXT,
  resolution_text TEXT,
  attendees TEXT[],
  reminder_days INTEGER DEFAULT 7,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.board_meetings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can manage board meetings"
  ON public.board_meetings FOR ALL
  USING (is_company_member(company_id))
  WITH CHECK (is_company_member(company_id));

-- =====================================================
-- 2. ENHANCED AUDIT TRAIL - field-level change tracking
-- =====================================================
CREATE TABLE public.change_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  field_name TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT,
  changed_by UUID,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.change_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view change log"
  ON public.change_log FOR SELECT
  USING (is_company_member(company_id));

CREATE POLICY "Members can insert change log"
  ON public.change_log FOR INSERT
  WITH CHECK (is_company_member(company_id));

-- =====================================================
-- 3. SOFT DELETE SUPPORT
-- =====================================================
-- Add is_deleted and deleted_at to key financial tables
ALTER TABLE public.expenses ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.expenses ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE public.expenses ADD COLUMN IF NOT EXISTS deleted_by UUID;

ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS deleted_by UUID;

ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS deleted_by UUID;

-- Document versioning
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS parent_document_id UUID REFERENCES public.documents(id);

-- Document categories for structured repository
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'other';
-- categories: statutory, financial, contracts, employees, ip, audit, csr, other

-- =====================================================
-- 4. DOWNLOAD ACTIVITY LOGGING
-- =====================================================
CREATE TABLE public.download_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  user_id UUID NOT NULL,
  entity_type TEXT NOT NULL, -- document, report, export
  entity_id UUID,
  file_name TEXT,
  action TEXT NOT NULL DEFAULT 'download', -- download, export, print
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.download_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view download log"
  ON public.download_log FOR SELECT
  USING (is_company_member(company_id));

CREATE POLICY "Members can insert download log"
  ON public.download_log FOR INSERT
  WITH CHECK (is_company_member(company_id));

-- =====================================================
-- 5. SESSION MANAGEMENT
-- =====================================================
CREATE TABLE public.user_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  last_activity TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip_address TEXT,
  user_agent TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own sessions"
  ON public.user_sessions FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- =====================================================
-- 6. PROOF ATTACHMENTS for expenses
-- =====================================================
ALTER TABLE public.expenses ADD COLUMN IF NOT EXISTS proof_document_id UUID REFERENCES public.documents(id);
ALTER TABLE public.expense_payments ADD COLUMN IF NOT EXISTS proof_document_id UUID REFERENCES public.documents(id);
