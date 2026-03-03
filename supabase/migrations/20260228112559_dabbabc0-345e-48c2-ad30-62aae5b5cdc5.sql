
-- Fix data_room_access_log INSERT policy: currently blocks all inserts (condition: false)
-- Replace with policy allowing inserts via the security definer function log_data_room_access
-- or by authenticated company members

DROP POLICY IF EXISTS "dra_insert_authenticated" ON public.data_room_access_log;

-- Allow inserts by company members (for internal logging)
CREATE POLICY "dra_insert_company_member"
  ON public.data_room_access_log
  FOR INSERT
  TO authenticated
  WITH CHECK (is_company_member(company_id));
