import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Shield, Wallet, HandCoins, Scale, Activity,
  ChevronRight, AlertTriangle, CheckCircle2, Info,
  Zap, Clock,
} from "lucide-react";

interface HealthCategory {
  key: string;
  label: string;
  icon: any;
  score: number; // 0-100
  status: "green" | "yellow" | "red";
  issues: HealthIssue[];
  weight: number;
}

interface HealthIssue {
  text: string;
  severity: "error" | "warning" | "info";
  href: string;
  actionLabel: string;
}

const STATUS_CONFIG = {
  green: { label: "Healthy", color: "text-chart-2", bg: "bg-chart-2/10 border-chart-2/30", icon: CheckCircle2 },
  yellow: { label: "Needs Attention", color: "text-warning", bg: "bg-warning/10 border-warning/30", icon: AlertTriangle },
  red: { label: "At Risk", color: "text-destructive", bg: "bg-destructive/10 border-destructive/30", icon: AlertTriangle },
};

export default function StartupHealthCheck() {
  const { company } = useCompany();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<HealthCategory[]>([]);
  const [overallScore, setOverallScore] = useState(0);
  const [overallStatus, setOverallStatus] = useState<"green" | "yellow" | "red">("green");
  const [topActions, setTopActions] = useState<HealthIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  const compute = useCallback(async () => {
    if (!company) return;
    const today = new Date().toISOString().split("T")[0];

    const [compliance, expenses, invoices, milestones, grants, tranches, capTable, contracts, employees, documents, bankAccounts, boardMeetings] = await Promise.all([
      supabase.from("compliance_items").select("id, due_date, status, category").eq("company_id", company.id),
      supabase.from("expenses").select("id, amount, paid_amount, status, expense_date").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false),
      supabase.from("invoices").select("id, total_amount, paid_amount, due_date, status").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false),
      supabase.from("milestones").select("id, title, due_date, status, completion_percent").eq("company_id", company.id),
      supabase.from("csr_grants").select("id, sanctioned_amount, uc_soe_required, uc_soe_due_date, uc_soe_status, status").eq("company_id", company.id),
      supabase.from("csr_tranches").select("id, grant_id, amount, conditions_total, conditions_completed, proofs_required, proofs_uploaded, risk_status, expected_date").eq("company_id", company.id),
      supabase.from("cap_table_entries").select("id").eq("company_id", company.id),
      supabase.from("contracts_register").select("id, status, end_date").eq("company_id", company.id),
      supabase.from("employees").select("id").eq("company_id", company.id).eq("status", "active"),
      supabase.from("documents").select("id").eq("company_id", company.id),
      supabase.from("bank_accounts").select("id, current_balance").eq("company_id", company.id),
      supabase.from("board_meetings").select("id, meeting_date, status").eq("company_id", company.id),
    ]);

    const compItems = compliance.data ?? [];
    const expData = expenses.data ?? [];
    const invData = invoices.data ?? [];
    const msData = milestones.data ?? [];
    const grantData = grants.data ?? [];
    const trancheData = tranches.data ?? [];
    const capData = capTable.data ?? [];
    const contractData = contracts.data ?? [];
    const empData = employees.data ?? [];
    const docData = documents.data ?? [];
    const bankData = bankAccounts.data ?? [];
    const bmData = boardMeetings.data ?? [];

    const cats: HealthCategory[] = [];

    // A) Compliance Health (weight: 25)
    const compIssues: HealthIssue[] = [];
    const overdueComp = compItems.filter(c => c.due_date < today && c.status !== "completed");
    const upcomingComp = compItems.filter(c => {
      const d = new Date(c.due_date);
      const t = new Date(today);
      return c.status !== "completed" && d >= t && d <= new Date(t.getTime() + 14 * 86400000);
    });
    if (overdueComp.length > 0) compIssues.push({ text: `${overdueComp.length} compliance filing(s) overdue`, severity: "error", href: "/compliance", actionLabel: "File Now" });
    if (upcomingComp.length > 0) compIssues.push({ text: `${upcomingComp.length} filing(s) due within 14 days`, severity: "warning", href: "/compliance", actionLabel: "View" });
    if (compItems.length === 0) compIssues.push({ text: "No compliance records added yet", severity: "warning", href: "/compliance", actionLabel: "Add Filing" });
    let compScore = 100;
    if (overdueComp.length > 0) compScore -= Math.min(60, overdueComp.length * 20);
    if (upcomingComp.length > 0) compScore -= Math.min(20, upcomingComp.length * 5);
    if (compItems.length === 0) compScore = 30;
    cats.push({ key: "compliance", label: "Compliance Health", icon: Shield, score: Math.max(0, compScore), status: compScore >= 70 ? "green" : compScore >= 40 ? "yellow" : "red", issues: compIssues, weight: 25 });

    // B) Financial Health (weight: 30)
    const finIssues: HealthIssue[] = [];
    const totalBalance = bankData.reduce((s, b) => s + Number(b.current_balance || 0), 0);
    const last30 = new Date(Date.now() - 30 * 86400000).toISOString().split("T")[0];
    const recentExpenses = expData.filter(e => e.expense_date >= last30);
    const monthlyBurn = recentExpenses.reduce((s, e) => s + Number(e.paid_amount || 0), 0);
    const runway = monthlyBurn > 0 ? Math.round(totalBalance / monthlyBurn) : totalBalance > 0 ? 99 : 0;
    const unpaidLiabilities = expData.reduce((s, e) => s + Math.max(0, Number(e.amount) - Number(e.paid_amount || 0)), 0);
    const overdueReceivables = invData.filter(i => i.status !== "paid" && i.due_date && i.due_date < today).reduce((s, i) => s + Math.max(0, Number(i.total_amount) - Number(i.paid_amount || 0)), 0);

    if (bankData.length === 0) finIssues.push({ text: "No bank account connected", severity: "error", href: "/finance", actionLabel: "Add Bank" });
    if (runway < 3 && monthlyBurn > 0) finIssues.push({ text: `Runway: ~${runway} month(s) — critically low`, severity: "error", href: "/finance", actionLabel: "View Cashflow" });
    else if (runway < 6 && monthlyBurn > 0) finIssues.push({ text: `Runway: ~${runway} months`, severity: "warning", href: "/finance", actionLabel: "View" });
    if (unpaidLiabilities > 0) finIssues.push({ text: `₹${(unpaidLiabilities / 100000).toFixed(1)}L unpaid liabilities`, severity: unpaidLiabilities > 500000 ? "error" : "warning", href: "/procurement", actionLabel: "Pay" });
    if (overdueReceivables > 0) finIssues.push({ text: `₹${(overdueReceivables / 100000).toFixed(1)}L overdue receivables`, severity: "warning", href: "/sales", actionLabel: "Follow Up" });

    let finScore = 100;
    if (bankData.length === 0) finScore -= 40;
    if (runway < 3 && monthlyBurn > 0) finScore -= 30;
    else if (runway < 6 && monthlyBurn > 0) finScore -= 15;
    if (unpaidLiabilities > 500000) finScore -= 15;
    if (overdueReceivables > 0) finScore -= 10;
    cats.push({ key: "financial", label: "Financial Health", icon: Wallet, score: Math.max(0, finScore), status: finScore >= 70 ? "green" : finScore >= 40 ? "yellow" : "red", issues: finIssues, weight: 30 });

    // C) Grant/CSR Health (weight: 15)
    const grantIssues: HealthIssue[] = [];
    const totalSanctioned = grantData.reduce((s, g) => s + Number(g.sanctioned_amount || 0), 0);
    const totalReceived = trancheData.reduce((s, t) => s + Number(t.amount || 0), 0);
    const totalUtilized = expData.reduce((s, e) => s + Number(e.paid_amount || 0), 0);
    if (totalSanctioned > 0 && totalUtilized / totalSanctioned > 0.9) grantIssues.push({ text: "Fund utilization >90% — near exhaustion", severity: "error", href: "/csr-grants", actionLabel: "View" });
    const missingProofs = trancheData.filter(t => (t.proofs_required || 0) > 0 && (t.proofs_uploaded || 0) < (t.proofs_required || 0));
    if (missingProofs.length > 0) grantIssues.push({ text: `${missingProofs.length} tranche(s) missing proofs`, severity: "warning", href: "/csr-grants", actionLabel: "Upload" });
    const ucOverdue = grantData.filter(g => g.uc_soe_required && g.uc_soe_due_date && g.uc_soe_due_date < today && (g.uc_soe_status || "pending") === "pending");
    if (ucOverdue.length > 0) grantIssues.push({ text: `${ucOverdue.length} UC/SOE overdue`, severity: "error", href: "/csr-grants", actionLabel: "Submit" });
    const redTranches = trancheData.filter(t => t.risk_status === "red" || (t.expected_date && t.expected_date < today && (t.conditions_completed || 0) < (t.conditions_total || 0)));
    if (redTranches.length > 0) grantIssues.push({ text: `${redTranches.length} tranche(s) at risk`, severity: "error", href: "/csr-grants", actionLabel: "Fix" });

    let grantScore = grantData.length === 0 ? 80 : 100;
    if (ucOverdue.length > 0) grantScore -= 25;
    if (redTranches.length > 0) grantScore -= 20;
    if (missingProofs.length > 0) grantScore -= 15;
    if (totalSanctioned > 0 && totalUtilized / totalSanctioned > 0.9) grantScore -= 20;
    cats.push({ key: "grants", label: "Grant / CSR Health", icon: HandCoins, score: Math.max(0, grantScore), status: grantScore >= 70 ? "green" : grantScore >= 40 ? "yellow" : "red", issues: grantIssues, weight: 15 });

    // D) Governance Health (weight: 15)
    const govIssues: HealthIssue[] = [];
    if (capData.length === 0) govIssues.push({ text: "Cap table not set up", severity: "warning", href: "/ownership", actionLabel: "Add" });
    if (contractData.length === 0) govIssues.push({ text: "No contracts on record", severity: "warning", href: "/risk-contracts", actionLabel: "Add" });
    const pendingMeetings = bmData.filter(m => m.status === "scheduled" && m.meeting_date < today);
    if (pendingMeetings.length > 0) govIssues.push({ text: `${pendingMeetings.length} board meeting(s) overdue`, severity: "error", href: "/board-meetings", actionLabel: "Update" });
    const expiringContracts = contractData.filter((c: any) => c.end_date && c.end_date <= new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0] && c.status === "active");
    if (expiringContracts.length > 0) govIssues.push({ text: `${expiringContracts.length} contract(s) expiring soon`, severity: "warning", href: "/risk-contracts", actionLabel: "Review" });
    if (docData.length < 5) govIssues.push({ text: "Less than 5 documents uploaded", severity: "info", href: "/upload", actionLabel: "Upload" });

    let govScore = 100;
    if (capData.length === 0) govScore -= 20;
    if (contractData.length === 0) govScore -= 15;
    if (pendingMeetings.length > 0) govScore -= 25;
    if (docData.length < 5) govScore -= 10;
    cats.push({ key: "governance", label: "Governance Health", icon: Scale, score: Math.max(0, govScore), status: govScore >= 70 ? "green" : govScore >= 40 ? "yellow" : "red", issues: govIssues, weight: 15 });

    // E) Operational Activity (weight: 15)
    const opsIssues: HealthIssue[] = [];
    const activeMilestones = msData.filter(m => m.status === "active");
    const stagnantMs = activeMilestones.filter(m => (m.completion_percent || 0) < 10);
    if (stagnantMs.length > 0) opsIssues.push({ text: `${stagnantMs.length} milestone(s) with <10% progress`, severity: "warning", href: "/projects", actionLabel: "Update" });
    const recentExpCount = recentExpenses.length;
    if (recentExpCount === 0 && expData.length > 0) opsIssues.push({ text: "No expenses recorded in last 30 days", severity: "info", href: "/procurement", actionLabel: "Record" });
    if (empData.length === 0) opsIssues.push({ text: "No team members added", severity: "warning", href: "/payroll", actionLabel: "Add" });
    const delayedMs = msData.filter(m => m.due_date && m.due_date < today && m.status === "active");
    if (delayedMs.length > 0) opsIssues.push({ text: `${delayedMs.length} milestone(s) past deadline`, severity: "error", href: "/projects", actionLabel: "Update" });

    let opsScore = 100;
    if (delayedMs.length > 0) opsScore -= Math.min(30, delayedMs.length * 10);
    if (stagnantMs.length > 0) opsScore -= Math.min(20, stagnantMs.length * 5);
    if (empData.length === 0) opsScore -= 15;
    if (recentExpCount === 0 && expData.length > 0) opsScore -= 10;
    cats.push({ key: "operations", label: "Operational Activity", icon: Activity, score: Math.max(0, opsScore), status: opsScore >= 70 ? "green" : opsScore >= 40 ? "yellow" : "red", issues: opsIssues, weight: 15 });

    // Weighted overall score
    const totalWeight = cats.reduce((s, c) => s + c.weight, 0);
    const weighted = cats.reduce((s, c) => s + c.score * c.weight, 0);
    const overall = Math.round(weighted / totalWeight);
    const status: "green" | "yellow" | "red" = overall >= 70 ? "green" : overall >= 40 ? "yellow" : "red";

    // Top 5 actions sorted by severity
    const allIssues = cats.flatMap(c => c.issues);
    const sorted = allIssues.sort((a, b) => {
      const sev = { error: 0, warning: 1, info: 2 };
      return sev[a.severity] - sev[b.severity];
    });

    setCategories(cats);
    setOverallScore(overall);
    setOverallStatus(status);
    setTopActions(sorted.slice(0, 5));
    setLoading(false);
  }, [company]);

  useEffect(() => { compute(); }, [compute]);

  if (loading) return null;

  const config = STATUS_CONFIG[overallStatus];
  const StatusIcon = config.icon;

  return (
    <Card className={`border ${config.bg} mb-6`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Zap className="h-5 w-5 text-primary" />
            90-Second Startup Health Check
          </CardTitle>
          <div className="flex items-center gap-2">
            <StatusIcon className={`h-5 w-5 ${config.color}`} />
            <span className={`font-semibold ${config.color}`}>{config.label}</span>
            <Badge variant="outline" className="font-mono">{overallScore}/100</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Overall Progress */}
        <div>
          <div className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>Startup Readiness</span>
            <span>{overallScore}%</span>
          </div>
          <Progress value={overallScore} className="h-2" />
        </div>

        {/* Category Scores */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {categories.map(cat => {
            const Icon = cat.icon;
            const catConfig = STATUS_CONFIG[cat.status];
            return (
              <div key={cat.key} className={`rounded-lg border p-3 text-center ${catConfig.bg}`}>
                <Icon className={`h-4 w-4 mx-auto mb-1 ${catConfig.color}`} />
                <p className="text-xs font-medium text-foreground">{cat.label}</p>
                <p className={`text-lg font-bold font-mono ${catConfig.color}`}>{cat.score}</p>
              </div>
            );
          })}
        </div>

        {/* Top 5 Actions */}
        {topActions.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
              <Clock className="h-3 w-3" /> Top {topActions.length} Things To Do Now
            </h4>
            <div className="space-y-1.5">
              {topActions.map((action, i) => (
                <div key={i} className="flex items-center gap-3 rounded-md border bg-card p-2.5">
                  <span className={`h-5 w-5 rounded-full flex items-center justify-center text-xs font-bold ${
                    action.severity === "error" ? "bg-destructive/15 text-destructive" :
                    action.severity === "warning" ? "bg-warning/15 text-warning" : "bg-primary/15 text-primary"
                  }`}>{i + 1}</span>
                  <span className="text-sm text-foreground flex-1">{action.text}</span>
                  <Button size="sm" variant="ghost" className="h-7 text-xs gap-1" onClick={() => navigate(action.href)}>
                    {action.actionLabel} <ChevronRight className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Expanded Category Details */}
        {expanded && (
          <div className="space-y-3 pt-2 border-t">
            {categories.map(cat => (
              <div key={cat.key}>
                <div className="flex items-center gap-2 mb-1">
                  <cat.icon className={`h-3.5 w-3.5 ${STATUS_CONFIG[cat.status].color}`} />
                  <span className="text-sm font-medium">{cat.label}</span>
                  <Badge variant="outline" className="text-[10px] font-mono">{cat.score}/100</Badge>
                </div>
                {cat.issues.length === 0 ? (
                  <p className="text-xs text-muted-foreground ml-5">All clear — no issues detected.</p>
                ) : (
                  <div className="ml-5 space-y-1">
                    {cat.issues.map((issue, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs">
                        <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                          issue.severity === "error" ? "bg-destructive" : issue.severity === "warning" ? "bg-warning" : "bg-primary"
                        }`} />
                        <span className="text-foreground flex-1">{issue.text}</span>
                        <Button size="sm" variant="link" className="h-auto p-0 text-xs" onClick={() => navigate(issue.href)}>
                          {issue.actionLabel}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <p className="text-[11px] text-muted-foreground flex items-center gap-1">
            <Info className="h-3 w-3" />
            Firmyn analyzes your records and shows risks automatically. Update data to improve health score.
          </p>
          <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => setExpanded(!expanded)}>
            {expanded ? "Collapse" : "View Details"} <ChevronRight className={`h-3 w-3 transition-transform ${expanded ? "rotate-90" : ""}`} />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
