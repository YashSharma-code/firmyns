import { useEffect, useState, useCallback } from "react";
import type { Json } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { generateReadinessReportPDF } from "@/lib/pdf-generator-readiness";
import PageHeader from "@/components/shared/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Target, CheckCircle2, XCircle, AlertTriangle, Shield,
  FileText, Users, IndianRupee, Cpu, FolderKanban,
  Download, Share2, Link, Loader2, Copy,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ReadinessCheck {
  category: string;
  item: string;
  status: "pass" | "fail" | "warning";
  detail: string;
}

export default function ReadinessReport() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [checks, setChecks] = useState<ReadinessCheck[]>([]);
  const [score, setScore] = useState(0);
  const [maxScore, setMaxScore] = useState(0);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [reports, setReports] = useState<Record<string, unknown>[]>([]);

  const analyze = useCallback(async () => {
    if (!company) return;
    setLoading(true);

    const [companyRes, capRes, empRes, complianceRes, docsRes, contractsRes, ipRes, bankRes, milestonesRes, reportsRes, grantsRes, tranchesRes, expPayRes] = await Promise.all([
      supabase.from("companies").select("*").eq("id", company.id).single(),
      supabase.from("cap_table_entries").select("id, shareholder_name, shares, percentage").eq("company_id", company.id),
      supabase.from("employees").select("id, name, status, offer_letter_path").eq("company_id", company.id),
      supabase.from("compliance_items").select("id, name, due_date, status, category").eq("company_id", company.id),
      supabase.from("documents").select("id, entity_type, category, file_name").eq("company_id", company.id).eq("is_deleted", false),
      supabase.from("contracts_register").select("id, title, status, nda_signed, ip_ownership").eq("company_id", company.id),
      supabase.from("ip_assets").select("id, type, title, status").eq("company_id", company.id),
      supabase.from("bank_accounts").select("id, current_balance").eq("company_id", company.id),
      supabase.from("milestones").select("id, status").eq("company_id", company.id),
      supabase.from("readiness_reports").select("*").eq("company_id", company.id).order("created_at", { ascending: false }).limit(5),
      supabase.from("csr_grants").select("id, grant_name, sanctioned_amount, discount_rate, monthly_burn").eq("company_id", company.id),
      supabase.from("csr_tranches").select("id, grant_id, amount, received_date, expected_date, risk_haircut").eq("company_id", company.id),
      supabase.from("expense_payments").select("id, amount, expense_id").eq("company_id", company.id).eq("is_voided", false),
    ]);

    const c = companyRes.data;
    const cap = capRes.data ?? [];
    const employees = empRes.data ?? [];
    const compliance = complianceRes.data ?? [];
    const docs = docsRes.data ?? [];
    const contracts = contractsRes.data ?? [];
    const ip = ipRes.data ?? [];
    const banks = bankRes.data ?? [];
    const ms = milestonesRes.data ?? [];

    setReports((reportsRes.data ?? []) as Record<string, unknown>[]);

    const today = new Date().toISOString().split("T")[0];
    const overdueCompliance = compliance.filter(i => i.due_date < today && i.status !== "completed");
    const activeEmployees = employees.filter(e => e.status === "active");

    const items: ReadinessCheck[] = [];

    // Corporate identity
    items.push({ category: "Corporate", item: "CIN registered", status: c?.cin ? "pass" : "fail", detail: c?.cin || "Missing CIN number" });
    items.push({ category: "Corporate", item: "PAN registered", status: c?.pan ? "pass" : "fail", detail: c?.pan || "Missing PAN" });
    items.push({ category: "Corporate", item: "GSTIN configured", status: c?.gstin ? "pass" : "fail", detail: c?.gstin || "Missing GSTIN" });
    items.push({ category: "Corporate", item: "Registered address", status: c?.registered_address ? "pass" : "fail", detail: c?.registered_address || "Not set" });

    // Cap table
    items.push({ category: "Cap Table", item: "Shareholders added", status: cap.length > 0 ? "pass" : "fail", detail: cap.length > 0 ? `${cap.length} shareholders` : "No cap table entries" });
    const totalPct = cap.reduce((s, e) => s + Number(e.percentage || 0), 0);
    items.push({ category: "Cap Table", item: "Shareholding adds to 100%", status: Math.abs(totalPct - 100) < 1 ? "pass" : totalPct > 0 ? "warning" : "fail", detail: `Currently ${totalPct.toFixed(1)}%` });

    // Compliance
    items.push({ category: "Compliance", item: "No overdue filings", status: overdueCompliance.length === 0 ? "pass" : "fail", detail: overdueCompliance.length > 0 ? `${overdueCompliance.length} overdue items` : "All clear" });
    items.push({ category: "Compliance", item: "Compliance calendar set up", status: compliance.length >= 5 ? "pass" : compliance.length > 0 ? "warning" : "fail", detail: `${compliance.length} items tracked` });

    // Financial
    const totalBalance = banks.reduce((s, b) => s + Number(b.current_balance || 0), 0);
    items.push({ category: "Financial", item: "Bank accounts linked", status: banks.length > 0 ? "pass" : "fail", detail: banks.length > 0 ? `${banks.length} accounts, ₹${Math.round(totalBalance).toLocaleString("en-IN")} balance` : "No bank accounts" });
    items.push({ category: "Financial", item: "Financial documents uploaded", status: docs.filter(d => d.category === "financial").length > 0 ? "pass" : "fail", detail: docs.filter(d => d.category === "financial").length + " financial docs" });

    // Governance
    items.push({ category: "Governance", item: "Contracts documented", status: contracts.length > 0 ? "pass" : "fail", detail: `${contracts.length} contracts` });
    const ndaSigned = contracts.filter(c => c.nda_signed).length;
    items.push({ category: "Governance", item: "NDAs in place", status: ndaSigned > 0 ? "pass" : contracts.length > 0 ? "warning" : "fail", detail: `${ndaSigned}/${contracts.length} with NDA` });

    // Team
    items.push({ category: "Team", item: "Employees on record", status: activeEmployees.length > 0 ? "pass" : "fail", detail: `${activeEmployees.length} active employees` });
    const withOfferLetters = employees.filter(e => e.offer_letter_path).length;
    items.push({ category: "Team", item: "Offer letters uploaded", status: withOfferLetters === employees.length && employees.length > 0 ? "pass" : employees.length > 0 ? "warning" : "fail", detail: `${withOfferLetters}/${employees.length} with offer letters` });

    // IP
    items.push({ category: "IP & Technology", item: "IP assets registered", status: ip.length > 0 ? "pass" : "warning", detail: `${ip.length} IP assets` });
    const ipContracts = contracts.filter(c => c.ip_ownership);
    items.push({ category: "IP & Technology", item: "IP ownership in contracts", status: ipContracts.length > 0 ? "pass" : contracts.length > 0 ? "warning" : "fail", detail: `${ipContracts.length} contracts with IP clauses` });

    // Documents
    items.push({ category: "Documents", item: "Minimum documents uploaded", status: docs.length >= 10 ? "pass" : docs.length >= 5 ? "warning" : "fail", detail: `${docs.length} documents` });

    // Projects
    items.push({ category: "Projects", item: "Milestones defined", status: ms.length > 0 ? "pass" : "warning", detail: `${ms.length} milestones` });

    // Grant NPV (Financial Readiness)
    const allGrants = grantsRes.data ?? [];
    const allTranches = tranchesRes.data ?? [];
    if (allGrants.length > 0) {
      let totalNpv = 0;
      let totalRiskNpv = 0;
      allGrants.forEach((g) => {
        const rate = Number((g as Record<string, unknown>).discount_rate ?? 12) / 100;
        const gTranches = allTranches.filter((t) => t.grant_id === g.id);
        gTranches.forEach((t) => {
          const date = t.received_date || t.expected_date;
          if (!date) return;
          const years = Math.max(0, (new Date(date).getTime() - Date.now()) / (365.25 * 86400000));
          const amount = Number(t.amount || 0);
          const haircut = Number(t.risk_haircut || 0) / 100;
          const pv = amount / Math.pow(1 + rate, years);
          totalNpv += pv;
          totalRiskNpv += pv * (1 - haircut);
        });
      });
      const fmtNpv = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
      items.push({ category: "Financial", item: "Grant NPV", status: totalNpv > 0 ? "pass" : "warning", detail: `NPV: ${fmtNpv(totalNpv)} | Risk-adjusted: ${fmtNpv(totalRiskNpv)}` });
      
      const totalBurn = allGrants.reduce((s: number, g) => s + Number((g as Record<string, unknown>).monthly_burn ?? 0), 0);
      if (totalBurn > 0) {
        const runway = Math.round(totalRiskNpv / totalBurn);
        items.push({ category: "Financial", item: "Runway supported by grants", status: runway >= 12 ? "pass" : runway >= 6 ? "warning" : "fail", detail: `${runway} months of runway from grant NPV` });
      }
    }

    setChecks(items);
    const passed = items.filter(i => i.status === "pass").length;
    setScore(passed);
    setMaxScore(items.length);
    setLoading(false);
  }, [company]);

  useEffect(() => { analyze(); }, [analyze]);

  const generateReport = async () => {
    if (!company || !user) return;
    setGenerating(true);

    const reportData = {
      company_name: company.name,
      generated_at: new Date().toISOString(),
      score,
      max_score: maxScore,
      percentage: Math.round((score / maxScore) * 100),
      checks,
    };

    const { data, error } = await supabase.from("readiness_reports").insert({
      company_id: company.id,
      generated_by: user.id,
      title: `Readiness Report — ${new Date().toLocaleDateString("en-IN")}`,
      report_data: reportData as unknown as Json,
      readiness_score: Math.round((score / maxScore) * 100),
      expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
    }).select().single();

    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); }
    else {
      toast({ title: "Report generated with shareable link" });
      analyze();
    }
    setGenerating(false);
  };

  const copyLink = (token: string) => {
    const url = `${window.location.origin}/investor-report/${token}`;
    navigator.clipboard.writeText(url);
    toast({ title: "Link copied to clipboard" });
  };

  const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  const categories = [...new Set(checks.map(c => c.category))];
  const categoryIcons: Record<string, React.ElementType> = {
    Corporate: Shield, "Cap Table": IndianRupee, Compliance: AlertTriangle,
    Financial: IndianRupee, Governance: FileText, Team: Users,
    "IP & Technology": Cpu, Documents: FileText, Projects: FolderKanban,
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Investment Readiness Report"
        description="Comprehensive analysis of your company's readiness for investment"
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => generateReadinessReportPDF({
                companyName: company?.name || "",
                score,
                maxScore,
                checks,
                generatedAt: new Date().toLocaleString("en-IN"),
              })}
              disabled={loading}
              className="gap-1.5"
            >
              <Download className="h-4 w-4" />
              Download PDF
            </Button>
            <Button onClick={generateReport} disabled={generating || loading} className="gap-1.5">
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />}
              Generate & Share Report
            </Button>
          </div>
        }
      />

      {loading ? <p className="text-sm text-muted-foreground">Analyzing company data…</p> : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Score Summary */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <div className={`h-24 w-24 rounded-full flex items-center justify-center text-3xl font-bold border-4 ${
                      pct >= 80 ? "border-chart-2 text-chart-2" : pct >= 50 ? "border-warning text-warning" : "border-destructive text-destructive"
                    }`}>
                      {pct}%
                    </div>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">
                      {pct >= 80 ? "Strong readiness" : pct >= 50 ? "Moderate readiness" : "Needs improvement"}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {score}/{maxScore} checks passed · {checks.filter(c => c.status === "fail").length} gaps found
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Detailed Checks by Category */}
            {categories.map(cat => {
              const catChecks = checks.filter(c => c.category === cat);
              const CatIcon = categoryIcons[cat] || Target;
              return (
                <Card key={cat}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <CatIcon className="h-4 w-4 text-muted-foreground" />
                      {cat}
                      <Badge variant="secondary" className="ml-auto text-[10px]">
                        {catChecks.filter(c => c.status === "pass").length}/{catChecks.length}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {catChecks.map((check, i) => (
                      <div key={i} className="flex items-center gap-3 py-1.5 border-b last:border-0">
                        {check.status === "pass" ? (
                          <CheckCircle2 className="h-4 w-4 text-chart-2 shrink-0" />
                        ) : check.status === "warning" ? (
                          <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
                        ) : (
                          <XCircle className="h-4 w-4 text-destructive shrink-0" />
                        )}
                        <div className="flex-1">
                          <p className="text-sm text-foreground">{check.item}</p>
                          <p className="text-xs text-muted-foreground">{check.detail}</p>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Sidebar - Previous Reports */}
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Link className="h-4 w-4 text-muted-foreground" />
                  Shared Reports
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {reports.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-2">No reports generated yet.</p>
                ) : (
                  reports.map((r: any) => (
                    <div key={r.id} className="rounded-lg border p-3">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-medium text-foreground">{r.readiness_score}%</p>
                        <Badge variant={r.is_active ? "default" : "secondary"} className="text-[10px]">
                          {r.is_active ? "Active" : "Expired"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString("en-IN")}</p>
                      {r.share_token && r.is_active && (
                        <Button variant="ghost" size="sm" className="mt-1.5 text-xs gap-1 w-full" onClick={() => copyLink(r.share_token)}>
                          <Copy className="h-3 w-3" /> Copy Link
                        </Button>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Gap Summary */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-destructive" />
                  Critical Gaps
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {checks.filter(c => c.status === "fail").length === 0 ? (
                  <p className="text-xs text-muted-foreground py-2">No critical gaps! 🎉</p>
                ) : (
                  checks.filter(c => c.status === "fail").slice(0, 8).map((c, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <XCircle className="h-3 w-3 text-destructive shrink-0" />
                      <span className="text-muted-foreground">{c.item}</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}