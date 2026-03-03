import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import PageHeader from "@/components/shared/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  IndianRupee, Shield, FolderKanban, Users, Cpu,
  TrendingUp, CheckCircle2, XCircle, Target,
} from "lucide-react";
import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from "recharts";

interface PillarScore {
  name: string;
  score: number;
  max: number;
  icon: any;
  checks: { label: string; pass: boolean; points: number }[];
}

export default function ReadinessScore() {
  const { company } = useCompany();
  const [pillars, setPillars] = useState<PillarScore[]>([]);
  const [totalScore, setTotalScore] = useState(0);
  const [loading, setLoading] = useState(true);

  const compute = async () => {
    if (!company) return;
    const [expenses, invoices, payments, payslips, compliance, projects, milestones,
           documents, capTable, founders, contracts, ipAssets, innovations,
           bankAccounts, bankTxns, employees] = await Promise.all([
      supabase.from("expenses").select("id, amount, paid_amount, status").eq("company_id", company.id),
      supabase.from("invoices").select("id, total_amount, status").eq("company_id", company.id),
      supabase.from("payments").select("id, amount").eq("company_id", company.id),
      supabase.from("payslips").select("id").eq("company_id", company.id),
      supabase.from("compliance_items").select("id, status, due_date, category").eq("company_id", company.id),
      supabase.from("projects").select("id").eq("company_id", company.id),
      supabase.from("milestones").select("id, status, completion_percent").eq("company_id", company.id),
      supabase.from("documents").select("id, entity_type").eq("company_id", company.id),
      supabase.from("cap_table_entries").select("id").eq("company_id", company.id),
      supabase.from("founder_agreements").select("id").eq("company_id", company.id),
      supabase.from("contracts_register").select("id").eq("company_id", company.id),
      supabase.from("ip_assets").select("id").eq("company_id", company.id),
      supabase.from("innovation_register").select("id").eq("company_id", company.id),
      supabase.from("bank_accounts").select("id").eq("company_id", company.id),
      supabase.from("bank_transactions").select("id, is_reconciled").eq("company_id", company.id),
      supabase.from("employees").select("id").eq("company_id", company.id).eq("status", "active"),
    ]);

    const today = new Date().toISOString().split("T")[0];
    const expData = expenses.data ?? [];
    const invData = invoices.data ?? [];
    const reconciledPct = (bankTxns.data ?? []).length > 0
      ? (bankTxns.data ?? []).filter(t => t.is_reconciled).length / (bankTxns.data ?? []).length
      : 0;
    const complianceData = compliance.data ?? [];
    const overdueCompliance = complianceData.filter(c => c.due_date < today && c.status !== "completed");
    const gstItems = complianceData.filter(c => c.status === "completed");
    const milestonesData = milestones.data ?? [];
    const docData = documents.data ?? [];
    const expenseDocIds = new Set(docData.filter(d => d.entity_type === "expense").map(d => d.id));

    const finance: PillarScore = {
      name: "Finance", score: 0, max: 20, icon: IndianRupee,
      checks: [
        { label: "Books updated (expenses recorded)", pass: expData.length > 0, points: 5 },
        { label: "Bank reconciliation >50%", pass: reconciledPct > 0.5, points: 5 },
        { label: "Financial statements (invoices generated)", pass: invData.length > 0, points: 5 },
        { label: "Runway calculated (bank account set up)", pass: (bankAccounts.data ?? []).length > 0, points: 5 },
      ],
    };
    finance.checks.forEach(c => { if (c.pass) finance.score += c.points; });

    const comp: PillarScore = {
      name: "Compliance", score: 0, max: 20, icon: Shield,
      checks: [
        { label: "GST filings on time", pass: overdueCompliance.filter(c => c.category === "GST").length === 0, points: 5 },
        { label: "TDS compliance", pass: overdueCompliance.filter(c => c.category === "TDS").length === 0, points: 5 },
        { label: "No overdue filings", pass: overdueCompliance.length === 0, points: 5 },
        { label: "Audit logs maintained", pass: docData.length > 5, points: 5 },
      ],
    };
    comp.checks.forEach(c => { if (c.pass) comp.score += c.points; });

    const ops: PillarScore = {
      name: "Operations", score: 0, max: 20, icon: FolderKanban,
      checks: [
        { label: "Projects tracked", pass: (projects.data ?? []).length > 0, points: 5 },
        { label: "Milestones updated", pass: milestonesData.some(m => m.completion_percent > 0), points: 5 },
        { label: "Vendor documents uploaded", pass: docData.filter(d => d.entity_type === "expense" || d.entity_type === "other").length > 0, points: 5 },
        { label: "Receipts attached", pass: expData.length === 0 || expenseDocIds.size > 0, points: 5 },
      ],
    };
    ops.checks.forEach(c => { if (c.pass) ops.score += c.points; });

    const gov: PillarScore = {
      name: "Governance", score: 0, max: 20, icon: Users,
      checks: [
        { label: "Cap table maintained", pass: (capTable.data ?? []).length > 0, points: 5 },
        { label: "Founder vesting recorded", pass: (founders.data ?? []).length > 0, points: 5 },
        { label: "Board meetings / compliance logged", pass: gstItems.length > 0, points: 5 },
        { label: "Contracts stored", pass: (contracts.data ?? []).length > 0, points: 5 },
      ],
    };
    gov.checks.forEach(c => { if (c.pass) gov.score += c.points; });

    const tech: PillarScore = {
      name: "Technology & IP", score: 0, max: 20, icon: Cpu,
      checks: [
        { label: "IP register maintained", pass: (ipAssets.data ?? []).length > 0, points: 5 },
        { label: "Patents or trademarks filed", pass: (ipAssets.data ?? []).length > 0, points: 5 },
        { label: "Innovation register active", pass: (innovations.data ?? []).length > 0, points: 5 },
        { label: "Team in place", pass: (employees.data ?? []).length >= 2, points: 5 },
      ],
    };
    tech.checks.forEach(c => { if (c.pass) tech.score += c.points; });

    const allPillars = [finance, comp, ops, gov, tech];
    const total = allPillars.reduce((s, p) => s + p.score, 0);
    setPillars(allPillars);
    setTotalScore(total);
    setLoading(false);
  };

  useEffect(() => { compute(); }, [company]);
  useRefetchOnFocus(compute);

  const scoreColor = totalScore >= 75 ? "text-chart-2" : totalScore >= 50 ? "text-warning" : "text-destructive";
  const scoreLabel = totalScore >= 75 ? "Investment Ready" : totalScore >= 50 ? "Improving" : "Needs Work";

  return (
    <div className="animate-fade-in">
      <PageHeader title="Startup Readiness Score" description="0–100 investment readiness assessment across 5 pillars" pageType="insight" />

      {loading ? (
        <p className="text-sm text-muted-foreground">Computing score…</p>
      ) : (
        <>
          {/* Score Hero */}
          <Card className="mb-6">
            <CardContent className="py-8">
              <div className="flex flex-col md:flex-row items-center gap-8">
                <div className="w-48 h-48">
                  <ResponsiveContainer>
                    <RadialBarChart
                      innerRadius="70%"
                      outerRadius="100%"
                      data={[{ value: totalScore, fill: totalScore >= 75 ? "hsl(var(--chart-2))" : totalScore >= 50 ? "hsl(var(--warning))" : "hsl(var(--destructive))" }]}
                      startAngle={90}
                      endAngle={-270}
                    >
                      <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                      <RadialBar dataKey="value" cornerRadius={10} background={{ fill: "hsl(var(--muted))" }} />
                    </RadialBarChart>
                  </ResponsiveContainer>
                  <div className="text-center -mt-28">
                    <span className={`text-4xl font-bold ${scoreColor}`}>{totalScore}</span>
                    <span className="text-lg text-muted-foreground">/100</span>
                  </div>
                </div>
                <div>
                  <Badge variant={totalScore >= 75 ? "default" : totalScore >= 50 ? "secondary" : "destructive"} className="text-sm mb-2">
                    {scoreLabel}
                  </Badge>
                  <h2 className="text-2xl font-semibold text-foreground">Startup Readiness Score</h2>
                  <p className="text-sm text-muted-foreground mt-1 max-w-md">
                    Based on {pillars.reduce((s, p) => s + p.checks.length, 0)} checks across Finance, Compliance, Operations, Governance, and Technology.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pillar Breakdown */}
          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {pillars.map(pillar => {
              const Icon = pillar.icon;
              const pct = Math.round((pillar.score / pillar.max) * 100);
              return (
                <Card key={pillar.name}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Icon className="h-4 w-4" />
                        {pillar.name}
                      </span>
                      <span className="text-lg font-mono">{pillar.score}/{pillar.max}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Progress value={pct} className="h-2 mb-3" />
                    <div className="space-y-1.5">
                      {pillar.checks.map(check => (
                        <div key={check.label} className="flex items-center gap-2 text-sm">
                          {check.pass ? (
                            <CheckCircle2 className="h-4 w-4 text-chart-2 shrink-0" />
                          ) : (
                            <XCircle className="h-4 w-4 text-muted-foreground/40 shrink-0" />
                          )}
                          <span className={check.pass ? "text-foreground" : "text-muted-foreground"}>
                            {check.label}
                          </span>
                          <span className="ml-auto text-xs text-muted-foreground">{check.points}pts</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Actionable Recommendations */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Target className="h-4 w-4" /> Action Items to Improve Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(() => {
                  const actionMap: Record<string, { action: string; link: string }> = {
                    "Books updated (expenses recorded)": { action: "Record at least one expense in Money module", link: "/money" },
                    "Bank reconciliation >50%": { action: "Upload bank statements and reconcile transactions", link: "/finance" },
                    "Financial statements (invoices generated)": { action: "Create your first sales invoice", link: "/sales" },
                    "Runway calculated (bank account set up)": { action: "Add a bank account in Finance", link: "/finance" },
                    "GST filings on time": { action: "Complete overdue GST filings in Compliance Calendar", link: "/governance?tab=compliance" },
                    "TDS compliance": { action: "File pending TDS returns", link: "/governance?tab=compliance" },
                    "No overdue filings": { action: "Clear all overdue compliance items", link: "/governance?tab=compliance" },
                    "Audit logs maintained": { action: "Upload at least 6 documents to build audit trail", link: "/documents" },
                    "Projects tracked": { action: "Create your first project", link: "/projects" },
                    "Milestones updated": { action: "Update milestone progress in Project Workspace", link: "/projects" },
                    "Vendor documents uploaded": { action: "Upload vendor invoices or contracts", link: "/documents" },
                    "Receipts attached": { action: "Attach receipts to recorded expenses", link: "/documents" },
                    "Cap table maintained": { action: "Add shareholders to your cap table", link: "/ownership" },
                    "Founder vesting recorded": { action: "Record founder vesting agreements", link: "/ownership" },
                    "Board meetings / compliance logged": { action: "Complete at least one compliance item", link: "/governance?tab=compliance" },
                    "Contracts stored": { action: "Add vendor or service contracts", link: "/governance?tab=risk" },
                    "IP register maintained": { action: "Register your IP assets (trademarks, patents)", link: "/governance?tab=tech-ip" },
                    "Patents or trademarks filed": { action: "File at least one IP asset", link: "/governance?tab=tech-ip" },
                    "Innovation register active": { action: "Add innovations to the register", link: "/governance?tab=tech-ip" },
                    "Team in place": { action: "Add at least 2 active employees", link: "/people" },
                  };
                  const recs = pillars.flatMap(p =>
                    p.checks.filter(c => !c.pass).map(c => ({
                      pillar: p.name,
                      ...c,
                      ...(actionMap[c.label] || { action: c.label, link: "#" }),
                    }))
                  ).slice(0, 10);
                  return recs.length > 0 ? recs.map((rec, i) => (
                    <div key={i} className="rounded-lg border p-3 space-y-1">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="text-xs shrink-0">{rec.pillar}</Badge>
                        <span className="text-sm font-medium text-foreground">{rec.label}</span>
                        <span className="ml-auto text-xs text-muted-foreground">+{rec.points}pts</span>
                      </div>
                      <p className="text-xs text-muted-foreground ml-0">
                        → {rec.action}{" "}
                        <a href={rec.link} className="text-primary underline hover:no-underline">Go →</a>
                      </p>
                    </div>
                  )) : (
                    <p className="text-sm text-chart-2 font-medium">🎉 All checks passed! Your startup is investor-ready.</p>
                  );
                })()}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
