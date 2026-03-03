
-- #11: CERT-In incident reporting table
CREATE TABLE IF NOT EXISTS public.security_incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  reported_by uuid NOT NULL,
  incident_type text NOT NULL DEFAULT 'data_breach',
  severity text NOT NULL DEFAULT 'medium',
  title text NOT NULL,
  description text,
  affected_systems text,
  affected_users_count integer DEFAULT 0,
  discovery_time timestamptz NOT NULL DEFAULT now(),
  reported_to_cert_in boolean DEFAULT false,
  cert_in_reference text,
  status text NOT NULL DEFAULT 'open',
  resolution_notes text,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.security_incidents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company admins can manage incidents"
  ON public.security_incidents
  FOR ALL
  TO authenticated
  USING (
    is_company_member(company_id) AND (
      has_role(auth.uid(), 'founder') OR
      has_role(auth.uid(), 'admin') OR
      has_role(auth.uid(), 'super_admin')
    )
  )
  WITH CHECK (
    is_company_member(company_id) AND (
      has_role(auth.uid(), 'founder') OR
      has_role(auth.uid(), 'admin') OR
      has_role(auth.uid(), 'super_admin')
    )
  );

-- #12: Data retention config table
CREATE TABLE IF NOT EXISTS public.data_retention_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) UNIQUE,
  retention_days integer NOT NULL DEFAULT 90,
  auto_purge_enabled boolean NOT NULL DEFAULT false,
  last_purge_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.data_retention_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company admins can manage retention config"
  ON public.data_retention_config
  FOR ALL
  TO authenticated
  USING (
    is_company_member(company_id) AND (
      has_role(auth.uid(), 'founder') OR
      has_role(auth.uid(), 'admin') OR
      has_role(auth.uid(), 'super_admin')
    )
  )
  WITH CHECK (
    is_company_member(company_id) AND (
      has_role(auth.uid(), 'founder') OR
      has_role(auth.uid(), 'admin') OR
      has_role(auth.uid(), 'super_admin')
    )
  );
