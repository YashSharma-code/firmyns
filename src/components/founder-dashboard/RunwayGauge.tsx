import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Gauge } from "lucide-react";
import { format, addMonths } from "date-fns";

export default function RunwayGauge() {
  const { company } = useCompany();
  const [bankBalance, setBankBalance] = useState(0);
  const [monthlyBurn, setMonthlyBurn] = useState(0);
  const [totalBurn, setTotalBurn] = useState(0);
  const [loading, setLoading] = useState(true);

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  useEffect(() => {
    if (!company) return;
    const load = async () => {
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
      const cutoff = threeMonthsAgo.toISOString().split("T")[0];

      const [bankRes, expRes, payRes, leaseRes] = await Promise.all([
        supabase.from("bank_accounts").select("current_balance").eq("company_id", company.id),
        supabase.from("expenses").select("paid_amount, expense_date").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false).gte("expense_date", cutoff),
        supabase.from("payslips").select("net_pay").eq("company_id", company.id),
        supabase.from("leases").select("rent_amount").eq("company_id", company.id).eq("status", "active"),
      ]);

      const balance = (bankRes.data ?? []).reduce((s, b) => s + Number(b.current_balance || 0), 0);
      const recentExpPaid = (expRes.data ?? []).reduce((s, e) => s + Number(e.paid_amount || 0), 0);
      const payroll3mo = (payRes.data ?? []).reduce((s, p) => s + Number(p.net_pay || 0), 0);
      const monthlyRent = (leaseRes.data ?? []).reduce((s, l) => s + Number(l.rent_amount || 0), 0);

      const avgBurn = recentExpPaid / 3 + payroll3mo / 3 + monthlyRent;

      // Total burn = all-time expenses paid
      const { data: allExp } = await supabase.from("expenses").select("paid_amount").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false);
      const total = (allExp ?? []).reduce((s, e) => s + Number(e.paid_amount || 0), 0) + payroll3mo;

      setBankBalance(balance);
      setMonthlyBurn(avgBurn);
      setTotalBurn(total);
      setLoading(false);
    };
    load();
  }, [company]);

  const runwayMonths = monthlyBurn > 0 ? bankBalance / monthlyBurn : 0;
  const exhaustionDate = monthlyBurn > 0 ? addMonths(new Date(), Math.floor(runwayMonths)) : null;

  // Gauge angle: 0-180 degrees, max 24 months
  const cappedMonths = Math.min(runwayMonths, 24);
  const angle = (cappedMonths / 24) * 180;
  const color =
    runwayMonths >= 12 ? "hsl(var(--success))" : runwayMonths >= 6 ? "hsl(var(--warning))" : "hsl(var(--destructive))";
  const colorClass =
    runwayMonths >= 12 ? "text-success" : runwayMonths >= 6 ? "text-warning" : "text-destructive";

  // SVG arc math
  const cx = 100, cy = 100, r = 80;
  const startAngle = Math.PI;
  const endAngle = Math.PI - (angle * Math.PI) / 180;
  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy + r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(endAngle);
  const y2 = cy + r * Math.sin(endAngle);
  const largeArc = angle > 180 ? 1 : 0;

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Gauge className="h-4 w-4 text-muted-foreground" />
          Cash Runway
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">Loading…</div>
        ) : (
          <div className="flex flex-col items-center">
            <svg width="200" height="120" viewBox="0 0 200 120" className="mb-2">
              {/* Background arc */}
              <path
                d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
                fill="none"
                stroke="hsl(var(--muted))"
                strokeWidth="14"
                strokeLinecap="round"
              />
              {/* Filled arc */}
              {runwayMonths > 0 && (
                <path
                  d={`M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`}
                  fill="none"
                  stroke={color}
                  strokeWidth="14"
                  strokeLinecap="round"
                />
              )}
              <text x={cx} y={cy - 10} textAnchor="middle" className="text-3xl font-bold fill-foreground" fontSize="28" fontWeight="700">
                {runwayMonths > 0 ? runwayMonths.toFixed(1) : "—"}
              </text>
              <text x={cx} y={cy + 10} textAnchor="middle" className="fill-muted-foreground" fontSize="11">
                months
              </text>
            </svg>

            <p className={`text-xs font-medium ${colorClass} text-center`}>
              {runwayMonths > 0
                ? `At current burn, runway ends ${exhaustionDate ? format(exhaustionDate, "MMM yyyy") : "—"}`
                : "No burn data available yet"}
            </p>

            <div className="grid grid-cols-3 gap-3 mt-4 w-full text-center">
              <div>
                <p className="text-[10px] text-muted-foreground">Bank Balance</p>
                <p className="text-xs font-semibold font-mono text-foreground">{fmt(bankBalance)}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground">Monthly Burn</p>
                <p className="text-xs font-semibold font-mono text-foreground">{fmt(monthlyBurn)}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground">Total Burn</p>
                <p className="text-xs font-semibold font-mono text-foreground">{fmt(totalBurn)}</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
