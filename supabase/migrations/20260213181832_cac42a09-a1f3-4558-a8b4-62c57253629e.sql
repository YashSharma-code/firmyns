
-- Add date-driven fields to milestones table
ALTER TABLE public.milestones
  ADD COLUMN IF NOT EXISTS start_date date,
  ADD COLUMN IF NOT EXISTS end_date date,
  ADD COLUMN IF NOT EXISTS completion_date date,
  ADD COLUMN IF NOT EXISTS remarks text;

-- Update existing milestones: convert quarter-based to dates using project start_date
-- For milestones that have start_quarter/end_quarter but no start_date/end_date,
-- we'll compute them from the project's start_date
UPDATE public.milestones m
SET start_date = p.start_date + ((
  CASE WHEN m.start_quarter IS NOT NULL THEN
    (CAST(SUBSTRING(m.start_quarter FROM 2 FOR 1) AS integer) - 1) * 4 +
    (CAST(SUBSTRING(m.start_quarter FROM 4 FOR 1) AS integer) - 1)
  ELSE 0 END
) * INTERVAL '3 months')::interval,
end_date = p.start_date + ((
  CASE WHEN m.end_quarter IS NOT NULL THEN
    (CAST(SUBSTRING(m.end_quarter FROM 2 FOR 1) AS integer) - 1) * 4 +
    (CAST(SUBSTRING(m.end_quarter FROM 4 FOR 1) AS integer))
  ELSE 1 END
) * INTERVAL '3 months' - INTERVAL '1 day')::interval
FROM public.projects p
WHERE m.project_id = p.id
  AND m.start_date IS NULL
  AND p.start_date IS NOT NULL;

-- Add project duration_months column if not exists
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS duration_months integer DEFAULT 48;

-- Calculate duration from existing start/end dates
UPDATE public.projects
SET duration_months = EXTRACT(YEAR FROM AGE(end_date, start_date)) * 12 + EXTRACT(MONTH FROM AGE(end_date, start_date))
WHERE start_date IS NOT NULL AND end_date IS NOT NULL AND duration_months IS NULL;
