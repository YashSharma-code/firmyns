
-- Add timeline and required documents columns to regulatory_licenses
ALTER TABLE public.regulatory_licenses
  ADD COLUMN IF NOT EXISTS estimated_timeline_days integer,
  ADD COLUMN IF NOT EXISTS required_documents jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS documents_uploaded jsonb DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.regulatory_licenses.estimated_timeline_days IS 'Tentative number of days to obtain the license';
COMMENT ON COLUMN public.regulatory_licenses.required_documents IS 'Array of {name, description, is_public} objects listing documents needed';
COMMENT ON COLUMN public.regulatory_licenses.documents_uploaded IS 'Array of {name, uploaded_at} objects tracking which docs have been provided';
