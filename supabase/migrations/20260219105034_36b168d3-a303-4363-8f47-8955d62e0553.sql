
-- Drop the old 2-parameter overload to avoid ambiguity
DROP FUNCTION IF EXISTS public.get_grant_utilization(uuid, uuid);
