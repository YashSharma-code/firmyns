import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TrendingUp } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import { format, subMonths, startOfMonth, endOfMonth } from "date-fns";

type Range = "6m" | "12m";

export default function RevenueExpenseChart() {
  const { company } = useCompany();
  const [range, setRange] = useState<Range>("6m");
  const [data, setData] = useState<{ month: string; revenue: number; expense: number }[]>([]);
  const [loading, setLoading] = useState(true);

  const fmt = (n: number) =>
    n >= 100000
      ? `₹${(n / 100000).toFixed(1)}L`
      : `₹${n.toLocaleString("en-IN")}`;

  useEffect(() => {
    if (!company) return;
    const load = async () => {
      setLoading(true);
      const months = range === "6m" ? 6 : 12;
      const now = new Date();
      const buckets: { month: string; from: string; to: string }[] = [];

      for (let i = months - 1; i >= 0; i--) {
        const d = subMonths(now, i);
        buckets.push({
          month: format(d, "MMM yy"),
          from: format(startOfMonth(d), "yyyy-MM-dd"),
          to: format(endOfMonth(d), "yyyy-MM-dd"),
        });
      }

      const cutoff = buckets[0].from;

      const [{ data: invoices }, { data: expenses }] = await Promise.all([
        supabase.from("invoices").select("total_amount, invoice_date, paid_amount").eq("company_id", company.id).gte("invoice_date", cutoff),
        supabase.from("expenses").select("paid_amount, expense_date").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false).gte("expense_date", cutoff),
      ]);

      const chartData = buckets.map((b) => {
        const rev = (invoices ?? [])
          .filter((inv) => inv.invoice_date >= b.from && inv.invoice_date <= b.to)
          .reduce((s, inv) => s + Number(inv.paid_amount || inv.total_amount || 0), 0);
        const exp = (expenses ?? [])
          .filter((e) => e.expense_date && e.expense_date >= b.from && e.expense_date <= b.to)
          .reduce((s, e) => s + Number(e.paid_amount || 0), 0);
        return { month: b.month, revenue: rev, expense: exp };
      });

      setData(chartData);
      setLoading(false);
    };
    load();
  }, [company, range]);

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
            Revenue vs Expenses
          </CardTitle>
          <div className="flex gap-1">
            {(["6m", "12m"] as Range[]).map((r) => (
              <Button
                key={r}
                variant={range === r ? "secondary" : "ghost"}
                size="sm"
                className="h-6 text-[10px] px-2"
                onClick={() => setRange(r)}
              >
                {r === "6m" ? "6 months" : "12 months"}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="h-52 flex items-center justify-center text-sm text-muted-foreground">Loading…</div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
              <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickFormatter={(v) => fmt(v)} width={60} />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                formatter={(v: number, name: string) => [fmt(v), name === "revenue" ? "Revenue" : "Expenses"]}
              />
              <Line type="monotone" dataKey="revenue" stroke="hsl(var(--success))" strokeWidth={2} dot={{ r: 3 }} name="revenue" />
              <Line type="monotone" dataKey="expense" stroke="hsl(var(--destructive))" strokeWidth={2} dot={{ r: 3 }} name="expense" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
