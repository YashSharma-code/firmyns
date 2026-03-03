/**
 * Aggregates all startup data for the Incubator Portfolio Auto-Report.
 * No manual data entry — pulls everything from existing platform records.
 */
import { supabase } from "@/integrations/supabase/client";

export interface StartupReport {
  company: {
    id: string;
    name: string;
    cin?: string;
    pan?: string;
    industry_type?: string;
    website?: string;
    created_at: string;
  };
  profile?: {
    sector?: string;
    stage?: string;
    business_model?: string;
    value_proposition?: string;
    tam?: number;
    sam?: number;
    som?: number;
  };
  founders: { name: string; designation?: string; email?: string }[];
  funding: {
    rounds: { round_name: string; amount_raised: number; date: string }[];
    grants: { grant_name: string; sanctioned_amount: number; status: string }[];
    totalReceived: number;
    totalUtilized: number;
  };
  milestones: {
    total: number;
    completed: number;
    inProgress: number;
    delayed: number;
    items: { title: string; status: string; due_date?: string; completion_percent: number }[];
  };
  compliance: {
    total: number;
    completed: number;
    overdue: number;
    pending: number;
    items: { name: string; category: string; status: string; due_date: string }[];
  };
  documents: {
    total: number;
    categories: Record<string, number>;
  };
  activities: {
    recentCount: number;
    lastActivity?: string;
    items: { action: string; entity_type: string; entity_label?: string; created_at: string }[];
  };
  team: {
    totalEmployees: number;
    activeEmployees: number;
    recentHires: number;
  };
  riskFlags: string[];
}

export interface PortfolioSummary {
  totalStartups: number;
  activeStartups: number;
  inactiveStartups: number;
  totalFundsReceived: number;
  totalFundsUtilized: number;
  overallMilestoneCompletion: number;
  overallComplianceRate: number;
  upcomingRisks: string[];
  generatedAt: string;
  reportPeriod: string;
}

export interface PortfolioReportData {
  summary: PortfolioSummary;
  startups: StartupReport[];
}

