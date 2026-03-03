import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Target, TrendingUp, TrendingDown, Shield, Building2,
  IndianRupee, FileText, Briefcase, AlertTriangle,
  CheckCircle2, XCircle, Lightbulb, ArrowRight,
} from "lucide-react";

interface PillarScore {
  name: string;
  weight: number;
  score: number;
  icon: any;
  strengths: string[];
  risks: string[];
  tips: string[];
}

export default function LoanReadiness() {
  const { company } = useCompany();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    bankTxns: any[];
    invoices: any[];
    expenses: any[];
    employees: any[];
    contracts: any[];
    complianceItems: any[];
    ddStatus: any[];
    bankAccounts: any[];
  }>({
    bankTxns: [], invoices: [], expenses: [], employees: [],
    contracts: [], complianceItems: [], ddStatus: [], bankAccounts: [],
  });

  useEffect(() => {
    if (!company) return;
    const load = async () => {
      setLoading(true);
      const [txns, inv, exp, emp, con, comp, dd, ba] = await Promise.all([
        supabase.from("bank_transactions").select("*").eq("company_id", company.id),
        supabase.from("invoices").select("*").eq("company_id", company.id).eq("is_deleted", false),
        supabase.from("expenses").select("*").eq("company_id", company.id).eq("is_deleted", false),
        supabase.from("employees").select("*").eq("company_id", company.id).eq("status", "active"),
        supabase.from("contracts_register").select("*").eq("company_id", company.id),
        supabase.from("compliance_items").select("*").eq("company_id", company.id),
        supabase.from("dd_checklist_status").select("*").eq("company_id", company.id),
        supabase.from("bank_accounts").select("*").eq("company_id", company.id),
      ]);
      setData({
        bankTxns: txns.data ?? [],
        invoices: inv.data ?? [],
        expenses: exp.data ?? [],
        employees: emp.data ?? [],
        contracts: con.data ?? [],
        complianceItems: comp.data ?? [],
        ddStatus: dd.data ?? [],
        bankAccounts: ba.data ?? [],
      });
      setLoading(false);
    };
    load();
  }, [company]);

  const pillars = useMemo((): PillarScore[] => {
    const { bankTxns, invoices, expenses, employees, contracts, complianceItems, ddStatus, bankAccounts } = data;

    // 1. Banking Behaviour (25%)
    const bankingScore = (() => {
      const strengths: string[] = [];
      const risks: string[] = [];
      const tips: string[] = [];
      let score = 0;

      if (bankAccounts.length > 0) { score += 20; strengths.push("Bank account(s) registered"); }
      else { risks.push("No bank accounts registered"); tips.push("Add your business bank account details"); }

      const totalTxns = bankTxns.length;
      if (totalTxns >= 50) { score += 25; strengths.push(`${totalTxns} transactions recorded`); }
      else if (totalTxns >= 20) { score += 15; strengths.push(`${totalTxns} transactions recorded`); tips.push("Upload more bank statements (12–24 months recommended)"); }
      else { score += 5; risks.push("Very few bank transactions"); tips.push("Upload bank statements for at least 12 months"); }

      const credits = bankTxns.filter(t => t.credit > 0);
      const debits = bankTxns.filter(t => t.debit > 0);
      if (credits.length > 0 && debits.length > 0) { score += 20; strengths.push("Regular credit and debit activity"); }
      else { risks.push("Irregular transaction pattern"); tips.push("Ensure regular business deposits and payments through bank"); }

      const reconciled = bankTxns.filter(t => t.is_reconciled).length;
      const reconcileRate = totalTxns > 0 ? reconciled / totalTxns : 0;
      if (reconcileRate >= 0.7) { score += 20; strengths.push(`${Math.round(reconcileRate * 100)}% transactions reconciled`); }
      else if (reconcileRate >= 0.3) { score += 10; tips.push("Reconcile more bank transactions with expenses/invoices"); }
      else { risks.push("Low reconciliation rate"); tips.push("Reconcile bank transactions to demonstrate financial discipline"); }

      const totalBalance = bankAccounts.reduce((s: number, a: any) => s + (a.current_balance || 0), 0);
      if (totalBalance > 100000) { score += 15; strengths.push("Healthy bank balance maintained"); }
      else if (totalBalance > 0) { score += 5; tips.push("Maintain a minimum balance above ₹1,00,000"); }
      else { risks.push("Low or zero bank balance"); tips.push("Build up cash reserves before applying for a loan"); }

      return { name: "Banking Behaviour", weight: 25, score: Math.min(score, 100), icon: Building2, strengths, risks, tips };
    })();

    // 2. GST & Tax Compliance (20%)
    const gstScore = (() => {
      const strengths: string[] = [];
      const risks: string[] = [];
      const tips: string[] = [];
      let score = 0;

      const gstItems = complianceItems.filter(c => c.category?.toLowerCase().includes("gst"));
      const completedGst = gstItems.filter(c => c.status === "completed");
      if (gstItems.length > 0 && completedGst.length === gstItems.length) {
        score += 30; strengths.push("All GST filings up to date");
      } else if (completedGst.length > 0) {
        score += 15; tips.push("Complete all pending GST filings");
      } else { risks.push("No GST filings recorded"); tips.push("Record and track all GST filings in Compliance module"); }

      const tdsItems = complianceItems.filter(c => c.category?.toLowerCase().includes("tds"));
      const completedTds = tdsItems.filter(c => c.status === "completed");
      if (tdsItems.length > 0 && completedTds.length === tdsItems.length) {
        score += 20; strengths.push("TDS filings complete");
      } else if (completedTds.length > 0) {
        score += 10; tips.push("Complete all pending TDS filings");
      } else { tips.push("Track TDS filings in the Compliance module"); }

      const invoiceCount = invoices.length;
      if (invoiceCount >= 20) { score += 25; strengths.push(`${invoiceCount} invoices — consistent sales record`); }
      else if (invoiceCount >= 5) { score += 15; strengths.push(`${invoiceCount} invoices recorded`); tips.push("More invoices strengthen loan application"); }
      else { risks.push("Very few invoices"); tips.push("Record all sales invoices for GST consistency"); }

      const ddGst = ddStatus.find((d: any) => d.item_key === "gst_certificate");
      if (ddGst?.status === "uploaded") { score += 15; strengths.push("GST certificate uploaded"); }
      else { risks.push("GST registration certificate missing"); tips.push("Upload GST Registration Certificate in Data Room"); }

      const ddItr = ddStatus.find((d: any) => d.item_key === "itr");
      if (ddItr?.status === "uploaded") { score += 10; strengths.push("ITR filed"); }
      else { tips.push("Upload Income Tax Returns in Data Room"); }

      return { name: "GST & Tax Compliance", weight: 20, score: Math.min(score, 100), icon: Shield, strengths, risks, tips };
    })();

    // 3. Financial Health (20%)
    const financialScore = (() => {
      const strengths: string[] = [];
      const risks: string[] = [];
      const tips: string[] = [];
      let score = 0;

      const totalRevenue = invoices.reduce((s: number, i: any) => s + (i.total_amount || 0), 0);
      const totalExpenses = expenses.reduce((s: number, e: any) => s + (e.amount || 0), 0);
      const margin = totalRevenue > 0 ? ((totalRevenue - totalExpenses) / totalRevenue) * 100 : 0;

      if (totalRevenue > 0) {
        score += 20; strengths.push(`Total revenue: ₹${(totalRevenue / 100000).toFixed(1)}L`);
      } else { risks.push("No revenue recorded"); tips.push("Record all sales invoices to demonstrate revenue"); }

      if (margin > 15) { score += 25; strengths.push(`Profit margin: ${margin.toFixed(1)}%`); }
      else if (margin > 0) { score += 15; strengths.push(`Positive margin: ${margin.toFixed(1)}%`); tips.push("Improve margins to strengthen your application"); }
      else if (totalRevenue > 0) { risks.push(`Negative margin: ${margin.toFixed(1)}%`); tips.push("Reduce expenses or increase revenue to achieve profitability"); }

      const paidExpenses = expenses.filter((e: any) => e.paid_amount > 0).length;
      const expensePayRate = expenses.length > 0 ? paidExpenses / expenses.length : 0;
      if (expensePayRate >= 0.8) { score += 20; strengths.push("Strong payment discipline"); }
      else if (expensePayRate >= 0.5) { score += 10; tips.push("Clear more pending expenses to show payment discipline"); }
      else { risks.push("Many unpaid expenses"); tips.push("Pay outstanding expenses to demonstrate financial health"); }

      const ddFinancials = ddStatus.find((d: any) => d.item_key === "financial_statements");
      if (ddFinancials?.status === "uploaded") { score += 20; strengths.push("Financial statements available"); }
      else { risks.push("Financial statements not uploaded"); tips.push("Upload P&L and Balance Sheet in Data Room"); }

      const ddCashFlow = ddStatus.find((d: any) => d.item_key === "cash_flow_statement");
      if (ddCashFlow?.status === "uploaded") { score += 15; strengths.push("Cash flow statement ready"); }
      else { tips.push("Prepare and upload Cash Flow Statement"); }

      return { name: "Financial Health", weight: 20, score: Math.min(score, 100), icon: IndianRupee, strengths, risks, tips };
    })();

    // 4. Documentation Strength (20%)
    const docScore = (() => {
      const strengths: string[] = [];
      const risks: string[] = [];
      const tips: string[] = [];
      let score = 0;

      const criticalKeys = [
        "coi", "pan_company", "gst_certificate", "moa", "aoa",
        "financial_statements", "itr", "bank_statements", "auditor_report",
      ];
      const uploaded = criticalKeys.filter(k => ddStatus.find((d: any) => d.item_key === k)?.status === "uploaded").length;
      const docRate = criticalKeys.length > 0 ? uploaded / criticalKeys.length : 0;

      if (docRate >= 0.9) { score += 50; strengths.push("All critical documents uploaded"); }
      else if (docRate >= 0.6) { score += 30; strengths.push(`${uploaded}/${criticalKeys.length} critical documents ready`); tips.push("Upload remaining critical documents in Data Room"); }
      else if (docRate >= 0.3) { score += 15; risks.push("Many critical documents missing"); tips.push("Upload COI, PAN, MOA, AOA, financial statements, and ITR"); }
      else { score += 5; risks.push("Most critical documents missing"); tips.push("Start with COI, PAN, GST Certificate, and Financial Statements"); }

      const totalDDItems = ddStatus.length;
      const totalUploaded = ddStatus.filter((d: any) => d.status === "uploaded").length;
      if (totalUploaded >= 30) { score += 30; strengths.push(`${totalUploaded} documents in Data Room`); }
      else if (totalUploaded >= 15) { score += 20; tips.push("Upload more supporting documents"); }
      else if (totalUploaded >= 5) { score += 10; tips.push("Build comprehensive documentation in Data Room"); }
      else { risks.push("Very few documents uploaded"); tips.push("Use Investor Data Room to track all required documents"); }

      const ddBankStmt = ddStatus.find((d: any) => d.item_key === "bank_statements");
      if (ddBankStmt?.status === "uploaded") { score += 20; strengths.push("Bank statements uploaded"); }
      else { risks.push("Bank statements not uploaded"); tips.push("Upload 12–24 months of bank statements"); }

      return { name: "Documentation Strength", weight: 20, score: Math.min(score, 100), icon: FileText, strengths, risks, tips };
    })();

    // 5. Operational Stability (15%)
    const opsScore = (() => {
      const strengths: string[] = [];
      const risks: string[] = [];
      const tips: string[] = [];
      let score = 0;

      const empCount = employees.length;
      if (empCount >= 10) { score += 25; strengths.push(`${empCount} active employees — established team`); }
      else if (empCount >= 3) { score += 15; strengths.push(`${empCount} employees on payroll`); }
      else if (empCount >= 1) { score += 5; tips.push("Growing your team demonstrates business stability"); }
      else { risks.push("No employees recorded"); tips.push("Add employees to Payroll module"); }

      const activeContracts = contracts.filter((c: any) => c.status === "active").length;
      if (activeContracts >= 5) { score += 25; strengths.push(`${activeContracts} active contracts`); }
      else if (activeContracts >= 2) { score += 15; strengths.push(`${activeContracts} active contracts`); tips.push("More contracts indicate business maturity"); }
      else if (activeContracts >= 1) { score += 5; tips.push("Record all customer and vendor contracts"); }
      else { risks.push("No active contracts"); tips.push("Add contracts in Risk & Contracts module"); }

      const uniqueCustomers = new Set(invoices.map((i: any) => i.customer_id)).size;
      if (uniqueCustomers >= 5) { score += 25; strengths.push(`${uniqueCustomers} unique customers — diversified revenue`); }
      else if (uniqueCustomers >= 2) { score += 15; strengths.push(`${uniqueCustomers} customers`); tips.push("Diversify your customer base"); }
      else if (uniqueCustomers >= 1) { score += 5; risks.push("Revenue concentrated in few customers"); tips.push("Acquire more customers for revenue diversification"); }
      else { risks.push("No customer records"); tips.push("Record all customer invoices"); }

      const complianceDone = complianceItems.filter((c: any) => c.status === "completed").length;
      const complianceRate = complianceItems.length > 0 ? complianceDone / complianceItems.length : 0;
      if (complianceRate >= 0.8) { score += 25; strengths.push("Strong compliance track record"); }
      else if (complianceRate >= 0.5) { score += 15; tips.push("Complete pending compliance items"); }
      else { risks.push("Low compliance completion rate"); tips.push("Track and complete statutory filings in Compliance module"); }

      return { name: "Operational Stability", weight: 15, score: Math.min(score, 100), icon: Briefcase, strengths, risks, tips };
    })();

    return [bankingScore, gstScore, financialScore, docScore, opsScore];
  }, [data]);

  const overallScore = useMemo(() => {
    return Math.round(pillars.reduce((sum, p) => sum + (p.score * p.weight / 100), 0));
  }, [pillars]);

  const scoreColor = overallScore >= 70 ? "text-success" : overallScore >= 40 ? "text-warning" : "text-destructive";
  const scoreLabel = overallScore >= 70 ? "Strong" : overallScore >= 40 ? "Moderate" : "Needs Work";

  const allStrengths = pillars.flatMap(p => p.strengths);
  const allRisks = pillars.flatMap(p => p.risks);
  const allTips = pillars.flatMap(p => p.tips);

  if (loading) {
    return (
      <div className="animate-fade-in">
        <PageHeader title="Loan Readiness Score" description="Evaluating your loan eligibility…" pageType="insight" />
        <div className="flex items-center justify-center py-20 text-muted-foreground">Loading…</div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader title="Loan Readiness Score (LRS)" description="Evaluate how ready your business is to obtain a bank or NBFC loan" pageType="insight" />

      {/* Overall Score */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                <Target className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Loan Eligibility Score</h2>
                <p className="text-sm text-muted-foreground">
                  Based on banking, compliance, financials, documentation & operations
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className={`text-4xl font-bold ${scoreColor}`}>{overallScore}</span>
              <span className="text-lg text-muted-foreground">/100</span>
              <p className={`text-sm font-medium ${scoreColor} mt-0.5`}>{scoreLabel}</p>
            </div>
          </div>
          <Progress value={overallScore} className="h-3 mt-4" />
        </CardContent>
      </Card>

      {/* Pillar Scores */}
      <div className="grid gap-4 sm:grid-cols-5 mb-6">
        {pillars.map(p => {
          const PIcon = p.icon;
          const pColor = p.score >= 70 ? "text-success" : p.score >= 40 ? "text-warning" : "text-destructive";
          return (
            <Card key={p.name} className="text-center">
              <CardContent className="pt-4 pb-3 px-3">
                <PIcon className="h-5 w-5 mx-auto text-primary mb-1" />
                <p className="text-xs text-muted-foreground mb-1 leading-tight">{p.name}</p>
                <p className={`text-2xl font-bold ${pColor}`}>{p.score}</p>
                <p className="text-[10px] text-muted-foreground">Weight: {p.weight}%</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Detailed Pillar Breakdown */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-6">
        {pillars.map(p => {
          const PIcon = p.icon;
          const pColor = p.score >= 70 ? "border-success/30" : p.score >= 40 ? "border-warning/30" : "border-destructive/30";
          return (
            <Card key={p.name} className={pColor}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <PIcon className="h-4 w-4 text-primary" />
                  {p.name}
                  <Badge variant="outline" className="ml-auto text-xs">{p.score}/100</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {p.strengths.length > 0 && (
                  <div>
                    <p className="font-medium text-success flex items-center gap-1 mb-1"><CheckCircle2 className="h-3 w-3" /> Strengths</p>
                    <ul className="space-y-0.5 text-muted-foreground">
                      {p.strengths.map((s, i) => <li key={i} className="flex items-start gap-1.5"><span className="text-success mt-0.5">•</span>{s}</li>)}
                    </ul>
                  </div>
                )}
                {p.risks.length > 0 && (
                  <div>
                    <p className="font-medium text-destructive flex items-center gap-1 mb-1"><XCircle className="h-3 w-3" /> Risk Factors</p>
                    <ul className="space-y-0.5 text-muted-foreground">
                      {p.risks.map((r, i) => <li key={i} className="flex items-start gap-1.5"><span className="text-destructive mt-0.5">•</span>{r}</li>)}
                    </ul>
                  </div>
                )}
                {p.tips.length > 0 && (
                  <div>
                    <p className="font-medium text-primary flex items-center gap-1 mb-1"><Lightbulb className="h-3 w-3" /> Improvements</p>
                    <ul className="space-y-0.5 text-muted-foreground">
                      {p.tips.map((t, i) => <li key={i} className="flex items-start gap-1.5"><ArrowRight className="h-3 w-3 text-primary mt-0.5 shrink-0" />{t}</li>)}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* How to Improve */}
      {allTips.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-warning" />
              How to Improve Loan Eligibility
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2">
              {allTips.slice(0, 10).map((tip, i) => (
                <div key={i} className="flex items-start gap-2 text-sm p-2 rounded-md bg-muted/50">
                  <span className="text-primary font-bold text-xs mt-0.5">{i + 1}.</span>
                  <span className="text-foreground">{tip}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
