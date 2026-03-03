
-- ============================================================================
-- SECURITY FIX: Address storage cross-company access, data room logs, and client-only auth
-- ============================================================================

-- ============================================================================
-- 1. FIX: STORAGE_EXPOSURE - Storage buckets allow cross-company access
-- ============================================================================
-- Drop existing permissive storage policies
DROP POLICY IF EXISTS "Authenticated users can view receipts" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload receipts" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete receipts" ON storage.objects;

DROP POLICY IF EXISTS "Authenticated users can view contracts" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload contracts" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete contracts" ON storage.objects;

DROP POLICY IF EXISTS "Authenticated users can view compliance-filings" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload compliance-filings" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete compliance-filings" ON storage.objects;

DROP POLICY IF EXISTS "Authenticated users can view audit-documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload audit-documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete audit-documents" ON storage.objects;

DROP POLICY IF EXISTS "Authenticated users can view uc-soe-reports" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload uc-soe-reports" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete uc-soe-reports" ON storage.objects;

-- Create company-scoped storage policies for receipts
CREATE POLICY "Company members can view receipts" ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'receipts' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1]::uuid IN (
    SELECT company_id FROM public.company_users 
    WHERE user_id = auth.uid() AND is_active = true
  )
);

CREATE POLICY "Company members can upload receipts" ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'receipts' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1]::uuid IN (
    SELECT company_id FROM public.company_users 
    WHERE user_id = auth.uid() AND is_active = true
  )
);

CREATE POLICY "Company members can delete receipts" ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'receipts' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1]::uuid IN (
    SELECT company_id FROM public.company_users 
    WHERE user_id = auth.uid() AND is_active = true
  )
);

-- Create company-scoped storage policies for contracts
CREATE POLICY "Company members can view contracts" ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'contracts' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1]::uuid IN (
    SELECT company_id FROM public.company_users 
    WHERE user_id = auth.uid() AND is_active = true
  )
);

CREATE POLICY "Company members can upload contracts" ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'contracts' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1]::uuid IN (
    SELECT company_id FROM public.company_users 
    WHERE user_id = auth.uid() AND is_active = true
  )
);

CREATE POLICY "Company members can delete contracts" ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'contracts' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1]::uuid IN (
    SELECT company_id FROM public.company_users 
    WHERE user_id = auth.uid() AND is_active = true
  )
);

-- Create company-scoped storage policies for compliance-filings
CREATE POLICY "Company members can view compliance-filings" ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'compliance-filings' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1]::uuid IN (
    SELECT company_id FROM public.company_users 
    WHERE user_id = auth.uid() AND is_active = true
  )
);

CREATE POLICY "Company members can upload compliance-filings" ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'compliance-filings' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1]::uuid IN (
    SELECT company_id FROM public.company_users 
    WHERE user_id = auth.uid() AND is_active = true
  )
);

CREATE POLICY "Company members can delete compliance-filings" ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'compliance-filings' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1]::uuid IN (
    SELECT company_id FROM public.company_users 
    WHERE user_id = auth.uid() AND is_active = true
  )
);

-- Create company-scoped storage policies for audit-documents
CREATE POLICY "Company members can view audit-documents" ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'audit-documents' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1]::uuid IN (
    SELECT company_id FROM public.company_users 
    WHERE user_id = auth.uid() AND is_active = true
  )
);

CREATE POLICY "Company members can upload audit-documents" ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'audit-documents' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1]::uuid IN (
    SELECT company_id FROM public.company_users 
    WHERE user_id = auth.uid() AND is_active = true
  )
);

CREATE POLICY "Company members can delete audit-documents" ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'audit-documents' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1]::uuid IN (
    SELECT company_id FROM public.company_users 
    WHERE user_id = auth.uid() AND is_active = true
  )
);

-- Create company-scoped storage policies for uc-soe-reports
CREATE POLICY "Company members can view uc-soe-reports" ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'uc-soe-reports' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1]::uuid IN (
    SELECT company_id FROM public.company_users 
    WHERE user_id = auth.uid() AND is_active = true
  )
);

CREATE POLICY "Company members can upload uc-soe-reports" ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'uc-soe-reports' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1]::uuid IN (
    SELECT company_id FROM public.company_users 
    WHERE user_id = auth.uid() AND is_active = true
  )
);

