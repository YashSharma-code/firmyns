-- ═══════════════════════════════════════════
-- 1. SUBSCRIPTION PLANS & COMPANY CREDITS
-- ═══════════════════════════════════════════

CREATE TABLE public.subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  display_name text NOT NULL,
  price_monthly numeric DEFAULT 0,
  max_users integer DEFAULT 3,
  storage_gb numeric DEFAULT 0.5,
  monthly_credits integer DEFAULT 100,
  daily_credits integer DEFAULT 5,
  daily_credits_monthly_cap integer DEFAULT 30,
  ai_queries_monthly integer DEFAULT 20,
  max_projects integer DEFAULT 1,
  features jsonb DEFAULT '{}',
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read plans" ON public.subscription_plans FOR SELECT TO authenticated USING (true);

-- Seed the four tiers
INSERT INTO public.subscription_plans (name, display_name, price_monthly, max_users, storage_gb, monthly_credits, daily_credits, daily_credits_monthly_cap, ai_queries_monthly, max_projects, sort_order, features) VALUES
  ('starter', 'Starter', 0, 3, 0.5, 100, 5, 30, 20, 1, 1, '{"compliance_modules":"basic","support":"community","data_room":false,"audit_export":false,"sso":false}'),
  ('growth', 'Growth', 1999, 10, 5, 1000, 15, 450, 200, 5, 2, '{"compliance_modules":"all","support":"email_48h","data_room":false,"audit_export":true,"sso":false}'),
  ('scale', 'Scale', 5999, 30, 25, 5000, 50, 1500, 1000, -1, 3, '{"compliance_modules":"all_with_alerts","support":"priority_12h","data_room":true,"audit_export":true,"sso":false}'),
  ('enterprise', 'Enterprise', 0, -1, -1, -1, -1, -1, -1, -1, 4, '{"compliance_modules":"all_custom","support":"dedicated_csm","data_room":true,"audit_export":true,"sso":true}');

-- Company subscription assignment
CREATE TABLE public.company_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL UNIQUE,
  plan_id uuid REFERENCES public.subscription_plans(id) NOT NULL,
  status text DEFAULT 'active' NOT NULL,
  is_early_adopter boolean DEFAULT false,
  started_at timestamptz DEFAULT now(),
  expires_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.company_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Company members can read own subscription" ON public.company_subscriptions FOR SELECT TO authenticated USING (public.is_company_member(company_id));
CREATE POLICY "Super admins can manage subscriptions" ON public.company_subscriptions FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'super_admin'));

-- Credit ledger per company
CREATE TABLE public.company_credits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
  credit_type text NOT NULL, -- 'monthly', 'daily', 'purchased', 'bonus'
  credits_total integer NOT NULL DEFAULT 0,
  credits_used integer NOT NULL DEFAULT 0,
  period_start date NOT NULL,
  period_end date NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.company_credits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Company members can read own credits" ON public.company_credits FOR SELECT TO authenticated USING (public.is_company_member(company_id));
CREATE POLICY "Super admins can manage credits" ON public.company_credits FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "System can insert credits" ON public.company_credits FOR INSERT TO authenticated WITH CHECK (public.is_company_member(company_id));

CREATE INDEX idx_company_credits_company ON public.company_credits(company_id);
CREATE INDEX idx_company_credits_period ON public.company_credits(period_start, period_end);

-- Credit usage log
CREATE TABLE public.credit_usage_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
  user_id uuid NOT NULL,
  action text NOT NULL,
  credits_consumed integer NOT NULL DEFAULT 1,
  description text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.credit_usage_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Company members can read own usage" ON public.credit_usage_log FOR SELECT TO authenticated USING (public.is_company_member(company_id));
CREATE POLICY "Users can log own usage" ON public.credit_usage_log FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Super admins can read all usage" ON public.credit_usage_log FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'super_admin'));

-- ═══════════════════════════════════════════
-- 2. MODULE-LEVEL DATA SHARING CONSENT
-- ═══════════════════════════════════════════

CREATE TABLE public.data_sharing_consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
  granted_to_user_id uuid NOT NULL,
  granted_to_role_type text NOT NULL, -- 'super_admin', 'incubator_admin', 'investor', 'funding_reviewer'
  module text NOT NULL, -- 'finance', 'compliance', 'milestones', 'documents', 'ownership', 'payroll', 'governance'
  can_view boolean DEFAULT true,
  can_export boolean DEFAULT false,
  granted_by uuid NOT NULL,
  granted_at timestamptz DEFAULT now(),
  revoked_at timestamptz,
  is_active boolean DEFAULT true,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.data_sharing_consents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Company admins can manage consents" ON public.data_sharing_consents FOR ALL TO authenticated USING (public.is_company_member(company_id));
CREATE POLICY "Granted users can read their consents" ON public.data_sharing_consents FOR SELECT TO authenticated USING (granted_to_user_id = auth.uid() AND is_active = true);
CREATE POLICY "Super admins can read all consents" ON public.data_sharing_consents FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'super_admin'));

CREATE INDEX idx_data_sharing_company ON public.data_sharing_consents(company_id);
CREATE INDEX idx_data_sharing_granted_to ON public.data_sharing_consents(granted_to_user_id);

-- ═══════════════════════════════════════════
-- 3. STAKEHOLDER REGISTRATION REQUESTS
-- ═══════════════════════════════════════════

CREATE TABLE public.stakeholder_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  email text NOT NULL,
  full_name text NOT NULL,
  organization_name text,
  role_type text NOT NULL, -- 'incubator_admin', 'investor', 'funding_reviewer', 'mentor'
  status text DEFAULT 'pending' NOT NULL, -- 'pending', 'approved', 'rejected'
  approved_by uuid,
  approved_at timestamptz,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.stakeholder_registrations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own registration" ON public.stakeholder_registrations FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can insert own registration" ON public.stakeholder_registrations FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Super admins can manage all registrations" ON public.stakeholder_registrations FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'super_admin'));