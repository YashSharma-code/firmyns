import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import StaggeredContainer, { staggerItem } from "@/components/shared/StaggeredContainer";
import { SkeletonCard } from "@/components/shared/SkeletonLoaders";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { supabase } from "@/integrations/supabase/client";
import { untypedFrom } from "@/lib/supabase-untyped";
import { useCompany } from "@/lib/company-context";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import { useAIInsight } from "@/hooks/use-ai-insight";
import { usePermissions } from "@/lib/permissions";
import PageHeader from "@/components/shared/PageHeader";
import StartHereChecklist from "@/components/shared/StartHereChecklist";
import MyActionsPanel from "@/components/shared/MyActionsPanel";
import StatCard from "@/components/shared/StatCard";
import GreetingBanner from "@/components/shared/GreetingBanner";
import QuickActions from "@/components/shared/QuickActions";
import TransactionConfirmation from "@/components/finance/TransactionConfirmation";
import AIInsightPanel from "@/components/shared/AIInsightPanel";
import WeeklyReflectionCard from "@/components/reflections/WeeklyReflectionCard";
import ActivityFeed from "@/components/founder-dashboard/ActivityFeed";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { format, isBefore, differenceInDays } from "date-fns";
import {
  AlertTriangle, Receipt, FolderKanban, Users, ShoppingCart,
  Shield, Clock, FileWarning, CreditCard, CheckCircle2, Landmark,
  Siren, ThumbsUp, IndianRupee, Target, Lightbulb, UserCircle,
  CalendarDays, TrendingUp, BarChart3, Zap, ChevronRight,
  Brain, Loader2, TrendingDown, FileCheck, Sparkles, Timer,
  ArrowRight, CheckCircle,
} from "lucide-react";

const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

interface ActionItem {
  id: string;
  icon: any;
  title: string;
  subtitle: string;
  severity: "error" | "warning" | "info";
  href: string;
  count?: number;
  section: "payments" | "filings" | "documents" | "approvals" | "milestones" | "investors" | "tasks";
  timeEstimate?: string;
}

interface Insight {
  icon: any;
  title: string;
  description: string;
  severity: "error" | "warning" | "info";
}

interface AIInsight {
  type: string;
  severity: "error" | "warning" | "info";
  title: string;
  description: string;
  icon: string;
}

interface TaskSummary {
  id: string;
  title: string;
  due_date: string | null;
  priority: string;
  linked_module: string;
  source: string;
}

interface ComplianceDeadline {
  id: string;
  name: string;
  category: string;
  due_date: string;
  status: string;
  daysLeft: number;
}

interface MilestoneQuickUpdate {
  id: string;
  title: string;
  due_date: string | null;
  completion_percent: number;
  project_name: string;
}

// Time estimate heuristics
const getTimeEstimate = (action: ActionItem): string => {
  switch (action.id) {
    case "overdue-tasks": return "~5 min each";
    case "pending-payments": return "~2 min each";
    case "overdue-receivables": return "~3 min each";
    case "rent-due": return "~2 min";
    case "overdue-filings": return "~15 min each";
    case "upcoming-filings": return "~10 min each";
    case "missing-receipts": return "~1 min each";
    case "pending-reimbursements": return "~2 min each";
    case "draft-expenses": return "~1 min each";
    case "delayed-milestones": return "~5 min each";
    case "upcoming-milestones": return "~10 min each";
    case "overdue-acks": return "~2 min each";
    case "investor-followups": return "~5 min each";
    default: return "~5 min";
  }
};

const priorityConfig: Record<string, { label: string; color: string; order: number }> = {
  high: { label: "High", color: "bg-destructive text-destructive-foreground", order: 0 },
  medium: { label: "Medium", color: "bg-warning/80 text-warning-foreground", order: 1 },
  low: { label: "Low", color: "bg-muted text-muted-foreground", order: 2 },
};