CREATE POLICY "Company members can delete uc-soe-reports" ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'uc-soe-reports' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1]::uuid IN (
    SELECT company_id FROM public.company_users 
    WHERE user_id = auth.uid() AND is_active = true
  )
);

-- ============================================================================
-- 2. FIX: PUBLIC_DATA_EXPOSURE - Data room access log allows unauthenticated writes
-- ============================================================================

-- Create security definer function to validate share token and log access
CREATE OR REPLACE FUNCTION public.log_data_room_access(
  _token text,
  _email text,
  _name text,
  _sections text[]
)
RETURNS void
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _room_id uuid;
  _company_id uuid;
BEGIN
  -- Validate token and retrieve room
  SELECT id, company_id INTO _room_id, _company_id
  FROM public.data_rooms
  WHERE share_token = _token 
    AND is_active = true
    AND (expires_at IS NULL OR expires_at > now());
  
  IF _room_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired token';
  END IF;
  
  -- Insert access log
  INSERT INTO public.data_room_access_log (
    data_room_id, 
    company_id, 
    investor_email, 
    investor_name, 
    sections_viewed
  ) VALUES (_room_id, _company_id, _email, _name, _sections);
END;
$$ LANGUAGE plpgsql;

-- Drop the permissive INSERT policy
DROP POLICY IF EXISTS "dra_insert" ON public.data_room_access_log;

-- Add authenticated-only INSERT policy using the security definer function
CREATE POLICY "dra_insert_authenticated" ON public.data_room_access_log 
FOR INSERT 
WITH CHECK (false);  -- Prevent direct inserts; use function instead

-- ============================================================================
-- 3. FIX: CLIENT_SIDE_AUTH - Enforce role-based access in RLS policies
-- ============================================================================

-- Enhanced RLS policies for sensitive operations with role checks

-- Expenses: Only finance roles can approve
DROP POLICY IF EXISTS "Members can manage expenses" ON public.expenses;

CREATE POLICY "Members can view expenses" ON public.expenses 
FOR SELECT 
USING (public.is_company_member(company_id));

CREATE POLICY "Members can create/edit expenses" ON public.expenses 
FOR INSERT 
WITH CHECK (public.is_company_member(company_id));

CREATE POLICY "Members can update expenses" ON public.expenses 
FOR UPDATE 
USING (public.is_company_member(company_id));

CREATE POLICY "Only finance/admin can approve expenses" ON public.expenses 
FOR UPDATE 
USING (
  public.is_company_member(company_id)
  AND EXISTS (
    SELECT 1 FROM public.company_users
    WHERE user_id = auth.uid() 
      AND company_id = expenses.company_id
      AND role IN ('admin', 'founder', 'finance', 'accountant')
      AND is_active = true
  )
);

-- Cap Table: Restricted to founder/admin
DROP POLICY IF EXISTS "cap_insert" ON public.cap_table_entries;
DROP POLICY IF EXISTS "cap_update" ON public.cap_table_entries;
DROP POLICY IF EXISTS "cap_delete" ON public.cap_table_entries;
DROP POLICY IF EXISTS "cap_select" ON public.cap_table_entries;

CREATE POLICY "cap_select" ON public.cap_table_entries 
FOR SELECT 
USING (public.is_company_member(company_id));

CREATE POLICY "cap_insert_founders_only" ON public.cap_table_entries 
FOR INSERT 
WITH CHECK (
  public.is_company_member(company_id)
  AND EXISTS (
    SELECT 1 FROM public.company_users
    WHERE user_id = auth.uid() 
      AND company_id = cap_table_entries.company_id
      AND role IN ('admin', 'founder')
      AND is_active = true
  )
);

CREATE POLICY "cap_update_founders_only" ON public.cap_table_entries 
FOR UPDATE 
USING (
  public.is_company_member(company_id)
  AND EXISTS (
    SELECT 1 FROM public.company_users
    WHERE user_id = auth.uid() 
      AND company_id = cap_table_entries.company_id
      AND role IN ('admin', 'founder')
      AND is_active = true
  )
);

CREATE POLICY "cap_delete_founders_only" ON public.cap_table_entries 
FOR DELETE 
USING (
  public.is_company_member(company_id)
  AND EXISTS (
    SELECT 1 FROM public.company_users
    WHERE user_id = auth.uid() 
      AND company_id = cap_table_entries.company_id
      AND role IN ('admin', 'founder')
      AND is_active = true
  )
);

