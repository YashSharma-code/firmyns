-- Usage tracking table for platform analytics
CREATE TABLE public.platform_usage_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
  user_id uuid NOT NULL,
  event_type text NOT NULL,
  event_detail text,
  created_at timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE public.platform_usage_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super admins can read all usage logs"
ON public.platform_usage_log FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Users can insert their own usage logs"
ON public.platform_usage_log FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_usage_log_company ON public.platform_usage_log(company_id);
CREATE INDEX idx_usage_log_event ON public.platform_usage_log(event_type);
CREATE INDEX idx_usage_log_created ON public.platform_usage_log(created_at DESC);