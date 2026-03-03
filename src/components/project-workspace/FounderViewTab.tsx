import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import StatCard from "@/components/shared/StatCard";
import TrancheUtilizationWidget from "@/components/shared/TrancheUtilizationWidget";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Wallet, TrendingDown, Hourglass, Users, AlertTriangle, FileWarning, Shield } from "lucide-react";

interface Props { projectId: string; }

export default function FounderViewTab({ projectId }: Props) {
  const { company } = useCompany();
  const [data, setData] = useState({
    fundBalance: 0, monthlyBurn: 0, runway: 0, payrollThisMonth: 0,
    alerts: [] as { type: string; msg: string }[],
  });

  const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  useEffect(() => {
    if (!company) return;
    const load = async () => {
      const now = new Date();
      const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1).toISOString().split("T")[0];

      const [{ data: tranches }, { data: expenses }, { data: recentExp }, { data: payslips }, { data: overdueComp }] = await Promise.all([
        supabase.from("grant_tranches").select("amount, status, grant_id").eq("company_id", company.id),
        supabase.from("expenses").select("amount, paid_amount").eq("project_id", projectId).eq("company_id", company.id),
        supabase.from("expenses").select("amount, paid_amount, expense_date").eq("project_id", projectId).eq("company_id", company.id).gte("expense_date", threeMonthsAgo),
        supabase.from("payslips").select("net_pay, gross").eq("project_id", projectId).eq("company_id", company.id),
        supabase.from("compliance_items").select("id, name, due_date").eq("company_id", company.id).lt("due_date", now.toISOString().split("T")[0]).neq("status", "completed"),
      ]);

      const received = (tranches ?? []).filter(t => t.status === "received").reduce((s, t) => s + Number(t.amount), 0);
      const totalExpPaid = (expenses ?? []).reduce((s, e) => s + Number(e.paid_amount || 0), 0);
      const totalPayrollPaid = (payslips ?? []).reduce((s, p) => s + Number(p.net_pay || 0), 0);
      const totalUtilized = totalExpPaid + totalPayrollPaid;
      const fundBal = received - totalUtilized;

      // Monthly burn = (recent expenses paid + recent payroll) / 3 months
      const recentExpPaid = (recentExp ?? []).reduce((s, e) => s + Number(e.paid_amount || 0), 0);
      const recentPayrollPaid = (payslips ?? []).reduce((s, p) => s + Number(p.net_pay || 0), 0) / Math.max(1, (payslips ?? []).length) * 3; // estimate recent 3 months
      const burn = (recentExpPaid + recentPayrollPaid) / 3;
      const runway = burn > 0 ? fundBal / burn : 0;

      const payrollMonth = (payslips ?? []).reduce((s, p) => s + Number(p.net_pay), 0);

      const alerts: { type: string; msg: string }[] = [];
      if ((overdueComp ?? []).length > 0) alerts.push({ type: "compliance", msg: `${(overdueComp ?? []).length} overdue compliance item(s)` });
      if (runway > 0 && runway < 3) alerts.push({ type: "runway", msg: `Runway is only ${runway.toFixed(1)} months` });

      setData({ fundBalance: fundBal, monthlyBurn: burn, runway, payrollThisMonth: payrollMonth, alerts });
    };
    load();
  }, [company, projectId]);

  const alertIcon = (t: string) => {
    if (t === "compliance") return Shield;
    if (t === "runway") return Hourglass;
    return FileWarning;
  };

  return (
    <div className="space-y-6 pt-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard title="Fund Balance" value={fmt(data.fundBalance)} icon={Wallet} />
        <StatCard title="Monthly Burn" value={fmt(data.monthlyBurn)} icon={TrendingDown} subtitle="Avg last 3 months" />
        <StatCard title="Runway" value={`${data.runway.toFixed(1)} mo`} icon={Hourglass} className={data.runway > 0 && data.runway < 3 ? "border-destructive/30" : ""} />
        <StatCard title="Payroll (Month)" value={fmt(data.payrollThisMonth)} icon={Users} />
        <StatCard title="Active Alerts" value={String(data.alerts.length)} icon={AlertTriangle} className={data.alerts.length > 0 ? "border-warning/30" : ""} />
      </div>

      {/* Tranche Utilization Widget */}
      <TrancheUtilizationWidget companyId={company?.id} />

      {/* Risk & Alerts */}
      {data.alerts.length > 0 && (
        <Card className="border-warning/30">
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-warning" /> Active Alerts</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {data.alerts.map((a, i) => {
              const Icon = alertIcon(a.type);
              return (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <Icon className="h-4 w-4 text-warning shrink-0" />
                  <span>{a.msg}</span>
                  <Badge variant="outline" className="capitalize ml-auto">{a.type}</Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