export default function TodayDashboard() {
  const { company } = useCompany();
  const navigate = useNavigate();
  const { role } = usePermissions();
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [todayTasks, setTodayTasks] = useState<TaskSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [aiInsights, setAiInsights] = useState<AIInsight[]>([]);
  const [aiLoading, setAiLoading] = useState(false);

  // New state for compliance deadlines & milestones
  const [complianceDeadlines, setComplianceDeadlines] = useState<ComplianceDeadline[]>([]);
  const [quickMilestones, setQuickMilestones] = useState<MilestoneQuickUpdate[]>([]);
  const [updatingMilestone, setUpdatingMilestone] = useState<string | null>(null);

  // AI-powered features
  const guidedActions = useAIInsight({ mode: "guided_actions" });
  const cashflow = useAIInsight({ mode: "cashflow_forecast" });
  const recurringPatterns = useAIInsight({ mode: "recurring_patterns" });

  // Financial summary for top cards
  const [bankBalance, setBankBalance] = useState(0);
  const [opRunway, setOpRunway] = useState<number | null>(null);
  const [cashExhaustionDate, setCashExhaustionDate] = useState<string | null>(null);
  const [grantUtilPct, setGrantUtilPct] = useState<number | null>(null);
  const [grantReceived, setGrantReceived] = useState(0);
  const [grantUtilized, setGrantUtilized] = useState(0);

  const load = useCallback(async () => {
    if (!company) return;
    const today = new Date().toISOString().split("T")[0];
    const items: ActionItem[] = [];
    const insightList: Insight[] = [];

    const [compliance, expenses, invoices, documents, milestones, leases, capTable, employees, tasksRes, grantsRes, tranchesRes, bankRes, projectsRes] = await Promise.all([
      supabase.from("compliance_items").select("id, name, due_date, status, category").eq("company_id", company.id),
      supabase.from("expenses").select("id, description, amount, paid_amount, due_date, status, budget_head_id, project_id").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false),
      supabase.from("invoices").select("id, invoice_number, total_amount, due_date, status").eq("company_id", company.id),
      supabase.from("documents").select("entity_id").eq("company_id", company.id).eq("entity_type", "expense"),
      supabase.from("milestones").select("id, title, due_date, status, completion_percent, project_id").eq("company_id", company.id),
      supabase.from("leases").select("id, lessor_name, next_due_date, rent_amount, status").eq("company_id", company.id).eq("status", "active"),
      supabase.from("cap_table_entries").select("id").eq("company_id", company.id).limit(1),
      supabase.from("employees").select("id").eq("company_id", company.id).eq("status", "active"),
      supabase.from("tasks").select("id, title, due_date, priority, linked_module, source").eq("company_id", company.id).eq("status", "pending").order("due_date", { ascending: true, nullsFirst: false }).limit(10),
      supabase.from("grants").select("id, grant_name, project_id").eq("company_id", company.id),
      supabase.from("grant_tranches").select("id, grant_id, tranche_name, tranche_number, status, amount, received_amount").eq("company_id", company.id),
      supabase.from("bank_accounts").select("current_balance").eq("company_id", company.id),
      supabase.from("projects").select("id, name").eq("company_id", company.id),
    ]);

    // Compute financial summary
    const totalBank = (bankRes.data ?? []).reduce((s, b) => s + Number(b.current_balance || 0), 0);
    setBankBalance(totalBank);

    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
    const threeMonthsAgoStr = threeMonthsAgo.toISOString().split("T")[0];
    
    const operationalExpenses = (expenses.data ?? []).filter(e => 
      e.due_date && e.due_date >= threeMonthsAgoStr
    );
    const operationalPaid = operationalExpenses.reduce((s, e) => s + Number(e.paid_amount || 0), 0);
    
    const { data: recentPayslips } = await supabase.from("payslips").select("net_pay").eq("company_id", company.id);
    const totalPayroll = (recentPayslips ?? []).reduce((s: number, p: any) => s + Number(p.net_pay || 0), 0);
    
    const activeLeaseRent = (leases.data ?? []).reduce((s, l: any) => s + Number(l.rent_amount || 0), 0);
    const monthlyRent = activeLeaseRent;
    
    const avgMonthlyExpenses = operationalPaid / 3;
    const avgMonthlyPayroll = totalPayroll / Math.max(1, 3);
    const monthlyOpBurn = avgMonthlyExpenses + avgMonthlyPayroll + monthlyRent;
    
    if (monthlyOpBurn > 0) {
      const months = Math.round(totalBank / monthlyOpBurn);
      setOpRunway(months);
      const exhaustion = new Date();
      exhaustion.setMonth(exhaustion.getMonth() + months);
      setCashExhaustionDate(exhaustion.toISOString().split("T")[0]);
    } else {
      setOpRunway(null);
      setCashExhaustionDate(null);
    }

    const { data: utilRows } = await supabase.rpc("get_grant_utilization", {
      _company_id: company.id,
      _program_id: null,
    });

    if (utilRows && utilRows.length > 0) {
      const u = utilRows[0];
      setGrantReceived(Number(u.tranche_received ?? 0));
      setGrantUtilized(Number(u.tranche_spent ?? 0));
      setGrantUtilPct(Number(u.utilization_percent ?? 0));
    } else {
      setGrantReceived(0);
      setGrantUtilized(0);
      setGrantUtilPct(null);
    }

    // ─── COMPLIANCE DEADLINES for Today page ────
    const compData = compliance.data ?? [];
    const upcoming30 = compData
      .filter(c => c.status !== "completed" && c.due_date)
      .map(c => ({
        ...c,
        daysLeft: differenceInDays(new Date(c.due_date), new Date()),
      }))
      .filter(c => c.daysLeft >= -7 && c.daysLeft <= 30)
      .sort((a, b) => a.daysLeft - b.daysLeft);
    setComplianceDeadlines(upcoming30.slice(0, 6) as ComplianceDeadline[]);

    // ─── MILESTONE QUICK UPDATES ────
    const projectMap = new Map((projectsRes.data ?? []).map(p => [p.id, p.name]));
    const activeMilestones = (milestones.data ?? [])
      .filter(m => m.status === "active" && m.due_date)
      .map(m => ({
        id: m.id,
        title: m.title,
        due_date: m.due_date,
        completion_percent: m.completion_percent ?? 0,
        project_name: projectMap.get(m.project_id || "") || "General",
      }))
      .sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime());
    setQuickMilestones(activeMilestones.slice(0, 5));

    // Separate queries for tables that may not exist in types
    let pendingReimbCount = 0;
    let dueFollowupCount = 0;
    try {
      const { count } = await untypedFrom("reimbursements").select("id", { count: "exact", head: true }).eq("company_id", company.id).eq("status", "pending");
      pendingReimbCount = count ?? 0;
    } catch {}
    try {
      const { data: icData } = await untypedFrom("investor_contacts").select("id, name, next_follow_up").eq("company_id", company.id);
      dueFollowupCount = ((icData ?? []) as Array<{ next_follow_up?: string | null }>).filter(ic => ic.next_follow_up && ic.next_follow_up <= today).length;
    } catch {}

    setTodayTasks((tasksRes.data ?? []) as TaskSummary[]);

    // ─── TODAY'S REQUIRED ACTIONS (from tasks) ────
    const overdueTasks = (tasksRes.data ?? []).filter((t) => t.due_date && t.due_date <= today);
    if (overdueTasks.length > 0) {
      items.push({
        id: "overdue-tasks", icon: Zap,
        title: `${overdueTasks.length} task(s) due today or overdue`,
        subtitle: "Auto-generated obligations need attention",
        severity: "error", href: "/", count: overdueTasks.length, section: "tasks",
      });
    }

    // ─── PAYMENTS PENDING ─────────────────────
    const unpaidExpenses = (expenses.data ?? []).filter(e => Number(e.amount) - Number(e.paid_amount || 0) > 0);
    if (unpaidExpenses.length > 0) {
      const totalPending = unpaidExpenses.reduce((s, e) => s + (Number(e.amount) - Number(e.paid_amount || 0)), 0);
      items.push({ id: "pending-payments", icon: CreditCard, title: `${unpaidExpenses.length} payment(s) pending`, subtitle: `₹${totalPending.toLocaleString("en-IN")} outstanding`, severity: "warning", href: "/money", count: unpaidExpenses.length, section: "payments" });
    }

    const overdueInvoices = (invoices.data ?? []).filter(i => i.status === "unpaid" && i.due_date && i.due_date < today);
    if (overdueInvoices.length > 0) {
      items.push({ id: "overdue-receivables", icon: Receipt, title: `${overdueInvoices.length} overdue receivable(s)`, subtitle: "Follow up on customer payments", severity: "error", href: "/money", count: overdueInvoices.length, section: "payments" });
    }

    const rentDue = (leases.data ?? []).filter((l: any) => l.next_due_date && l.next_due_date <= today);
    if (rentDue.length > 0) {
      items.push({ id: "rent-due", icon: Landmark, title: `${rentDue.length} rent payment(s) due`, subtitle: "Process lease payments", severity: "warning", href: "/money", count: rentDue.length, section: "payments" });
    }

    // ─── FILINGS DUE ──────────────────────────
    const overdueCompliance = compData.filter(c => c.due_date < today && c.status !== "completed");
    if (overdueCompliance.length > 0) {
      items.push({ id: "overdue-filings", icon: Shield, title: `${overdueCompliance.length} filing(s) overdue`, subtitle: "File immediately to avoid penalties", severity: "error", href: "/reports", count: overdueCompliance.length, section: "filings" });
    }

    const upcomingCompliance = compData.filter(c => {
      const d = new Date(c.due_date);
      const t = new Date(today);
      return c.status !== "completed" && d >= t && d <= new Date(t.getTime() + 14 * 86400000);
    });
    if (upcomingCompliance.length > 0) {
      items.push({ id: "upcoming-filings", icon: Clock, title: `${upcomingCompliance.length} filing(s) due in 14 days`, subtitle: "Prepare ahead of time", severity: "warning", href: "/reports", count: upcomingCompliance.length, section: "filings" });
    }

    // ─── DOCUMENTS MISSING ────────────────────
    const docEntityIds = new Set((documents.data ?? []).map(d => d.entity_id));
    const missingReceipts = (expenses.data ?? []).filter(e => !docEntityIds.has(e.id) && Number(e.amount) > 0).length;
    if (missingReceipts > 0) {
      items.push({ id: "missing-receipts", icon: FileWarning, title: `${missingReceipts} expense(s) without receipts`, subtitle: "Upload supporting documents", severity: "warning", href: "/documents", count: missingReceipts, section: "documents" });
    }

    // ─── REIMBURSEMENTS AWAITING APPROVAL ─────
    if (pendingReimbCount > 0) {
      items.push({ id: "pending-reimbursements", icon: ThumbsUp, title: `${pendingReimbCount} reimbursement(s) awaiting approval`, subtitle: "Review and approve claims", severity: "warning", href: "/money", count: pendingReimbCount, section: "approvals" });
    }

    const draftExpenses = (expenses.data ?? []).filter(e => e.status === "draft");
    if (draftExpenses.length > 0) {
      items.push({ id: "draft-expenses", icon: ShoppingCart, title: `${draftExpenses.length} expense(s) pending approval`, subtitle: "Review and approve", severity: "info", href: "/money", count: draftExpenses.length, section: "approvals" });
    }

    // ─── MILESTONES APPROACHING ───────────────
    const delayedMilestones = (milestones.data ?? []).filter(m => m.due_date && m.due_date < today && m.status === "active");
    if (delayedMilestones.length > 0) {
      items.push({ id: "delayed-milestones", icon: FolderKanban, title: `${delayedMilestones.length} milestone(s) delayed`, subtitle: "Update project timelines", severity: "error", href: "/projects", count: delayedMilestones.length, section: "milestones" });
    }

    const upcomingMilestones = (milestones.data ?? []).filter(m => {
      if (!m.due_date || m.status !== "active") return false;
      const d = new Date(m.due_date);
      const t = new Date(today);
      return d >= t && d <= new Date(t.getTime() + 14 * 86400000);
    });
    if (upcomingMilestones.length > 0) {
      items.push({ id: "upcoming-milestones", icon: Target, title: `${upcomingMilestones.length} milestone(s) due in 14 days`, subtitle: "Prepare deliverables", severity: "info", href: "/projects", count: upcomingMilestones.length, section: "milestones" });
    }

    // ─── GRANT TRANCHE RISK WARNINGS ──────────
    const allGrantData = grantsRes.data ?? [];
    const allTrancheData = tranchesRes.data ?? [];
    const allMilestones = milestones.data ?? [];
    let redTranches = 0;
    let amberTranches = 0;
    allTrancheData.forEach((t: any) => {
      const grant = allGrantData.find((g: any) => g.id === t.grant_id);
      if (!grant) return;
      const grantMs = allMilestones.filter((m: any) => m.project_id === grant.project_id);
      if (grantMs.some((m: any) => m.due_date && m.due_date < today && m.status !== "completed")) {
        redTranches++;
      } else if (t.status === 'pending') {
        amberTranches++;
      }
    });
    if (redTranches > 0) {
      items.push({ id: "red-tranches", icon: Siren, title: `${redTranches} tranche(s) at risk (RED)`, subtitle: "Overdue milestones linked to grant tranches", severity: "error", href: "/projects", count: redTranches, section: "milestones" });
    }
    if (amberTranches > 0) {
      items.push({ id: "amber-tranches", icon: AlertTriangle, title: `${amberTranches} tranche(s) need attention (AMBER)`, subtitle: "Pending tranches awaiting release", severity: "warning", href: "/projects", count: amberTranches, section: "milestones" });
    }

    // ─── VENDOR ACKNOWLEDGEMENT OVERDUE ───────
    try {
      const { data: overdueAcks } = await supabase
        .from("payment_acknowledgements")
        .select("id, confirmation_deadline")
        .eq("company_id", company.id)
        .eq("status", "awaiting_confirmation");
      const overdueAckCount = (overdueAcks ?? []).filter((a: any) => a.confirmation_deadline && a.confirmation_deadline < today).length;
      if (overdueAckCount > 0) {
        items.push({ id: "overdue-acks", icon: FileCheck, title: `${overdueAckCount} vendor acknowledgement(s) overdue`, subtitle: "Vendor has not confirmed payment receipt", severity: "warning", href: "/money", count: overdueAckCount, section: "payments" });
      }
    } catch {}

    // ─── INVESTOR FOLLOW-UPS ──────────────────
    if (dueFollowupCount > 0) {
      items.push({ id: "investor-followups", icon: UserCircle, title: `${dueFollowupCount} investor follow-up(s) due`, subtitle: "Reach out to maintain momentum", severity: "info", href: "/reports", count: dueFollowupCount, section: "investors" });
    }

    // ─── SMART INSIGHTS ───────────────────────
    if (missingReceipts > 0) {
      insightList.push({ icon: FileWarning, title: `${missingReceipts} expenses lack receipts`, description: "Upload documents via Upload Center to stay audit-ready.", severity: "warning" });
    }
    if (overdueCompliance.length > 0) {
      insightList.push({ icon: Shield, title: `${overdueCompliance.length} compliance items overdue`, description: "File immediately to avoid penalties and interest.", severity: "error" });
    }
    if (unpaidExpenses.length > 5) {
      insightList.push({ icon: CreditCard, title: "High number of unpaid expenses", description: "Clear payables to improve cash flow health and loan readiness.", severity: "warning" });
    }
    if ((capTable.data ?? []).length === 0) {
      insightList.push({ icon: TrendingUp, title: "Cap table not configured", description: "Add shareholders to improve investment readiness score.", severity: "info" });
    }
    if ((employees.data ?? []).length === 0) {
      insightList.push({ icon: Users, title: "No employees on record", description: "Add team members to People module for payroll and compliance.", severity: "info" });
    }

    // Add time estimates to all items
    items.forEach(item => {
      item.timeEstimate = getTimeEstimate(item);
    });

    setActions(items);
    setInsights(insightList);
    setLoading(false);
  }, [company]);

  useEffect(() => { load(); }, [load]);
  useRefetchOnFocus(load);

  // Load AI insights separately
  const loadAIInsights = useCallback(async () => {
    if (!company) return;
    setAiLoading(true);
    try {
      const res = await supabase.functions.invoke("firmyn-ai", {
        body: { company_id: company.id, mode: "dashboard", question: "" },
      });
      if (res.data?.insights) setAiInsights(res.data.insights);
    } catch {}
    setAiLoading(false);
  }, [company]);

  useEffect(() => { loadAIInsights(); }, [loadAIInsights]);

  // Quick milestone update handler
  const handleMilestoneComplete = async (milestoneId: string) => {
    if (!company) return;
    setUpdatingMilestone(milestoneId);
    try {
      await supabase.from("milestones").update({
        completion_percent: 100,
        status: "completed",
      }).eq("id", milestoneId);
      setQuickMilestones(prev => prev.filter(m => m.id !== milestoneId));
    } catch {}
    setUpdatingMilestone(null);
  };

  const severityColor = (s: string) => {
    switch (s) {
      case "error": return "bg-destructive/10 border-destructive/20";
      case "warning": return "bg-warning/10 border-warning/20";
      default: return "bg-primary/10 border-primary/20";
    }
  };
  const iconColor = (s: string) => {
    switch (s) {
      case "error": return "text-destructive";
      case "warning": return "text-warning";
      default: return "text-primary";
    }
  };

  const sections: { key: ActionItem["section"]; title: string; icon: any }[] = [
    { key: "tasks", title: "Today's Required Actions", icon: Zap },
    { key: "payments", title: "Payments Pending", icon: CreditCard },
    { key: "filings", title: "Filings Due", icon: Shield },
    { key: "documents", title: "Documents Missing", icon: FileWarning },
    { key: "approvals", title: "Awaiting Approval", icon: ThumbsUp },
    { key: "milestones", title: "Milestones", icon: FolderKanban },
    { key: "investors", title: "Investor Follow-ups", icon: UserCircle },
  ];

  if (loading) return <PageSkeleton />;

  // Show checklist first for new users (no actions = likely new)
  const isNewUser = actions.length === 0 && bankBalance === 0;

  return (
    <div>
      <GreetingBanner runwayMonths={opRunway} />
      <QuickActions />

      {/* For new users, show checklist prominently at top */}
      {isNewUser && <StartHereChecklist />}

      {/* Financial Summary Cards — persistent on Today page */}
      <StaggeredContainer className="grid gap-3 grid-cols-2 lg:grid-cols-4 mb-5">
        <motion.div variants={staggerItem}>
          <StatCard title="Cash in Bank" value={fmt(bankBalance)} icon={Landmark} sparkline={[bankBalance * 0.85, bankBalance * 0.9, bankBalance * 0.95, bankBalance]} />
        </motion.div>
        <motion.div variants={staggerItem}>
          <StatCard title="Operational Runway" value={opRunway !== null ? `${opRunway} months` : "—"} subtitle="Excl. capital expenditure" icon={TrendingDown} />
        </motion.div>
        <motion.div variants={staggerItem}>
          <StatCard title="Cash Exhaustion" value={cashExhaustionDate ? format(new Date(cashExhaustionDate), "dd MMM yyyy") : "—"} subtitle="Projected at current burn" icon={Clock} />
        </motion.div>
        <motion.div variants={staggerItem}>
          <StatCard title="Grant Utilization" value={grantUtilPct !== null ? `${grantUtilPct}%` : "No projects with budgets"} subtitle={grantReceived > 0 ? `${fmt(grantUtilized)} of ${fmt(grantReceived)}` : undefined} icon={Target} sparkline={grantUtilPct !== null ? [0, grantUtilPct * 0.3, grantUtilPct * 0.6, grantUtilPct] : undefined} />
        </motion.div>
      </StaggeredContainer>

      {/* Compliance Deadlines — surfaced from Governance */}
      {complianceDeadlines.length > 0 && (
        <Card className="mb-5 border-warning/20">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Shield className="h-4 w-4 text-warning" />
              Upcoming Compliance Deadlines
              <Badge variant="secondary" className="ml-auto">{complianceDeadlines.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {complianceDeadlines.map(c => {
                const isOverdue = c.daysLeft < 0;
                const isUrgent = c.daysLeft >= 0 && c.daysLeft <= 3;
                return (
                  <button
                    key={c.id}
                    onClick={() => navigate("/reports")}
                    className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-accent ${
                      isOverdue ? "border-destructive/30 bg-destructive/5" :
                      isUrgent ? "border-warning/30 bg-warning/5" :
                      "border-border"
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{c.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Badge variant="outline" className="text-[10px] h-4">{c.category}</Badge>
                        <span className={`text-[11px] font-medium ${
                          isOverdue ? "text-destructive" : isUrgent ? "text-warning" : "text-muted-foreground"
                        }`}>
                          {isOverdue ? `${Math.abs(c.daysLeft)}d overdue` :
                           c.daysLeft === 0 ? "Due today" :
                           `${c.daysLeft}d left`}
                        </span>
                      </div>
                    </div>
                    <CalendarDays className={`h-4 w-4 shrink-0 ${
                      isOverdue ? "text-destructive" : isUrgent ? "text-warning" : "text-muted-foreground"
                    }`} />
                  </button>
                );
              })}
            </div>
            <Button variant="ghost" size="sm" className="w-full mt-2 text-xs gap-1" onClick={() => navigate("/reports")}>
              View full compliance calendar <ChevronRight className="h-3 w-3" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Milestone Quick Updates — 1-tap from Today */}
      {quickMilestones.length > 0 && (
        <Card className="mb-5">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Target className="h-4 w-4 text-primary" />
              Milestone Updates
              <Badge variant="secondary" className="ml-auto">{quickMilestones.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {quickMilestones.map(m => {
              const isOverdue = m.due_date && isBefore(new Date(m.due_date), new Date());
              return (
                <div
                  key={m.id}
                  className={`flex items-center gap-3 rounded-lg border p-3 ${
                    isOverdue ? "border-destructive/20 bg-destructive/5" : "border-border"
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground truncate">{m.title}</p>
                      <Badge variant="outline" className="text-[10px] h-4 shrink-0">{m.project_name}</Badge>
                    </div>
                    <div className="flex items-center gap-3 mt-1.5">
                      <Progress value={m.completion_percent} className="h-1.5 flex-1" />
                      <span className="text-[11px] text-muted-foreground shrink-0">{m.completion_percent}%</span>
                      {m.due_date && (
                        <span className={`text-[11px] shrink-0 ${isOverdue ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                          {isOverdue ? "Overdue" : `Due ${format(new Date(m.due_date), "dd MMM")}`}
                        </span>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0 h-8 text-xs gap-1"
                    disabled={updatingMilestone === m.id}
                    onClick={() => handleMilestoneComplete(m.id)}
                  >
                    {updatingMilestone === m.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <CheckCircle className="h-3 w-3" />
                    )}
                    Done
                  </Button>
                </div>
              );
            })}
            <Button variant="ghost" size="sm" className="w-full text-xs gap-1" onClick={() => navigate("/projects")}>
              View all milestones <ChevronRight className="h-3 w-3" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* For returning users, show checklist in normal position */}
      {!isNewUser && <StartHereChecklist />}

      {/* Pending Transaction Confirmations */}
      <div className="mb-6">
        <TransactionConfirmation />
      </div>

      {loading ? (
        <div className="grid gap-3 grid-cols-1 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-3">
            <SkeletonCard lines={4} />
            <SkeletonCard lines={3} />
          </div>
          <div className="space-y-3">
            <SkeletonCard lines={5} />
            <SkeletonCard lines={3} />
          </div>
        </div>
      ) : actions.length === 0 && insights.length === 0 && todayTasks.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <CheckCircle2 className="h-12 w-12 text-chart-2 mx-auto mb-3" />
            <h3 className="text-lg font-medium text-foreground">All clear!</h3>
            <p className="text-sm text-muted-foreground mt-1">No pending actions right now. You're on top of everything.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Action Items - takes 2 columns */}
          <div className="lg:col-span-2 space-y-3">
            {/* Today's Tasks (from tasks table) */}
            {todayTasks.length > 0 && (
              <Card className="border-primary/20">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                    <Zap className="h-4 w-4 text-primary" />
                    Today's Required Actions
                    <Badge variant="secondary" className="ml-auto">{todayTasks.length}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {todayTasks.slice(0, 5).map(task => {
                    const isOverdue = task.due_date && isBefore(new Date(task.due_date), new Date());
                    const pConfig = priorityConfig[task.priority] || priorityConfig.low;
                    return (
                      <button
                        key={task.id}
                        onClick={() => navigate("/tasks")}
                        className={`w-full flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-accent text-left ${
                          isOverdue ? "border-destructive/30 bg-destructive/5" : "border-primary/10 bg-primary/5"
                        }`}
                      >
                        <Zap className={`h-4 w-4 shrink-0 ${isOverdue ? "text-destructive" : "text-primary"}`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground">{task.title}</p>
                          <div className="flex items-center gap-2 mt-0.5 text-[10px] text-muted-foreground">
                            <span className="capitalize">{task.linked_module}</span>
                            {task.due_date && (
                              <span className={isOverdue ? "text-destructive" : ""}>
                                Due {format(new Date(task.due_date), "dd MMM")}
                              </span>
                            )}
                            {task.source === "auto" && (
                              <Badge variant="outline" className="text-[9px] h-4">Auto</Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Badge className={`text-[10px] ${pConfig.color}`}>
                            {pConfig.label}
                          </Badge>
                          <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                            <Timer className="h-3 w-3" /> ~5m
                          </span>
                        </div>
                      </button>
                    );
                  })}
                  {todayTasks.length > 5 && (
                    <Button variant="ghost" size="sm" className="w-full text-xs gap-1" onClick={() => navigate("/tasks")}>
                      View all {todayTasks.length} tasks <ChevronRight className="h-3 w-3" />
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}

            {sections.filter(s => s.key !== "tasks").map(({ key, title, icon: SectionIcon }) => {
              const sectionItems = actions.filter(a => a.section === key);
              if (sectionItems.length === 0) return null;
              return (
                <Card key={key}>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                      <SectionIcon className="h-4 w-4 text-muted-foreground" />
                      {title}
                      <Badge variant="secondary" className="ml-auto">{sectionItems.length}</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {sectionItems.map(action => {
                      const Icon = action.icon;
                      return (
                        <button
                          key={action.id}
                          onClick={() => navigate(action.href)}
                          className={`w-full flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-accent text-left ${severityColor(action.severity)}`}
                        >
                          <Icon className={`h-5 w-5 shrink-0 ${iconColor(action.severity)}`} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground">{action.title}</p>
                            <p className="text-xs text-muted-foreground">{action.subtitle}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {action.timeEstimate && (
                              <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                <Timer className="h-3 w-3" /> {action.timeEstimate}
                              </span>
                            )}
                            {action.count && (
                              <Badge variant={action.severity === "error" ? "destructive" : action.severity === "warning" ? "secondary" : "outline"}>
                                {action.count}
                              </Badge>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </CardContent>
                </Card>
              );
            })}

            {/* Company Activity Feed — shows the platform is "alive" */}
            <ActivityFeed />
          </div>

          {/* Smart Insights Panel */}
          <div className="space-y-4">
            {/* AI-Powered Insights */}
            <Card className="border-primary/20">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <Brain className="h-4 w-4 text-primary" />
                  Firmyn AI Insights
                  <Badge variant="secondary" className="text-[10px] ml-auto">AI</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {aiLoading ? (
                  <div className="flex items-center gap-2 py-3 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Analyzing company data…
                  </div>
                ) : aiInsights.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-2">No AI recommendations right now.</p>
                ) : (
                  aiInsights.map((insight, i) => {
                    const iconMap: Record<string, any> = {
                      TrendingDown, AlertTriangle, Shield, Users, Receipt, Target, BarChart3,
                    };
                    const AIIcon = iconMap[insight.icon] || Lightbulb;
                    return (
                      <div key={i} className={`rounded-lg border p-3 ${severityColor(insight.severity)}`}>
                        <div className="flex items-start gap-2">
                          <AIIcon className={`h-4 w-4 shrink-0 mt-0.5 ${iconColor(insight.severity)}`} />
                          <div>
                            <p className="text-sm font-medium text-foreground">{insight.title}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{insight.description}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-xs gap-1.5"
                  onClick={() => navigate("/ask-firmyn")}
                >
                  <Brain className="h-3 w-3" /> Ask Firmyn AI a question <ChevronRight className="h-3 w-3" />
                </Button>
              </CardContent>
            </Card>

            {/* Manual Insights */}
            {insights.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                    <Lightbulb className="h-4 w-4 text-warning" />
                    Smart Alerts
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {insights.map((insight, i) => {
                    const Icon = insight.icon;
                    return (
                      <div key={i} className={`rounded-lg border p-3 ${severityColor(insight.severity)}`}>
                        <div className="flex items-start gap-2">
                          <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${iconColor(insight.severity)}`} />
                          <div>
                            <p className="text-sm font-medium text-foreground">{insight.title}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{insight.description}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            {/* AI Guided Actions */}
            <AIInsightPanel
              title="What To Do Next"
              loading={guidedActions.loading}
              error={guidedActions.error}
              onRun={() => guidedActions.run({ role })}
              compact
            >
              {guidedActions.data?.daily_focus && (
                <p className="text-xs font-medium text-primary mb-2 flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> {guidedActions.data.daily_focus}
                </p>
              )}
              <div className="space-y-1.5">
                {(guidedActions.data?.actions ?? []).slice(0, 5).map((a: any, i: number) => (
                  <div key={i} className="flex items-start gap-2 text-xs p-2 rounded-md bg-muted/30">
                    <Badge variant="outline" className="text-[9px] h-4 min-w-[18px] justify-center">{a.priority}</Badge>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground">{a.title}</p>
                      <p className="text-muted-foreground">{a.reason}</p>
                    </div>
                    <Badge variant={a.impact === "high" ? "destructive" : "secondary"} className="text-[9px]">{a.effort_minutes}m</Badge>
                  </div>
                ))}
              </div>
              {!guidedActions.data && !guidedActions.loading && (
                <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => guidedActions.run({ role })}>
                  <Brain className="h-3 w-3 mr-1" /> Generate AI recommendations
                </Button>
              )}
            </AIInsightPanel>

            {/* Cash Flow Forecast */}
            <AIInsightPanel
              title="Cash Flow Forecast"
              loading={cashflow.loading}
              error={cashflow.error}
              onRun={() => cashflow.run()}
              compact
            >
              {cashflow.data?.summary && (
                <p className="text-xs text-foreground mb-2">{cashflow.data.summary}</p>
              )}
              {(cashflow.data?.alerts ?? []).map((a: any, i: number) => (
                <div key={i} className={`rounded-md border p-2 text-xs mb-1 ${a.severity === "error" ? "border-destructive/20 bg-destructive/5" : "border-warning/20 bg-warning/5"}`}>
                  <span className="font-medium">{a.month}:</span> {a.message}
                </div>
              ))}
              {(cashflow.data?.recommendations ?? []).length > 0 && (
                <div className="mt-2 space-y-1">
                  {cashflow.data.recommendations.slice(0, 3).map((r: string, i: number) => (
                    <p key={i} className="text-[11px] text-muted-foreground">• {r}</p>
                  ))}
                </div>
              )}
              {!cashflow.data && !cashflow.loading && (
                <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => cashflow.run()}>
                  <TrendingUp className="h-3 w-3 mr-1" /> Forecast cash flow
                </Button>
              )}
            </AIInsightPanel>

            {/* Weekly Reflection */}
            <WeeklyReflectionCard />

            {/* My Actions Panel */}
            <MyActionsPanel />

            {/* Quick Stats */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  At a Glance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  {(actions.length > 0 || todayTasks.length > 0) ? (
                    <>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Pending tasks</span>
                        <span className="font-medium text-foreground">{todayTasks.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Action items</span>
                        <span className="font-medium text-foreground">{actions.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Critical</span>
                        <span className="font-medium text-destructive">{actions.filter(a => a.severity === "error").length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Needs attention</span>
                        <span className="font-medium text-warning">{actions.filter(a => a.severity === "warning").length}</span>
                      </div>
                    </>
                  ) : (
                    <p className="text-muted-foreground text-xs">Everything looks good!</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
