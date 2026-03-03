
-- Update get_grant_utilization to support project-based lookups via grants table
CREATE OR REPLACE FUNCTION public.get_grant_utilization(
  _company_id uuid,
  _program_id uuid DEFAULT NULL,
  _project_id uuid DEFAULT NULL
)
RETURNS TABLE(
  current_tranche_id uuid,
  tranche_title text,
  tranche_number integer,
  tranche_received numeric,
  tranche_spent numeric,
  utilization_percent numeric,
  remaining_amount numeric,
  is_overutilized boolean
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT
    gt.id,
    COALESCE(gt.title, gt.tranche_name, 'Tranche') AS tranche_title,
    gt.tranche_number,
    COALESCE(gt.received_amount, 0),
    COALESCE(spent.total, 0),
    CASE
      WHEN COALESCE(gt.received_amount, 0) > 0
        THEN ROUND((COALESCE(spent.total, 0) / gt.received_amount) * 100, 2)
      ELSE 0
    END,
    COALESCE(gt.received_amount, 0) - COALESCE(spent.total, 0),
    COALESCE(spent.total, 0) > COALESCE(gt.received_amount, 0)
  FROM public.grant_tranches gt
  LEFT JOIN public.grants g ON g.id = gt.grant_id
  LEFT JOIN LATERAL (
    SELECT SUM(te.amount) AS total
    FROM public.tranche_expenditures te
    WHERE te.tranche_id = gt.id
  ) spent ON true
  WHERE gt.company_id = _company_id
    AND gt.status = 'current'
    AND (_program_id IS NULL OR gt.program_id = _program_id)
    AND (_project_id IS NULL OR g.project_id = _project_id)
  LIMIT 1;
END;
$$;
