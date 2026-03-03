import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface GrantUtilizationData {
  current_tranche_id: string | null;
  tranche_title: string;
  tranche_number: number;
  tranche_received: number;
  tranche_spent: number;
  utilization_percent: number;
  remaining_amount: number;
  is_overutilized: boolean;
  has_current_tranche: boolean;
  loading: boolean;
}

const EMPTY: GrantUtilizationData = {
  current_tranche_id: null,
  tranche_title: "",
  tranche_number: 0,
  tranche_received: 0,
  tranche_spent: 0,
  utilization_percent: 0,
  remaining_amount: 0,
  is_overutilized: false,
  has_current_tranche: false,
  loading: true,
};

export function useGrantUtilization(companyId: string | undefined, programId?: string, projectId?: string) {
  const [data, setData] = useState<GrantUtilizationData>(EMPTY);

  useEffect(() => {
    if (!companyId) {
      setData({ ...EMPTY, loading: false });
      return;
    }

    const load = async () => {
      const { data: rows, error } = await supabase.rpc("get_grant_utilization", {
        _company_id: companyId,
        _program_id: programId,
        _project_id: projectId,
      });

      if (error || !rows || rows.length === 0) {
        setData({ ...EMPTY, loading: false, has_current_tranche: false });
        return;
      }

      const r = rows[0];
      setData({
        current_tranche_id: r.current_tranche_id,
        tranche_title: r.tranche_title ?? "Tranche",
        tranche_number: r.tranche_number ?? 0,
        tranche_received: Number(r.tranche_received ?? 0),
        tranche_spent: Number(r.tranche_spent ?? 0),
        utilization_percent: Number(r.utilization_percent ?? 0),
        remaining_amount: Number(r.remaining_amount ?? 0),
        is_overutilized: Boolean(r.is_overutilized),
        has_current_tranche: true,
        loading: false,
      });
    };

    load();
  }, [companyId, programId, projectId]);

  return data;
}
