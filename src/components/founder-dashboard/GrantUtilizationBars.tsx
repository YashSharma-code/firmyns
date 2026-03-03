import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Target } from "lucide-react";

interface ProjectGrant {
  projectId: string;
  projectName: string;
  sanctioned: number;
  released: number;
  spent: number;
  heads: { name: string; budget: number; spent: number }[];
}

const fmt = (n: number) =>
  n >= 100000
    ? `₹${(n / 100000).toFixed(1)}L`
    : `₹${n.toLocaleString("en-IN")}`;

export default function GrantUtilizationBars() {
  const { company } = useCompany();
  const navigate = useNavigate();
  const [grants, setGrants] = useState<ProjectGrant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!company) return;
    const load = async () => {
      const [{ data: projects }, { data: grantRows }, { data: tranches }, { data: budgetHeads }, { data: expenses }] =
        await Promise.all([
          supabase.from("projects").select("id, name, budget_total").eq("company_id", company.id).eq("status", "active"),
          supabase.from("grants").select("id, project_id, sanctioned_amount").eq("company_id", company.id),
          supabase.from("grant_tranches").select("grant_id, amount, received_amount, status").eq("company_id", company.id),
          supabase.from("project_budget_heads").select("id, project_id, head_name, budget_amount").eq("company_id", company.id),
          supabase.from("expenses").select("project_id, budget_head_id, paid_amount").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false),
        ]);

      const grantProjectIds = new Set((grantRows ?? []).map((g: any) => g.project_id).filter(Boolean));

      const result: ProjectGrant[] = (projects ?? [])
        .filter((p) => grantProjectIds.has(p.id))
        .map((p) => {
          const pGrants = (grantRows ?? []).filter((g: any) => g.project_id === p.id);
          const grantIds = pGrants.map((g: any) => g.id);
          const sanctioned = pGrants.reduce((s: number, g: any) => s + Number(g.sanctioned_amount || 0), 0);
          const released = (tranches ?? []).filter((t: any) => grantIds.includes(t.grant_id) && (t.status === 'received' || t.status === 'current')).reduce((s: number, t: any) => s + Number(t.received_amount || t.amount || 0), 0);
          const spent = (expenses ?? []).filter((e: any) => e.project_id === p.id).reduce((s: number, e: any) => s + Number(e.paid_amount || 0), 0);

          const pHeads = (budgetHeads ?? []).filter((h: any) => h.project_id === p.id);
          const heads = pHeads.map((h: any) => ({
            name: h.head_name,
            budget: Number(h.budget_amount || 0),
            spent: (expenses ?? []).filter((e: any) => e.budget_head_id === h.id).reduce((s: number, e: any) => s + Number(e.paid_amount || 0), 0),
          }));

          return { projectId: p.id, projectName: p.name, sanctioned, released, spent, heads };
        })
        .filter(g => g.sanctioned > 0 || g.released > 0);

      setGrants(result);
      setLoading(false);
    };
    load();
  }, [company]);

  const barColor = (spent: number, budget: number) => {
    if (budget === 0) return "bg-muted";
    const pct = spent / budget;
    if (pct > 1) return "bg-destructive";
    if (pct >= 0.8) return "bg-warning";
    return "bg-success";
  };

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Target className="h-4 w-4 text-muted-foreground" />
          Grant Utilization
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">Loading…</div>
        ) : grants.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No active grants found.</p>
        ) : (
          <div className="space-y-5">
            {grants.map((g) => (
              <button
                key={g.projectId}
                onClick={() => navigate(`/projects/${g.projectId}`)}
                className="block w-full text-left hover:bg-accent/50 rounded-lg p-2 -m-2 transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-foreground truncate max-w-[60%]">{g.projectName}</p>
                  <div className="flex gap-2">
                    <Badge variant="outline" className="text-[9px]">S: {fmt(g.sanctioned)}</Badge>
                    <Badge variant="outline" className="text-[9px]">R: {fmt(g.released)}</Badge>
                  </div>
                </div>
                {/* Overall bar */}
                <div className="relative h-3 bg-muted rounded-full overflow-hidden mb-1">
                  <div
                    className={`absolute inset-y-0 left-0 rounded-full ${barColor(g.spent, g.released || g.sanctioned)}`}
                    style={{ width: `${Math.min(100, g.released > 0 ? (g.spent / g.released) * 100 : 0)}%` }}
                  />
                </div>
                <p className="text-[10px] text-muted-foreground">{fmt(g.spent)} spent of {fmt(g.released)} released</p>

                {/* Head-wise breakdown */}
                {g.heads.length > 0 && (
                  <div className="mt-2 space-y-1.5 pl-2 border-l-2 border-border">
                    {g.heads.map((h) => (
                      <div key={h.name}>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-muted-foreground truncate max-w-[50%]">{h.name}</span>
                          <span className="text-[10px] font-mono text-muted-foreground">{fmt(h.spent)} / {fmt(h.budget)}</span>
                        </div>
                        <div className="relative h-1.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className={`absolute inset-y-0 left-0 rounded-full ${barColor(h.spent, h.budget)}`}
                            style={{ width: `${Math.min(100, h.budget > 0 ? (h.spent / h.budget) * 100 : 0)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
