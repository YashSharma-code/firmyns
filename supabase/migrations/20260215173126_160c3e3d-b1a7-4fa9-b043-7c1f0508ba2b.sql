
-- Add funding_type to projects (CSR, Equity, Debt, Revenue, Bootstrap, Grant, Other)
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS funding_type text DEFAULT 'other';

-- Add is_capital flag to expenses for runway calculation
ALTER TABLE public.expenses ADD COLUMN IF NOT EXISTS is_capital boolean DEFAULT false;

-- Comment for clarity
COMMENT ON COLUMN public.projects.funding_type IS 'Type of funding: csr, equity, debt, revenue, bootstrap, grant, other';
COMMENT ON COLUMN public.expenses.is_capital IS 'Capital expenditure flag - excluded from operational burn/runway calculation';
