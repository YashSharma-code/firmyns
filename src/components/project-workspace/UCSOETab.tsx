import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import EmptyState from "@/components/shared/EmptyState";
import { Plus, FileText, FileSpreadsheet, Download, ShieldCheck, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { generateUCPDF, generateSOEPDF } from "@/lib/pdf-generator";

interface Props { projectId: string; }

const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

interface ValidationCheck {
  label: string;
  passed: boolean;
  detail: string;
}

export default function UCSOETab({ projectId }: Props) {
  const { company } = useCompany();
  const { toast } = useToast();
  const [grants, setGrants] = useState<any[]>([]);
  const [tranches, setTranches] = useState<any[]>([]);
  const [ucReports, setUcReports] = useState<any[]>([]);
  const [soeReports, setSoeReports] = useState<any[]>([]);
  const [openUC, setOpenUC] = useState(false);
  const [openSOE, setOpenSOE] = useState(false);
  const [ucForm, setUcForm] = useState({ grant_id: "", tranche_id: "", period_start: "", period_end: "" });
  const [soeForm, setSoeForm] = useState({ grant_id: "", tranche_id: "", period_start: "", period_end: "" });
  const [validationChecks, setValidationChecks] = useState<ValidationCheck[]>([]);
  const [showValidation, setShowValidation] = useState(false);
  const [validating, setValidating] = useState(false);

  const fetchAll = async () => {
    if (!company) return;
    const [{ data: g }, { data: t }, { data: uc }, { data: soe }] = await Promise.all([
      supabase.from("grants").select("*").eq("project_id", projectId).eq("company_id", company.id),
      supabase.from("grant_tranches").select("*").eq("company_id", company.id),
      supabase.from("uc_reports").select("*").eq("project_id", projectId).eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("soe_reports").select("*").eq("project_id", projectId).eq("company_id", company.id).order("created_at", { ascending: false }),
    ]);
    setGrants(g ?? []);
    const grantIds = (g ?? []).map((gr: any) => gr.id);
    setTranches((t ?? []).filter((tr: any) => grantIds.includes(tr.grant_id)));
    setUcReports(uc ?? []);
    setSoeReports(soe ?? []);
  };

  useEffect(() => { fetchAll(); }, [company, projectId]);

  const runValidation = async () => {
    if (!company) return;
    setValidating(true);
    const checks: ValidationCheck[] = [];

    // 1. All expenses have receipts?
    const { data: expenses } = await supabase.from("expenses").select("id, description")
      .eq("project_id", projectId).eq("company_id", company.id);
    const { data: docs } = await supabase.from("documents").select("entity_id")
      .eq("company_id", company.id).eq("entity_type", "expense");
    const docEntityIds = new Set((docs ?? []).map(d => d.entity_id));
    const missingReceipts = (expenses ?? []).filter(e => !docEntityIds.has(e.id));
    checks.push({
      label: "All expenses have receipts",
      passed: missingReceipts.length === 0,
      detail: missingReceipts.length === 0
        ? "All expenses have attached receipts"
        : `${missingReceipts.length} expense(s) missing receipts`,
    });

    // 2. All amounts reconciled?
    const { data: bankTx } = await supabase.from("bank_transactions").select("id, is_reconciled")
      .eq("company_id", company.id);
    const unreconciledCount = (bankTx ?? []).filter(t => !t.is_reconciled).length;
    checks.push({
      label: "All amounts reconciled",
      passed: unreconciledCount === 0,
      detail: unreconciledCount === 0
        ? "All bank transactions are reconciled"
        : `${unreconciledCount} unreconciled transaction(s)`,
    });

    // 3. All milestones documented?
    const { data: milestones } = await supabase.from("milestones").select("id, title, remarks")
      .eq("project_id", projectId).eq("company_id", company.id);
    const undocumented = (milestones ?? []).filter(m => !m.remarks || m.remarks.trim().length < 5);
    checks.push({
      label: "All milestones documented",
      passed: undocumented.length === 0,
      detail: undocumented.length === 0
        ? "All milestones have documentation/remarks"
        : `${undocumented.length} milestone(s) need documentation`,
    });

    // 4. Budget heads assigned
    const { data: heads } = await supabase.from("project_budget_heads").select("id")
      .eq("project_id", projectId).eq("company_id", company.id);
    const unassigned = (expenses ?? []).filter(e => !("budget_head_id" in e && e.budget_head_id));
    checks.push({
      label: "Expenses mapped to budget heads",
      passed: unassigned.length === 0 || (heads ?? []).length === 0,
      detail: (heads ?? []).length === 0
        ? "No budget heads configured (optional)"
        : unassigned.length === 0
          ? "All expenses mapped to budget heads"
          : `${unassigned.length} expense(s) not assigned to any budget head`,
    });

    setValidationChecks(checks);
    setShowValidation(true);
    setValidating(false);
  };

  const allPassed = validationChecks.every(c => c.passed);

  const generateUC = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { data: expenses } = await supabase.from("expenses").select("amount")
      .eq("project_id", projectId).eq("company_id", company.id)
      .gte("expense_date", ucForm.period_start).lte("expense_date", ucForm.period_end);
    const { data: payslips } = await supabase.from("payslips").select("net_pay")
      .eq("project_id", projectId).eq("company_id", company.id);
    
    const totalExp = (expenses ?? []).reduce((s, e) => s + Number(e.amount), 0);
    const totalPay = (payslips ?? []).reduce((s, p) => s + Number(p.net_pay), 0);
    const totalUtilized = totalExp + totalPay;

    const { error } = await supabase.from("uc_reports").insert({
      company_id: company.id, project_id: projectId,
      grant_id: ucForm.grant_id || null, tranche_id: ucForm.tranche_id || null,
      period_start: ucForm.period_start, period_end: ucForm.period_end,
      total_utilized: totalUtilized,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "UC Report generated", description: `Total utilized: ${fmt(totalUtilized)}` });
    setOpenUC(false);
    fetchAll();
  };

  const generateSOE = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { data: expenses } = await supabase.from("expenses").select("amount")
      .eq("project_id", projectId).eq("company_id", company.id)
      .gte("expense_date", soeForm.period_start).lte("expense_date", soeForm.period_end);
    const total = (expenses ?? []).reduce((s, e) => s + Number(e.amount), 0);

    const { error } = await supabase.from("soe_reports").insert({
      company_id: company.id, project_id: projectId,
      grant_id: soeForm.grant_id || null, tranche_id: soeForm.tranche_id || null,
      period_start: soeForm.period_start, period_end: soeForm.period_end,
      total_amount: total,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "SOE Report generated", description: `Total: ${fmt(total)}` });
    setOpenSOE(false);
    fetchAll();
  };

  const grantSelect = (value: string, onChange: (v: string) => void) => (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger><SelectValue placeholder="Select grant" /></SelectTrigger>
      <SelectContent>
        {grants.map(g => <SelectItem key={g.id} value={g.id}>{g.grant_name}</SelectItem>)}
      </SelectContent>
    </Select>
  );

  const trancheSelect = (value: string, onChange: (v: string) => void) => (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger><SelectValue placeholder="Select tranche" /></SelectTrigger>
      <SelectContent>
        {tranches.map(t => <SelectItem key={t.id} value={t.id}>{t.tranche_name || `Tranche (${fmt(Number(t.amount))})`}</SelectItem>)}
      </SelectContent>
    </Select>
  );

  return (
    <div className="pt-4 space-y-4">
      {/* Validate Before Generation */}
      <Card className="border-border">
        <CardContent className="py-3 px-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold">Pre-Generation Validation</span>
              {showValidation && (
                <Badge variant={allPassed ? "default" : "destructive"} className="text-xs">
                  {allPassed ? "All Clear" : `${validationChecks.filter(c => !c.passed).length} Issue(s)`}
                </Badge>
              )}
            </div>
            <Button variant="outline" size="sm" onClick={runValidation} disabled={validating}>
              {validating ? "Checking…" : "Validate Now"}
            </Button>
          </div>
          {showValidation && (
            <div className="mt-3 space-y-1.5">
              {validationChecks.map((check, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  {check.passed
                    ? <CheckCircle2 className="h-4 w-4 text-chart-2 shrink-0" />
                    : <XCircle className="h-4 w-4 text-destructive shrink-0" />
                  }
                  <span className={check.passed ? "text-muted-foreground" : "text-foreground font-medium"}>
                    {check.label}
                  </span>
                  <span className="text-xs text-muted-foreground ml-auto">{check.detail}</span>
                </div>
              ))}
              {!allPassed && (
                <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" /> Fix the above issues before generating UC/SOE for a clean audit.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="uc">
        <TabsList>
          <TabsTrigger value="uc">Utilization Certificates ({ucReports.length})</TabsTrigger>
          <TabsTrigger value="soe">Statement of Expenditure ({soeReports.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="uc" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Dialog open={openUC} onOpenChange={setOpenUC}>
              <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Generate UC</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Generate Utilization Certificate</DialogTitle></DialogHeader>
                <form onSubmit={generateUC} className="space-y-4 pt-2">
                  <div className="space-y-2"><Label>Grant</Label>{grantSelect(ucForm.grant_id, v => setUcForm(f => ({ ...f, grant_id: v })))}</div>
                  <div className="space-y-2"><Label>Tranche (optional)</Label>{trancheSelect(ucForm.tranche_id, v => setUcForm(f => ({ ...f, tranche_id: v })))}</div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Period Start</Label><Input type="date" value={ucForm.period_start} onChange={e => setUcForm(f => ({ ...f, period_start: e.target.value }))} required /></div>
                    <div className="space-y-2"><Label>Period End</Label><Input type="date" value={ucForm.period_end} onChange={e => setUcForm(f => ({ ...f, period_end: e.target.value }))} required /></div>
                  </div>
                  <Button type="submit" className="w-full">Generate UC Report</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          {ucReports.length === 0 ? (
            <EmptyState icon={FileText} title="No UC reports" description="Generate a Utilization Certificate for grant reporting." actionLabel="Generate UC" onAction={() => setOpenUC(true)} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>Period</TableHead><TableHead className="text-right">Total Utilized</TableHead><TableHead>Created</TableHead><TableHead>Actions</TableHead></TableRow></TableHeader>
                <TableBody>
                  {ucReports.map(uc => (
                    <TableRow key={uc.id}>
                      <TableCell className="text-sm">{uc.period_start} → {uc.period_end}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(uc.total_utilized))}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{new Date(uc.created_at).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" onClick={async () => {
                          const grant = grants.find(g => g.id === uc.grant_id);
                          const { data: proj } = await supabase.from("projects").select("name").eq("id", projectId).single();
                          const { data: heads } = await supabase.from("project_budget_heads").select("*").eq("project_id", projectId).eq("company_id", company!.id);
                          const { data: expenses } = await supabase.from("expenses").select("expense_date, description, amount, vendor_id")
                            .eq("project_id", projectId).eq("company_id", company!.id)
                            .gte("expense_date", uc.period_start).lte("expense_date", uc.period_end);
                          const { data: contacts } = await supabase.from("contacts").select("id, name").eq("company_id", company!.id);
                          const contactMap = Object.fromEntries((contacts ?? []).map(c => [c.id, c.name]));
                          const headWise = await Promise.all((heads ?? []).map(async (h: any) => {
                            const { data: hExp } = await supabase.from("expenses").select("amount").eq("budget_head_id", h.id).eq("company_id", company!.id)
                              .gte("expense_date", uc.period_start).lte("expense_date", uc.period_end);
                            return { headName: h.head_name, budgeted: Number(h.budget_amount), utilized: (hExp ?? []).reduce((s: number, e: any) => s + Number(e.amount), 0) };
                          }));
                          generateUCPDF({
                            companyName: company?.name || "", projectName: proj?.name || "",
                            grantName: grant?.grant_name, periodStart: uc.period_start, periodEnd: uc.period_end,
                            sanctionedAmount: Number(grant?.sanctioned_amount || 0), totalUtilized: Number(uc.total_utilized),
                            headWise,
                            expenses: (expenses ?? []).map((e: any) => ({ date: e.expense_date, description: e.description || "", amount: Number(e.amount), vendor: contactMap[e.vendor_id] })),
                          });
                        }}><Download className="h-3.5 w-3.5 mr-1" /> PDF</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="soe" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Dialog open={openSOE} onOpenChange={setOpenSOE}>
              <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Generate SOE</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Generate Statement of Expenditure</DialogTitle></DialogHeader>
                <form onSubmit={generateSOE} className="space-y-4 pt-2">
                  <div className="space-y-2"><Label>Grant</Label>{grantSelect(soeForm.grant_id, v => setSoeForm(f => ({ ...f, grant_id: v })))}</div>
                  <div className="space-y-2"><Label>Tranche (optional)</Label>{trancheSelect(soeForm.tranche_id, v => setSoeForm(f => ({ ...f, tranche_id: v })))}</div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Period Start</Label><Input type="date" value={soeForm.period_start} onChange={e => setSoeForm(f => ({ ...f, period_start: e.target.value }))} required /></div>
                    <div className="space-y-2"><Label>Period End</Label><Input type="date" value={soeForm.period_end} onChange={e => setSoeForm(f => ({ ...f, period_end: e.target.value }))} required /></div>
                  </div>
                  <Button type="submit" className="w-full">Generate SOE Report</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          {soeReports.length === 0 ? (
            <EmptyState icon={FileSpreadsheet} title="No SOE reports" description="Generate a Statement of Expenditure for grant compliance." actionLabel="Generate SOE" onAction={() => setOpenSOE(true)} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>Period</TableHead><TableHead className="text-right">Total Amount</TableHead><TableHead>Created</TableHead><TableHead>Actions</TableHead></TableRow></TableHeader>
                <TableBody>
                  {soeReports.map(soe => (
                    <TableRow key={soe.id}>
                      <TableCell className="text-sm">{soe.period_start} → {soe.period_end}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(soe.total_amount))}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{new Date(soe.created_at).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={async () => {
                            const grant = grants.find(g => g.id === soe.grant_id);
                            const { data: proj } = await supabase.from("projects").select("name").eq("id", projectId).single();
                            const { data: expenses } = await supabase.from("expenses").select("expense_date, description, amount, vendor_id, payment_ref, budget_head_id")
                              .eq("project_id", projectId).eq("company_id", company!.id)
                              .gte("expense_date", soe.period_start).lte("expense_date", soe.period_end);
                            const { data: contacts } = await supabase.from("contacts").select("id, name").eq("company_id", company!.id);
                            const { data: heads } = await supabase.from("project_budget_heads").select("id, head_name").eq("company_id", company!.id);
                            const contactMap = Object.fromEntries((contacts ?? []).map(c => [c.id, c.name]));
                            const headMap = Object.fromEntries((heads ?? []).map(h => [h.id, h.head_name]));
                            generateSOEPDF({
                              companyName: company?.name || "", projectName: proj?.name || "",
                              grantName: grant?.grant_name, periodStart: soe.period_start, periodEnd: soe.period_end,
                              totalAmount: Number(soe.total_amount),
                              expenses: (expenses ?? []).map((e: any) => ({
                                date: e.expense_date, description: e.description || "", amount: Number(e.amount),
                                vendor: contactMap[e.vendor_id], voucherRef: e.payment_ref, budgetHead: headMap[e.budget_head_id],
                              })),
                            });
                          }}><Download className="h-3.5 w-3.5 mr-1" /> PDF</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