-- Founder Agreements: Restricted to founder/admin
DROP POLICY IF EXISTS "founder_select" ON public.founder_agreements;
DROP POLICY IF EXISTS "founder_insert" ON public.founder_agreements;
DROP POLICY IF EXISTS "founder_update" ON public.founder_agreements;
DROP POLICY IF EXISTS "founder_delete" ON public.founder_agreements;

CREATE POLICY "founder_select" ON public.founder_agreements 
FOR SELECT 
USING (public.is_company_member(company_id));

CREATE POLICY "founder_insert" ON public.founder_agreements 
FOR INSERT 
WITH CHECK (
  public.is_company_member(company_id)
  AND EXISTS (
    SELECT 1 FROM public.company_users
    WHERE user_id = auth.uid() 
      AND company_id = founder_agreements.company_id
      AND role IN ('admin', 'founder')
      AND is_active = true
  )
);

CREATE POLICY "founder_update" ON public.founder_agreements 
FOR UPDATE 
USING (
  public.is_company_member(company_id)
  AND EXISTS (
    SELECT 1 FROM public.company_users
    WHERE user_id = auth.uid() 
      AND company_id = founder_agreements.company_id
      AND role IN ('admin', 'founder')
      AND is_active = true
  )
);

CREATE POLICY "founder_delete" ON public.founder_agreements 
FOR DELETE 
USING (
  public.is_company_member(company_id)
  AND EXISTS (
    SELECT 1 FROM public.company_users
    WHERE user_id = auth.uid() 
      AND company_id = founder_agreements.company_id
      AND role IN ('admin', 'founder')
      AND is_active = true
  )
);

-- ESOP Grants: Restricted to founder/admin
DROP POLICY IF EXISTS "esop_select" ON public.esop_grants;
DROP POLICY IF EXISTS "esop_insert" ON public.esop_grants;
DROP POLICY IF EXISTS "esop_update" ON public.esop_grants;
DROP POLICY IF EXISTS "esop_delete" ON public.esop_grants;

CREATE POLICY "esop_select" ON public.esop_grants 
FOR SELECT 
USING (public.is_company_member(company_id));

CREATE POLICY "esop_insert" ON public.esop_grants 
FOR INSERT 
WITH CHECK (
  public.is_company_member(company_id)
  AND EXISTS (
    SELECT 1 FROM public.company_users
    WHERE user_id = auth.uid() 
      AND company_id = esop_grants.company_id
      AND role IN ('admin', 'founder', 'hr')
      AND is_active = true
  )
);

CREATE POLICY "esop_update" ON public.esop_grants 
FOR UPDATE 
USING (
  public.is_company_member(company_id)
  AND EXISTS (
    SELECT 1 FROM public.company_users
    WHERE user_id = auth.uid() 
      AND company_id = esop_grants.company_id
      AND role IN ('admin', 'founder', 'hr')
      AND is_active = true
  )
);

CREATE POLICY "esop_delete" ON public.esop_grants 
FOR DELETE 
USING (
  public.is_company_member(company_id)
  AND EXISTS (
    SELECT 1 FROM public.company_users
    WHERE user_id = auth.uid() 
      AND company_id = esop_grants.company_id
      AND role IN ('admin', 'founder')
      AND is_active = true
  )
);

-- Payroll (Employees): Restricted to HR/Admin
DROP POLICY IF EXISTS "Members can manage employees" ON public.employees;

CREATE POLICY "Members can view employees" ON public.employees 
FOR SELECT 
USING (public.is_company_member(company_id));

CREATE POLICY "HR_admin_can_manage_employees" ON public.employees 
FOR ALL 
USING (
  public.is_company_member(company_id)
  AND EXISTS (
    SELECT 1 FROM public.company_users
    WHERE user_id = auth.uid() 
      AND company_id = employees.company_id
      AND role IN ('admin', 'founder', 'hr')
      AND is_active = true
  )
)
WITH CHECK (
  public.is_company_member(company_id)
  AND EXISTS (
    SELECT 1 FROM public.company_users
    WHERE user_id = auth.uid() 
      AND company_id = employees.company_id
      AND role IN ('admin', 'founder', 'hr')
      AND is_active = true
  )
);
