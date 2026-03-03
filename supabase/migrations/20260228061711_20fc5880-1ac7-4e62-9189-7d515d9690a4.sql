ALTER TABLE public.stakeholder_registrations 
  ADD COLUMN IF NOT EXISTS invited_by_admin boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS notes text;