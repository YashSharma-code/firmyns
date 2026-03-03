import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, CheckCircle2, Calendar, IndianRupee } from "lucide-react";
import type { Employee } from "@/types/domain";

interface Props {
  employees: Employee[];
  onRunPayroll: () => void;
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function PayrollPrepBanner({ employees, onRunPayroll }: Props) {
  const { company } = useCompany();
  const [daysToMonthEnd, setDaysToMonthEnd] = useState(99);
  const [autoPrepared, setAutoPrepared] = useState(false);

  useEffect(() => {
    const now = new Date();
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    setDaysToMonthEnd(lastDay.getDate() - now.getDate());

    // Check if payroll already auto-prepared
    if (!company) return;
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
    supabase
      .from("payroll_runs")
      .select("id, auto_prepared")
      .eq("company_id", company.id)
      .eq("payroll_month", currentMonth)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.auto_prepared) setAutoPrepared(true);
      });
  }, [company]);

  const activeEmps = employees.filter(e => e.status === "active");
  const totalPayroll = activeEmps.reduce((s, e) => s + Number(e.monthly_salary || 0), 0);

  if (daysToMonthEnd > 5) return null;

  return (
    <Card className={`mb-6 ${daysToMonthEnd <= 1 ? "border-destructive/30 bg-destructive/5" : "border-warning/30 bg-warning/5"}`}>
      <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="flex items-center gap-3 flex-1">
          <div className={`rounded-lg p-2 ${daysToMonthEnd <= 1 ? "bg-destructive/10" : "bg-warning/10"}`}>
            <Calendar className={`h-5 w-5 ${daysToMonthEnd <= 1 ? "text-destructive" : "text-warning"}`} />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">
              {autoPrepared ? (
                <>Payroll auto-prepared — awaiting your approval</>
              ) : daysToMonthEnd === 0 ? (
                <>Today is the last day to run payroll!</>
              ) : (
                <>{daysToMonthEnd} day{daysToMonthEnd !== 1 ? "s" : ""} until payroll</>
              )}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {activeEmps.length} employees · Cash required: <span className="font-mono font-semibold">{fmt(totalPayroll)}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {autoPrepared ? (
            <Badge variant="outline" className="gap-1 text-xs">
              <CheckCircle2 className="h-3 w-3" /> Auto-prepared
            </Badge>
          ) : null}
          <Button size="sm" onClick={onRunPayroll}>
            {autoPrepared ? "Review & Approve" : "Run Payroll"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
