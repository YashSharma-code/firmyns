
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
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    gt.id,
    COALESCE(gt.title, gt.tranche_name, 'Tranche')::text AS tranche_title,
    gt.tranche_number,
    COALESCE(gt.received_amount, 0) AS tranche_received,
    COALESCE(
      -- Primary: tranche_expenditures
      NULLIF(te_spent.total, 0),
      -- Fallback: sum paid_amount from expenses linked to the grant's project
      exp_spent.total,
      0
    ) AS tranche_spent,
    CASE
      WHEN COALESCE(gt.received_amount, 0) > 0
        THEN ROUND(
          (COALESCE(NULLIF(te_spent.total, 0), exp_spent.total, 0) / gt.received_amount) * 100,
          2
        )
      ELSE 0
    END AS utilization_percent,
    COALESCE(gt.received_amount, 0) - COALESCE(NULLIF(te_spent.total, 0), exp_spent.total, 0) AS remaining_amount,
    COALESCE(NULLIF(te_spent.total, 0), exp_spent.total, 0) > COALESCE(gt.received_amount, 0) AS is_overutilized
  FROM public.grant_tranches gt
  LEFT JOIN public.grants g ON g.id = gt.grant_id
  LEFT JOIN LATERAL (
    SELECT SUM(te.amount) AS total
    FROM public.tranche_expenditures te
    WHERE te.tranche_id = gt.id
  ) te_spent ON true
  LEFT JOIN LATERAL (
    SELECT SUM(e.paid_amount) AS total
    FROM public.expenses e
    WHERE e.company_id = _company_id
      AND e.project_id = g.project_id
      AND e.is_deleted = false
      AND e.is_voided = false
      AND e.paid_amount > 0
  ) exp_spent ON true
  WHERE gt.company_id = _company_id
    AND gt.status = 'current'
    AND (_program_id IS NULL OR gt.program_id = _program_id)
    AND (_project_id IS NULL OR g.project_id = _project_id)
  LIMIT 1;
END;
$$;