export async function fetchPortfolioReportData(
  companyIds: string[],
  periodLabel: string
): Promise<PortfolioReportData> {
  const startups: StartupReport[] = [];
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString();

  for (const cid of companyIds) {
    // Fetch all data for this company in parallel
    const [
      { data: company },
      { data: founders },
      { data: rounds },
      { data: grants },
      { data: tranches },
      { data: expenses },
      { data: milestones },
      { data: compItems },
      { data: docs },
      { data: recentActs },
      { data: employees },
      { data: profile },
      { data: payslips },
    ] = await Promise.all([
      supabase.from("companies").select("id, name, cin, pan, industry_type, website, created_at").eq("id", cid).single(),
      supabase.from("employees").select("name, designation, email").eq("company_id", cid).in("designation", ["Founder", "Co-Founder", "CEO", "CTO", "Director"]).limit(10),
      supabase.from("funding_rounds").select("round_name, amount_raised, date").eq("company_id", cid).order("date"),
      supabase.from("csr_grants").select("grant_name, sanctioned_amount, status").eq("company_id", cid),
      supabase.from("csr_tranches").select("amount, grant_id").eq("company_id", cid),
      supabase.from("expenses").select("amount, paid_amount, status").eq("company_id", cid),
      supabase.from("milestones").select("title, status, due_date, completion_percent").eq("company_id", cid).order("due_date"),
      supabase.from("compliance_items").select("name, category, status, due_date").eq("company_id", cid).order("due_date"),
      supabase.from("documents").select("category").eq("company_id", cid).eq("is_deleted", false),
      supabase.from("activity_log").select("action, entity_type, entity_label, created_at").eq("company_id", cid).order("created_at", { ascending: false }).limit(20),
      supabase.from("employees").select("id, status, join_date").eq("company_id", cid),
      supabase.from("company_profiles").select("sector, stage, business_model, value_proposition, tam, sam, som").eq("company_id", cid).maybeSingle(),
      supabase.from("payslips").select("net_pay").eq("company_id", cid),
    ]);

    if (!company) continue;

    // Funding
    const totalRaised = (rounds ?? []).reduce((s, r) => s + (r.amount_raised ?? 0), 0);
    const totalGranted = (grants ?? []).reduce((s, g) => s + (g.sanctioned_amount ?? 0), 0);
    const totalReceived = totalRaised + totalGranted;
    const expenseUtilized = (expenses ?? []).reduce((s, e) => s + (e.paid_amount ?? 0), 0);
    const payrollUtilized = (payslips ?? []).reduce((s: number, p: any) => s + Number(p.net_pay || 0), 0);
    const totalUtilized = expenseUtilized + payrollUtilized;

    // Milestones
    const ms = milestones ?? [];
    const now = new Date();
    const delayed = ms.filter(m => m.status !== "completed" && m.due_date && new Date(m.due_date) < now).length;

    // Compliance
    const ci = compItems ?? [];
    const compCompleted = ci.filter(c => c.status === "completed").length;
    const compOverdue = ci.filter(c => c.status !== "completed" && c.due_date && new Date(c.due_date) < now).length;

    // Documents by category
    const docCats: Record<string, number> = {};
    (docs ?? []).forEach(d => { docCats[d.category ?? "Uncategorized"] = (docCats[d.category ?? "Uncategorized"] ?? 0) + 1; });

    // Team
    const emps = employees ?? [];
    const activeEmps = emps.filter(e => e.status === "active").length;
    const recentHires = emps.filter(e => e.join_date && new Date(e.join_date) >= new Date(thirtyDaysAgo)).length;

    // Activities
    const acts = recentActs ?? [];

    // Risk flags — enhanced detection
    const riskFlags: string[] = [];
    if (delayed > 0) riskFlags.push(`${delayed} milestone(s) delayed past due date`);
    if (compOverdue > 0) riskFlags.push(`${compOverdue} compliance item(s) overdue`);
    const gstOverdue = ci.filter(c => c.category === "GST" && c.status !== "completed" && c.due_date && new Date(c.due_date) < now).length;
    if (gstOverdue > 0) riskFlags.push(`${gstOverdue} GST filing(s) overdue`);
    const tdsOverdue = ci.filter(c => c.category === "TDS" && c.status !== "completed" && c.due_date && new Date(c.due_date) < now).length;
    if (tdsOverdue > 0) riskFlags.push(`${tdsOverdue} TDS filing(s) overdue`);
    if (acts.length === 0) riskFlags.push("No recent activity recorded");
    if (totalReceived > 0 && totalUtilized / totalReceived < 0.3) riskFlags.push("Low fund utilization (<30%)");
    if (totalReceived > 0 && totalUtilized / totalReceived > 0.9) riskFlags.push("Fund utilization >90% — near exhaustion");
    if (activeEmps === 0) riskFlags.push("No active team members");
    if (recentHires === 0 && activeEmps < 3) riskFlags.push("Low team size with no recent hiring");
    if ((docs ?? []).length < 5) riskFlags.push("Insufficient documentation (<5 documents)");
    const stagnantMs = ms.filter(m => m.status === "in_progress" && m.completion_percent < 10 && m.due_date && new Date(m.due_date) < new Date(Date.now() + 30 * 86400000)).length;
    if (stagnantMs > 0) riskFlags.push(`${stagnantMs} milestone(s) with <10% progress nearing deadline`);
    if ((founders ?? []).length === 0) riskFlags.push("No founders/leadership identified");

    startups.push({
      company: {
        id: company.id,
        name: company.name,
        cin: company.cin ?? undefined,
        pan: company.pan ?? undefined,
        industry_type: company.industry_type ?? undefined,
        website: company.website ?? undefined,
        created_at: company.created_at,
      },
      profile: profile ? {
        sector: profile.sector ?? undefined,
        stage: profile.stage ?? undefined,
        business_model: profile.business_model ?? undefined,
        value_proposition: profile.value_proposition ?? undefined,
        tam: profile.tam ?? undefined,
        sam: profile.sam ?? undefined,
        som: profile.som ?? undefined,
      } : undefined,
      founders: (founders ?? []).map(f => ({ name: f.name, designation: f.designation ?? undefined, email: f.email ?? undefined })),
      funding: {
        rounds: (rounds ?? []).map(r => ({ round_name: r.round_name, amount_raised: r.amount_raised ?? 0, date: r.date ?? "" })),
        grants: (grants ?? []).map(g => ({ grant_name: g.grant_name, sanctioned_amount: g.sanctioned_amount, status: g.status })),
        totalReceived,
        totalUtilized,
      },
      milestones: {
        total: ms.length,
        completed: ms.filter(m => m.status === "completed").length,
        inProgress: ms.filter(m => m.status === "in_progress").length,
        delayed,
        items: ms.slice(0, 10).map(m => ({ title: m.title, status: m.status, due_date: m.due_date ?? undefined, completion_percent: m.completion_percent ?? 0 })),
      },
      compliance: {
        total: ci.length,
        completed: compCompleted,
        overdue: compOverdue,
        pending: ci.length - compCompleted,
        items: ci.filter(c => c.status !== "completed").slice(0, 10).map(c => ({ name: c.name, category: c.category, status: c.status, due_date: c.due_date })),
      },
      documents: { total: (docs ?? []).length, categories: docCats },
      activities: {
        recentCount: acts.length,
        lastActivity: acts[0]?.created_at,
        items: acts.slice(0, 5).map(a => ({ action: a.action, entity_type: a.entity_type, entity_label: a.entity_label ?? undefined, created_at: a.created_at })),
      },
      team: { totalEmployees: emps.length, activeEmployees: activeEmps, recentHires },
      riskFlags,
    });
  }

  // Portfolio summary
  const totalFundsReceived = startups.reduce((s, st) => s + st.funding.totalReceived, 0);
  const totalFundsUtilized = startups.reduce((s, st) => s + st.funding.totalUtilized, 0);
  const totalMilestones = startups.reduce((s, st) => s + st.milestones.total, 0);
  const completedMilestones = startups.reduce((s, st) => s + st.milestones.completed, 0);
  const totalComp = startups.reduce((s, st) => s + st.compliance.total, 0);
  const completedComp = startups.reduce((s, st) => s + st.compliance.completed, 0);

  const upcomingRisks: string[] = [];
  const riskyStartups = startups.filter(s => s.riskFlags.length > 0);
  riskyStartups.forEach(s => {
    s.riskFlags.forEach(f => upcomingRisks.push(`${s.company.name}: ${f}`));
  });

  return {
    summary: {
      totalStartups: startups.length,
      activeStartups: startups.filter(s => s.team.activeEmployees > 0 || s.activities.recentCount > 0).length,
      inactiveStartups: startups.filter(s => s.team.activeEmployees === 0 && s.activities.recentCount === 0).length,
      totalFundsReceived,
      totalFundsUtilized,
      overallMilestoneCompletion: totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0,
      overallComplianceRate: totalComp > 0 ? Math.round((completedComp / totalComp) * 100) : 0,
      upcomingRisks,
      generatedAt: new Date().toLocaleString("en-IN"),
      reportPeriod: periodLabel,
    },
    startups,
  };
}
