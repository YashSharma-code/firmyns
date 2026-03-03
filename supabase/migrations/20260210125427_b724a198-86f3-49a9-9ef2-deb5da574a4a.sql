
-- Fix permissive INSERT policy on companies: require authentication
drop policy "Admins can insert companies" on public.companies;
create policy "Authenticated users can create companies" on public.companies for insert with check (auth.uid() is not null);
