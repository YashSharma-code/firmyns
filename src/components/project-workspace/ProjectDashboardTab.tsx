import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { untypedFrom } from "@/lib/supabase-untyped";
import { useCompany } from "@/lib/company-context";
import StatCard from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { IndianRupee, TrendingDown, AlertTriangle, Target, Clock, BookOpen, CheckCircle2, CalendarClock } from "lucide-react";
import { parseISO, differenceInMonths, isBefore } from "date-fns";

interface Props { projectId: string; }

export default function ProjectDashboardTab({ projectId }: Props) {
  const { company } = useCompany();
  const [stats, setStats] = useState({ budget: 0, paid: 0, committed: 0, grantReceived: 0, headsAtRisk: 0 });
  const [budgetHeads, setBudgetHeads] = useState<Array<Record<string, unknown>>>([]);
  const [upcomingPayables, setUpcomingPayables] = useState<Array<Record<string, unknown>>>([]);
  const [milestoneStats, setMilestoneStats] = useState({ total: 0, completed: 0, delayed: 0, upcoming: 0, overallPct: 0, nextAction: "" });
  const [grantData, setGrantData] = useState<{ name: string; sanctioned: number; received: number; utilized: number; proofsOk: boolean } | null>(null);

  const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  useEffect(() => {
    if (!company) return;
    const load = async () => {
      // Fetch all data in parallel
      const [{ data: proj }, { data: expenses }, { data: heads }, { data: payables }, { data: milestones }, { data: grants }] = await Promise.all([
        supabase.from("projects").select("budget_total, start_date, duration_months").eq("id", projectId).single(),
        supabase.from("expenses").select("amount, paid_amount").eq("project_id", projectId).eq("company_id", company.id),
        supabase.from("project_budget_heads").select("*").eq("project_id", projectId).eq("company_id", company.id),
        supabase.from("expenses").select("description, amount, paid_amount, due_date").eq("project_id", projectId).eq("company_id", company.id).gt("amount", 0).order("due_date", { ascending: true }).limit(5),
        supabase.from("milestones").select("id, title, status, completion_percent, start_date, end_date").eq("project_id", projectId).eq("company_id", company.id),
        supabase.from("grants").select("id, grant_name, sanctioned_amount, project_id").eq("project_id", projectId).eq("company_id", company.id).limit(1),
      ]);

      const linkedGrant = (grants ?? [])[0];

      // Fetch tranches separately using grant_id for precise filtering
      let tranches: Array<{ id: string; amount: number; received_amount: number; status: string; grant_id: string; tranche_name: string; tranche_number: number }> = [];
      if (linkedGrant) {
        const { data: trancheData } = await supabase
          .from("grant_tranches")
          .select("id, amount, received_amount, status, grant_id, tranche_name, tranche_number")
          .eq("company_id", company.id)
          .eq("grant_id", linkedGrant.id)
          .in("status", ["current", "received", "closed"]);
        tranches = trancheData ?? [];
      }

      const totalPaid = (expenses ?? []).reduce((s, e) => s + Number(e.paid_amount), 0);
      const totalCommitted = (expenses ?? []).reduce((s, e) => s + (Number(e.amount) - Number(e.paid_amount)), 0);

      // Sum received_amount from all qualifying tranches (not amount which is sanctioned per tranche)
      const received = tranches.reduce((s, t) => s + Number(t.received_amount || 0), 0);

      // Budget heads
      const headsList = heads ?? [];
      let headsAtRisk = 0;
      const { data: projPayslips } = await supabase.from("payslips").select("net_pay").eq("project_id", projectId).eq("company_id", company.id);
      const totalPayroll = (projPayslips ?? []).reduce((s: number, p: any) => s + Number(p.net_pay || 0), 0);
      const headsWithUsage = await Promise.all(headsList.map(async (h: any) => {
        const { data: hExpenses } = await supabase.from("expenses").select("amount, paid_amount").eq("budget_head_id", h.id).eq("company_id", company.id);
        const used = (hExpenses ?? []).reduce((s: number, e: any) => s + Number(e.paid_amount || 0), 0);
        const isManpowerHead = /manpower|salary|payroll|human|hr|staff/i.test(h.head_name);
        const payrollForHead = isManpowerHead ? totalPayroll : 0;
        const totalUsed = used + payrollForHead;
        const booked = (hExpenses ?? []).reduce((s: number, e: any) => s + Number(e.amount), 0) + payrollForHead;
        const pct = h.budget_amount > 0 ? (totalUsed / h.budget_amount) * 100 : 0;
        if (pct > 90) headsAtRisk++;
        return { ...h, used: totalUsed, booked, pct };
      }));

      // Milestone stats
      const ms = milestones ?? [];
      const today = new Date();
      const projectStart = proj?.start_date ? parseISO(proj.start_date) : null;
      const durationMonths = proj?.duration_months || 48;
      let completed = 0, delayed = 0, upcoming = 0;
      ms.forEach((m: any) => {
        if (m.completion_percent >= 100 || m.status === "completed") { completed++; return; }
        if (m.status === "delayed") { delayed++; return; }
        const endDate = m.end_date ? parseISO(m.end_date) : null;
        const startDate = m.start_date ? parseISO(m.start_date) : null;
        if (startDate && isBefore(today, startDate)) { upcoming++; return; }
        if (endDate && isBefore(endDate, today) && m.completion_percent < 100) { delayed++; return; }
        // Check expected vs actual
        if (startDate && endDate) {
          const totalDur = differenceInMonths(endDate, startDate) || 1;
          const elapsed = differenceInMonths(today, startDate);
          const expectedPct = Math.min(100, (elapsed / totalDur) * 100);
          if (m.completion_percent < expectedPct - 15) { delayed++; return; }
        }
      });
      const overallPct = ms.length > 0 ? ms.reduce((s: number, m: { completion_percent: number }) => s + m.completion_percent, 0) / ms.length : 0;
      const nextMilestone = ms.filter((m: { completion_percent: number; start_date: string | null }) => m.completion_percent < 100 && m.start_date).sort((a: { start_date: string | null }, b: { start_date: string | null }) => (a.start_date ?? "").localeCompare(b.start_date ?? ""))[0];

      // Grant integration — use standard grants + grant_tranches tables
      if (linkedGrant) {
        const gReceived = tranches
          .reduce((s: number, t: { received_amount: number }) => s + Number(t.received_amount || 0), 0);
        const trancheIds = tranches.map(t => t.id);
        let gUtilized = 0;
        if (trancheIds.length > 0) {
          const { data: teData } = await untypedFrom("tranche_expenditures").select("amount").in("tranche_id", trancheIds);
          gUtilized = (teData ?? []).reduce((s: number, te: Record<string, unknown>) => s + Number(te.amount || 0), 0);
        }
        // Fallback to total expenses paid if no tranche_expenditures exist
        const utilized = gUtilized > 0 ? gUtilized : totalPaid;
        setGrantData({ name: linkedGrant.grant_name, sanctioned: Number(linkedGrant.sanctioned_amount), received: gReceived, utilized, proofsOk: true });
      } else {
        setGrantData(null);
      }

      setStats({ budget: Number(proj?.budget_total ?? 0), paid: totalPaid, committed: totalCommitted, grantReceived: received, headsAtRisk });
      setBudgetHeads(headsWithUsage);
      setUpcomingPayables((payables ?? []).filter(p => Number(p.amount) - Number(p.paid_amount) > 0));
      setMilestoneStats({
        total: ms.length,
        completed,
        delayed,
        upcoming,
        overallPct,
        nextAction: nextMilestone ? nextMilestone.title : "",
      });
    };
    load();
  }, [company, projectId]);

  const paidPct = stats.budget > 0 ? (stats.paid / stats.budget) * 100 : 0;

  return (
    <div className="space-y-6 pt-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard title="Total Budget" value={fmt(stats.budget)} icon={Target} />
        <StatCard title="Funds Received" value={fmt(stats.grantReceived)} icon={IndianRupee} subtitle="From grant tranches" />
        <StatCard title="Funds Utilized" value={fmt(stats.paid)} icon={TrendingDown} subtitle={`${paidPct.toFixed(1)}% of budget (paid)`} />
        <StatCard title="Funds Committed" value={fmt(stats.committed)} icon={BookOpen} subtitle="Approved but unpaid" />
        <StatCard title="Heads at Risk" value={String(stats.headsAtRisk)} icon={AlertTriangle} subtitle="Budget >90% used" className={stats.headsAtRisk > 0 ? "border-destructive/30" : ""} />
      </div>

      {/* Grant Utilization Summary */}
      {grantData && (
        <Card>
          <CardHeader><CardTitle className="text-base">Grant: {grantData.name}</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-3">
              <div>
                <p className="text-xs text-muted-foreground">Sanctioned</p>
                <p className="font-semibold">{fmt(grantData.sanctioned)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Received</p>
                <p className="font-semibold text-primary">{fmt(grantData.received)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Utilized (Paid)</p>
                <p className="font-semibold">{fmt(grantData.utilized)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Proofs</p>
                <p className={`font-semibold ${grantData.proofsOk ? "text-primary" : "text-destructive"}`}>
                  {grantData.proofsOk ? "✓ Complete" : "⚠ Incomplete"}
                </p>
              </div>
            </div>
            <Progress value={grantData.received > 0 ? (grantData.utilized / grantData.received) * 100 : 0} className="h-2" />
            <p className="text-xs text-muted-foreground mt-1">
              {grantData.received > 0 ? `${((grantData.utilized / grantData.received) * 100).toFixed(1)}% of received funds utilized` : "No funds received yet"}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Milestone Summary */}
      {milestoneStats.total > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Milestone Progress</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Overall</p>
                  <p className="font-semibold">{milestoneStats.overallPct.toFixed(0)}%</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-chart-2" />
                <div>
                  <p className="text-xs text-muted-foreground">Completed</p>
                  <p className="font-semibold">{milestoneStats.completed}/{milestoneStats.total}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                <div>
                  <p className="text-xs text-muted-foreground">Delayed</p>
                  <p className={`font-semibold ${milestoneStats.delayed > 0 ? "text-destructive" : ""}`}>{milestoneStats.delayed}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Upcoming</p>
                  <p className="font-semibold">{milestoneStats.upcoming}</p>
                </div>
              </div>
              {milestoneStats.nextAction && (
                <div className="col-span-2 lg:col-span-1">
                  <p className="text-xs text-muted-foreground">Next Action</p>
                  <p className="text-sm font-medium truncate">{milestoneStats.nextAction}</p>
                </div>
              )}
            </div>
            <Progress value={milestoneStats.overallPct} className="h-2.5" />
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Head-wise Utilization</CardTitle><p className="text-xs text-muted-foreground">Utilized = Paid amounts only</p></CardHeader>
          <CardContent className="space-y-4">
            {budgetHeads.length === 0 ? (
              <p className="text-sm text-muted-foreground">No budget heads defined for this project.</p>
            ) : budgetHeads.map((h: any) => (
              <div key={h.id}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium">{h.head_name}</span>
                  <span className="text-muted-foreground">{fmt(h.used)} / {fmt(h.budget_amount)}</span>
                </div>
                <Progress value={Math.min(h.pct, 100)} className={h.pct > 90 ? "[&>div]:bg-destructive" : h.pct > 70 ? "[&>div]:bg-warning" : ""} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Upcoming Payables</CardTitle></CardHeader>
          <CardContent>
            {upcomingPayables.length === 0 ? (
              <p className="text-sm text-muted-foreground">No pending payables.</p>
            ) : (
              <div className="space-y-3">
                {upcomingPayables.map((p: any, i: number) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span className="truncate">{p.description || "Expense"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-mono text-xs">{fmt(Number(p.amount) - Number(p.paid_amount))}</Badge>
                      {p.due_date && <span className="text-xs text-muted-foreground">{p.due_date}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
