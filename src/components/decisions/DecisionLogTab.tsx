import { lazy, Suspense } from "react";
import { useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Zap, Users, Briefcase, ShieldCheck, DollarSign, UserCheck } from "lucide-react";
import DecisionLogDialog from "@/components/decisions/DecisionLogDialog";

const CATEGORY_ICONS: Record<string, any> = {
  operations: Briefcase,
  financial: DollarSign,
  team: Users,
  strategic: Zap,
  vendor: UserCheck,
  compliance: ShieldCheck,
};

const CATEGORY_COLORS: Record<string, string> = {
  operations: "bg-primary/10 text-primary",
  financial: "bg-success/10 text-success",
  team: "bg-chart-4/10 text-chart-4",
  strategic: "bg-warning/10 text-warning",
  vendor: "bg-chart-1/10 text-chart-1",
  compliance: "bg-destructive/10 text-destructive",
};

interface Decision {
  id: string;
  decision_text: string;
  category: string;
  involved_people: string[];
  decision_date: string;
  created_at: string;
}

export default function DecisionLogTab() {
  const { company } = useCompany();
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!company) return;
    const { data } = await supabase
      .from("decision_log")
      .select("*")
      .eq("company_id", company.id)
      .order("decision_date", { ascending: false })
      .limit(50);
    setDecisions((data ?? []) as Decision[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, [company]);

  return (
    <div className="mt-4 space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Documented decisions for audit trails, investor due diligence, and governance.
        </p>
        <DecisionLogDialog onSaved={load} />
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground text-center py-8">Loading…</p>
      ) : decisions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Zap className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
            <h3 className="text-base font-medium font-display">No decisions logged yet</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
              Start documenting key decisions to build an audit-ready governance record.
            </p>
            <DecisionLogDialog
              trigger={
                <button className="mt-4 text-sm font-medium text-primary hover:underline">
                  Log your first decision →
                </button>
              }
              onSaved={load}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {decisions.map(d => {
            const Icon = CATEGORY_ICONS[d.category] || Zap;
            const colorClass = CATEGORY_COLORS[d.category] || "bg-muted text-muted-foreground";
            return (
              <Card key={d.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${colorClass}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{d.decision_text}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <Badge variant="outline" className="text-[10px] capitalize">{d.category}</Badge>
                        <span className="text-[10px] text-muted-foreground">
                          {format(new Date(d.decision_date), "dd MMM yyyy")}
                        </span>
                        {d.involved_people?.length > 0 && (
                          <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                            <Users className="h-2.5 w-2.5" /> {d.involved_people.join(", ")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
