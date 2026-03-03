
-- Step 1: Just add the enum values
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'incubator_admin';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'funding_reviewer';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'super_admin';
