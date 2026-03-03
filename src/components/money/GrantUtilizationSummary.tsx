import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Target, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface GrantInfo {
  grantName: string;
  sanctioned: number;
  released: number;
  spent: number;
  trancheName: string | null;
  trancheNumber: number | null;
}

interface Props {
  companyId: string;
  projectId?: string;
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function GrantUtilizationSummary({ companyId, projectId }: Props) {
  const [grants, setGrants] = useState<GrantInfo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!companyId) return;
    const load = async () => {
      let grantQuery = supabase
        .from("grants")
        .select("id, grant_name, sanctioned_amount, project_id")
        .eq("company_id", companyId);

      if (projectId) {
        grantQuery = grantQuery.eq("project_id", projectId);
      }

      const { data: grantRows } = await grantQuery;
      if (!grantRows || grantRows.length === 0) {
        setGrants([]);
        setLoading(false);
        return;
      }

      const grantIds = grantRows.map((g: any) => g.id);

      const [{ data: tranches }, { data: expenses }] = await Promise.all([
        supabase.from("grant_tranches").select("grant_id, amount, received_amount, tranche_name, tranche_number, status").eq("company_id", companyId).in("grant_id", grantIds).in("status", ["current", "received", "closed"]),
        supabase.from("expenses").select("project_id, paid_amount").eq("company_id", companyId).eq("is_deleted", false).eq("is_voided", false),
      ]);

      const result: GrantInfo[] = grantRows.map((g: any) => {
        const gTranches = (tranches ?? []).filter((t: any) => t.grant_id === g.id);
        const released = gTranches
          .filter((t: any) => t.status === 'received' || t.status === 'current' || t.status === 'closed')
          .reduce((s: number, t: any) => s + Number(t.received_amount || 0), 0);
        const latestTranche = gTranches.sort((a: any, b: any) => (b.tranche_number ?? 0) - (a.tranche_number ?? 0))[0];
        const spent = g.project_id
          ? (expenses ?? []).filter((e: any) => e.project_id === g.project_id).reduce((s: number, e: any) => s + Number(e.paid_amount || 0), 0)
          : 0;

        return {
          grantName: g.grant_name,
          sanctioned: Number(g.sanctioned_amount || 0),
          released,
          spent,
          trancheName: latestTranche?.tranche_name || null,
          trancheNumber: latestTranche?.tranche_number || null,
        };
      });

      setGrants(result);
      setLoading(false);
    };
    load();
  }, [companyId, projectId]);

  if (loading || grants.length === 0) return null;

  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold tracking-wider uppercase text-muted-foreground flex items-center gap-1.5">
        <Target className="h-3.5 w-3.5" />
        Grant Utilization
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {grants.map((g, i) => {
          const pct = g.released > 0 ? (g.spent / g.released) * 100 : 0;
          const isOver = pct > 100;
          const displayPct = Math.min(pct, 100);

          return (
            <Card key={i} className="border">
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium truncate">{g.grantName}</p>
                  {isOver && (
                    <Badge variant="destructive" className="text-[10px] flex items-center gap-0.5">
                      <AlertTriangle className="h-3 w-3" /> Over
                    </Badge>
                  )}
                </div>

                <Progress
                  value={displayPct}
                  className={`h-2 ${isOver ? "[&>div]:bg-destructive" : pct >= 80 ? "[&>div]:bg-warning" : "[&>div]:bg-success"}`}
                />

                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>{fmt(g.spent)} spent</span>
                  <span>{fmt(g.released)} released</span>
                </div>

                {g.trancheName && (
                  <p className="text-[10px] text-muted-foreground">
                    Current: {g.trancheName} (#{g.trancheNumber})
                  </p>
                )}

                <div className="flex gap-2 text-[10px]">
                  <Badge variant="outline">S: {fmt(g.sanctioned)}</Badge>
                  <Badge variant="outline">R: {fmt(g.released)}</Badge>
                </div>

                {/* Projected exhaustion */}
                {g.spent > 0 && g.released > g.spent && (() => {
                  // Simple projection: at current spend rate, when will budget exhaust?
                  // Assume spending started ~3 months ago
                  const monthlyRate = g.spent / 3;
                  const remaining = g.released - g.spent;
                  const monthsLeft = monthlyRate > 0 ? Math.round(remaining / monthlyRate) : 0;
                  const exhaustDate = new Date();
                  exhaustDate.setMonth(exhaustDate.getMonth() + monthsLeft);
                  return (
                    <p className="text-[10px] text-muted-foreground mt-1">
                      ⏳ At current rate, exhausts by {exhaustDate.toLocaleDateString("en-IN", { month: "short", year: "numeric" })} (~{monthsLeft} mo)
                    </p>
                  );
                })()}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
