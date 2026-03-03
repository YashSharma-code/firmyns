import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useToast } from "@/hooks/use-toast";

export type AIInsightMode =
  | "cashflow_forecast"
  | "smart_categorize"
  | "invoice_prediction"
  | "compliance_risk"
  | "document_expiry"
  | "board_agenda"
  | "regulatory_alerts"
  | "smart_reconciliation"
  | "recurring_patterns"
  | "guided_actions"
  | "auto_fill"
  | "readiness_coach"
  | "digest";

interface UseAIInsightOptions {
  mode: AIInsightMode;
  autoLoad?: boolean;
}

export function useAIInsight<T = any>({ mode }: UseAIInsightOptions) {
  const { company } = useCompany();
  const { toast } = useToast();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (context?: Record<string, any>) => {
    if (!company) return null;
    setLoading(true);
    setError(null);
    try {
      const { data: result, error: fnError } = await supabase.functions.invoke("ai-insights", {
        body: { mode, company_id: company.id, context: context || {} },
      });
      if (fnError) throw new Error(fnError.message);
      if (result?.error) throw new Error(result.error);
      setData(result?.data ?? result);
      return result?.data ?? result;
    } catch (err: any) {
      const msg = err.message || "AI analysis failed";
      setError(msg);
      toast({ title: "AI Error", description: msg, variant: "destructive" });
      return null;
    } finally {
      setLoading(false);
    }
  }, [company, mode, toast]);

  return { data, loading, error, run };
}
