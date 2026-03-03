import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart as PieIcon } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(221 83% 70%)",
  "hsl(142 50% 60%)",
  "hsl(38 70% 60%)",
];

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function BurnBreakdownDonut() {
  const { company } = useCompany();
  const navigate = useNavigate();
  const [data, setData] = useState<{ name: string; value: number }[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!company) return;
    const load = async () => {
      const [{ data: expenses }, { data: categories }] = await Promise.all([
        supabase
          .from("expenses")
          .select("category_id, paid_amount")
          .eq("company_id", company.id)
          .eq("is_deleted", false)
          .eq("is_voided", false)
          .gt("paid_amount", 0),
        supabase.from("expense_categories").select("id, name").eq("company_id", company.id),
      ]);

      const catMap = Object.fromEntries((categories ?? []).map((c) => [c.id, c.name]));

      const byCategory: Record<string, number> = {};
      (expenses ?? []).forEach((e) => {
        const cat = (e.category_id ? catMap[e.category_id] : null) || "Uncategorized";
        byCategory[cat] = (byCategory[cat] || 0) + Number(e.paid_amount || 0);
      });

      const sorted = Object.entries(byCategory)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);

      setData(sorted);
      setTotal(sorted.reduce((s, d) => s + d.value, 0));
      setLoading(false);
    };
    load();
  }, [company]);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <PieIcon className="h-4 w-4 text-muted-foreground" />
          Where Money Goes
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="h-52 flex items-center justify-center text-sm text-muted-foreground">Loading…</div>
        ) : data.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No expenses recorded yet.</p>
        ) : (
          <div className="flex items-center gap-6">
            <div className="w-48 h-48 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={2}
                    dataKey="value"
                    onClick={(d) => navigate("/money")}
                    className="cursor-pointer"
                  >
                    {data.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                    formatter={(v: number) => [fmt(v), ""]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-1.5 overflow-auto max-h-48">
              {data.slice(0, 8).map((d, i) => (
                <button
                  key={d.name}
                  onClick={() => navigate("/money")}
                  className="flex items-center gap-2 w-full text-left hover:bg-accent rounded-md px-2 py-1 transition-colors"
                >
                  <div className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                  <span className="text-xs text-foreground truncate flex-1">{d.name}</span>
                  <span className="text-[10px] text-muted-foreground font-mono">{total > 0 ? `${((d.value / total) * 100).toFixed(0)}%` : "—"}</span>
                  <span className="text-[10px] text-muted-foreground font-mono">{fmt(d.value)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
