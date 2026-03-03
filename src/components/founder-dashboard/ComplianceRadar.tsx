import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield } from "lucide-react";
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from "recharts";

const CATEGORIES = ["GST", "TDS", "ROC", "Income Tax", "PF/ESI"];

export default function ComplianceRadar() {
  const { company } = useCompany();
  const navigate = useNavigate();
  const [data, setData] = useState<{ category: string; score: number; pending: number; overdue: number }[]>([]);
  const [overallScore, setOverallScore] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!company) return;
    const load = async () => {
      const { data: items } = await supabase
        .from("compliance_items")
        .select("category, status, due_date")
        .eq("company_id", company.id);

      const today = new Date().toISOString().split("T")[0];

      const result = CATEGORIES.map((cat) => {
        // Map compliance items to categories
        const catItems = (items ?? []).filter((it) => {
          const c = it.category?.toUpperCase() || "";
          if (cat === "GST") return c.includes("GST");
          if (cat === "TDS") return c.includes("TDS");
          if (cat === "ROC") return c.includes("ROC") || c.includes("MCA");
          if (cat === "Income Tax") return c.includes("INCOME") || c.includes("IT ");
          if (cat === "PF/ESI") return c.includes("PF") || c.includes("ESI") || c.includes("EPFO") || c.includes("PAYROLL");
          return false;
        });

        if (catItems.length === 0) return { category: cat, score: 100, pending: 0, overdue: 0 };

        const total = catItems.length;
        const completed = catItems.filter((i) => i.status === "completed").length;
        const overdue = catItems.filter((i) => i.status !== "completed" && i.due_date < today).length;
        const pending = catItems.filter((i) => i.status !== "completed" && i.due_date >= today).length;

        // Score: completed percentage minus overdue penalty
        const baseScore = total > 0 ? (completed / total) * 100 : 100;
        const penalty = overdue * 15;
        const score = Math.max(0, Math.min(100, baseScore - penalty));

        return { category: cat, score: Math.round(score), pending, overdue };
      });

      setData(result);
      setOverallScore(Math.round(result.reduce((s, d) => s + d.score, 0) / result.length));
      setLoading(false);
    };
    load();
  }, [company]);

  const scoreColor = overallScore >= 80 ? "text-success" : overallScore >= 50 ? "text-warning" : "text-destructive";

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Shield className="h-4 w-4 text-muted-foreground" />
            Compliance Health
          </CardTitle>
          <Badge variant="outline" className={`font-mono ${scoreColor}`}>
            {overallScore}/100
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="h-64 flex items-center justify-center text-sm text-muted-foreground">Loading…</div>
        ) : (
          <div className="flex flex-col md:flex-row items-center gap-4">
            <div className="w-64 h-64 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={data}>
                  <PolarGrid stroke="hsl(var(--border))" />
                  <PolarAngleAxis dataKey="category" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                  <Radar
                    name="Score"
                    dataKey="score"
                    stroke="hsl(var(--primary))"
                    fill="hsl(var(--primary))"
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                    formatter={(v: number) => [`${v}/100`, "Health Score"]}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-2 w-full">
              {data.map((d) => {
                const color = d.score >= 80 ? "text-success" : d.score >= 50 ? "text-warning" : "text-destructive";
                return (
                  <button
                    key={d.category}
                    onClick={() => navigate("/reports")}
                    className="flex items-center justify-between w-full rounded-md p-2 hover:bg-accent transition-colors"
                  >
                    <span className="text-xs text-foreground">{d.category}</span>
                    <div className="flex items-center gap-3">
                      {d.overdue > 0 && (
                        <Badge variant="destructive" className="text-[9px]">{d.overdue} overdue</Badge>
                      )}
                      {d.pending > 0 && (
                        <Badge variant="secondary" className="text-[9px]">{d.pending} pending</Badge>
                      )}
                      <span className={`text-xs font-mono font-semibold ${color}`}>{d.score}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
