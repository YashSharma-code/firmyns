import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth";

interface Company {
  id: string;
  name: string;
  gstin: string | null;
  address: string | null;
  currency: string;
  trade_name?: string | null;
  cin?: string | null;
  pan?: string | null;
  website?: string | null;
  email?: string | null;
  phone?: string | null;
  registered_address?: string | null;
  corporate_office_address?: string | null;
  logo_url?: string | null;
  letterhead_url?: string | null;
  signature_block?: string | null;
  gst_state?: string | null;
  financial_year_start_month?: number;
  entity_type?: string | null;
  registration_state?: string | null;
  employee_range?: string | null;
  industry_type?: string | null;
  gst_registered?: boolean | null;
  pays_salaries?: boolean | null;
  has_csr_grant?: boolean | null;
  compliance_seeded?: boolean | null;
  onboarding_status?: string;
  max_users?: number;
}

interface CompanyContextType {
  company: Company | null;
  companies: Company[];
  loading: boolean;
  setCompanyId: (id: string) => void;
  refetch: () => void;
}

const CompanyContext = createContext<CompanyContextType>({
  company: null,
  companies: [],
  loading: true,
  setCompanyId: () => {},
  refetch: () => {},
});

export const useCompany = () => useContext(CompanyContext);

export function CompanyProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchCompanies = async () => {
    if (!user) { setCompanies([]); setLoading(false); return; }
    // Only fetch companies the user is a member of
    const { data: memberships } = await supabase
      .from("company_users")
      .select("company_id")
      .eq("user_id", user.id)
      .eq("is_active", true);
    const companyIds = (memberships ?? []).map(m => m.company_id);
    if (companyIds.length === 0) { setCompanies([]); setLoading(false); return; }
    const { data } = await supabase
      .from("companies")
      .select("*")
      .in("id", companyIds);
    const list = (data ?? []) as Company[];
    setCompanies(list);
    if (list.length && !selectedId) setSelectedId(list[0].id);
    setLoading(false);
  };

  useEffect(() => { fetchCompanies(); }, [user]);

  const company = companies.find(c => c.id === selectedId) ?? null;

  return (
    <CompanyContext.Provider value={{ company, companies, loading, setCompanyId: setSelectedId, refetch: fetchCompanies }}>
      {children}
    </CompanyContext.Provider>
  );
}
