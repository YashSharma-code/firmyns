import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import EmptyState from "@/components/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import {
  IndianRupee, Plus, AlertTriangle, CheckCircle2, Target,
  Receipt, FolderKanban, Landmark, Upload, FileText, TrendingUp, Wand2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import CSRGrantWizard from "@/components/csr/CSRGrantWizard";
import TrancheProofUpload from "@/components/csr/TrancheProofUpload";
import type { CSRGrant, CSRTranche, CSRBudgetHead, ExpensePayment, ProjectSummary } from "@/types/domain";

interface CSRExpenseRow {
  id: string;
  amount: number;
  paid_amount: number | null;
  status: string;
  description: string | null;
  csr_grant_id: string | null;
  csr_budget_head_id: string | null;
  budget_head_id: string | null;
}

interface MilestoneRow {
  id: string;
  title: string;
  status: string;
  due_date: string | null;
  completion_percent: number | null;
  project_id: string | null;
}

export default function CSRGrants() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [grants, setGrants] = useState<CSRGrant[]>([]);
  const [tranches, setTranches] = useState<CSRTranche[]>([]);
  const [budgetHeads, setBudgetHeads] = useState<CSRBudgetHead[]>([]);
  const [expenses, setExpenses] = useState<CSRExpenseRow[]>([]);
  const [payments, setPayments] = useState<Pick<ExpensePayment, "id" | "amount" | "expense_id" | "payment_date">[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [milestones, setMilestones] = useState<MilestoneRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [grantOpen, setGrantOpen] = useState(false);
  const [trancheOpen, setTrancheOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [selectedGrant, setSelectedGrant] = useState<string>("");
  const [wizardMode, setWizardMode] = useState(false);

  const [grantForm, setGrantForm] = useState({ grant_name: "", sanctioned_amount: "", project_id: "", grant_category: "", funding_agency: "", sanction_date: "", start_date: "", end_date: "" });
  const [trancheForm, setTrancheForm] = useState({ grant_id: "", amount: "", received_date: "", reference: "" });
  const [budgetForm, setBudgetForm] = useState({ grant_id: "", head_name: "", approved_amount: "" });

  const load = useCallback(async () => {
    if (!company) return;
    const [g, t, bh, exp, pay, prj, ms] = await Promise.all([
      supabase.from("csr_grants").select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("csr_tranches").select("*").eq("company_id", company.id),
      supabase.from("csr_budget_heads").select("*").eq("company_id", company.id),
      supabase.from("expenses").select("id, amount, paid_amount, status, description, csr_grant_id, csr_budget_head_id, budget_head_id").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false).not("csr_grant_id", "is", null),
      supabase.from("expense_payments").select("id, amount, expense_id, payment_date").eq("company_id", company.id).eq("is_voided", false),
      supabase.from("projects").select("id, name").eq("company_id", company.id),
      supabase.from("milestones").select("id, title, status, due_date, completion_percent, project_id").eq("company_id", company.id),
    ]);
    setGrants((g.data ?? []) as CSRGrant[]);
    setTranches((t.data ?? []) as CSRTranche[]);
    setBudgetHeads((bh.data ?? []) as CSRBudgetHead[]);
    setExpenses((exp.data ?? []) as CSRExpenseRow[]);
    setPayments((pay.data ?? []) as Pick<ExpensePayment, "id" | "amount" | "expense_id" | "payment_date">[]);
    setProjects((prj.data ?? []) as ProjectSummary[]);
    setMilestones((ms.data ?? []) as MilestoneRow[]);
    setLoading(false);
  }, [company]);

  useEffect(() => { load(); }, [load]);
  useRefetchOnFocus(load);

  const handleCreateGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("csr_grants").insert({
      company_id: company.id,
      grant_name: grantForm.grant_name,
      sanctioned_amount: Number(grantForm.sanctioned_amount) || 0,
      project_id: grantForm.project_id || null,
      grant_category: grantForm.grant_category || null,
      funding_agency: grantForm.funding_agency || null,
      sanction_date: grantForm.sanction_date || null,
      start_date: grantForm.start_date || null,
      end_date: grantForm.end_date || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Grant created" });
    setGrantForm({ grant_name: "", sanctioned_amount: "", project_id: "", grant_category: "", funding_agency: "", sanction_date: "", start_date: "", end_date: "" });
    setGrantOpen(false);
    load();
  };

  const handleCreateTranche = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const grantTranches = tranches.filter(t => t.grant_id === trancheForm.grant_id);
    const { error } = await supabase.from("csr_tranches").insert({
      company_id: company.id,
      grant_id: trancheForm.grant_id,
      tranche_number: grantTranches.length + 1,
      amount: Number(trancheForm.amount) || 0,
      received_date: trancheForm.received_date || new Date().toISOString().split("T")[0],
      reference: trancheForm.reference || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Tranche recorded" });
    setTrancheForm({ grant_id: "", amount: "", received_date: "", reference: "" });
    setTrancheOpen(false);
    load();
  };

  const handleCreateBudgetHead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("csr_budget_heads").insert({
      company_id: company.id,
      grant_id: budgetForm.grant_id,
      head_name: budgetForm.head_name,
      approved_amount: Number(budgetForm.approved_amount) || 0,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Budget head added" });
    setBudgetForm({ grant_id: "", head_name: "", approved_amount: "" });
    setBudgetOpen(false);
    load();
  };

  const fmt = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

  // Calculate per-grant metrics
  const getGrantMetrics = (grantId: string) => {
    const grantTranches = tranches.filter(t => t.grant_id === grantId);
    const grantExpenses = expenses.filter(e => e.csr_grant_id === grantId);
    const expenseIds = new Set(grantExpenses.map(e => e.id));
    const grantPayments = payments.filter(p => expenseIds.has(p.expense_id));

    const received = grantTranches.reduce((s, t) => s + Number(t.amount || 0), 0);
    const utilized = grantPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const committed = grantExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);

    return { received, utilized, committed };
  };

  // Budget head utilization
  const getBudgetHeadUtilization = (headId: string) => {
    const headExpenses = expenses.filter(e => e.csr_budget_head_id === headId);
    const expenseIds = new Set(headExpenses.map(e => e.id));
    const headPayments = payments.filter(p => expenseIds.has(p.expense_id));
    return headPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
  };

  const totalSanctioned = grants.reduce((s, g) => s + Number(g.sanctioned_amount || 0), 0);
  const totalReceived = tranches.reduce((s, t) => s + Number(t.amount || 0), 0);
  const allExpenseIds = new Set(expenses.map(e => e.id));
  const totalUtilized = payments.filter(p => allExpenseIds.has(p.expense_id)).reduce((s, p) => s + Number(p.amount || 0), 0);

  const activeGrant = selectedGrant ? grants.find(g => g.id === selectedGrant) : null;
  const activeMetrics = activeGrant ? getGrantMetrics(activeGrant.id) : null;
  const activeHeads = selectedGrant ? budgetHeads.filter(bh => bh.grant_id === selectedGrant) : [];
  const activeTranches = selectedGrant ? tranches.filter(t => t.grant_id === selectedGrant) : [];
  const activeExpenses = selectedGrant ? expenses.filter(e => e.csr_grant_id === selectedGrant) : [];
  const activeMilestones = activeGrant?.project_id ? milestones.filter(m => m.project_id === activeGrant.project_id) : [];

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="CSR Grant Management"
        description="Track grants, tranches, utilization (paid only), and compliance"
        actions={
          <div className="flex gap-2">
            <Dialog open={budgetOpen} onOpenChange={setBudgetOpen}>
              <DialogTrigger asChild><Button size="sm" variant="outline"><Target className="mr-1.5 h-4 w-4" /> Add Budget Head</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Budget Head</DialogTitle></DialogHeader>
                <form onSubmit={handleCreateBudgetHead} className="space-y-3 pt-2">
                  <div className="space-y-2">
                    <Label>Grant</Label>
                    <Select value={budgetForm.grant_id} onValueChange={v => setBudgetForm(f => ({ ...f, grant_id: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select grant" /></SelectTrigger>
                      <SelectContent>{grants.map(g => <SelectItem key={g.id} value={g.id}>{g.grant_name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2"><Label>Head Name</Label><Input value={budgetForm.head_name} onChange={e => setBudgetForm(f => ({ ...f, head_name: e.target.value }))} required placeholder="e.g. Travel, Equipment" /></div>
                  <div className="space-y-2"><Label>Approved Amount (₹)</Label><Input type="number" value={budgetForm.approved_amount} onChange={e => setBudgetForm(f => ({ ...f, approved_amount: e.target.value }))} required /></div>
                  <Button type="submit" className="w-full" disabled={!budgetForm.grant_id || !budgetForm.head_name}>Add Budget Head</Button>
                </form>
              </DialogContent>
            </Dialog>
            <Dialog open={trancheOpen} onOpenChange={setTrancheOpen}>
              <DialogTrigger asChild><Button size="sm" variant="outline"><Landmark className="mr-1.5 h-4 w-4" /> Record Tranche</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Record Tranche Received</DialogTitle></DialogHeader>
                <form onSubmit={handleCreateTranche} className="space-y-3 pt-2">
                  <div className="space-y-2">
                    <Label>Grant</Label>
                    <Select value={trancheForm.grant_id} onValueChange={v => setTrancheForm(f => ({ ...f, grant_id: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select grant" /></SelectTrigger>
                      <SelectContent>{grants.map(g => <SelectItem key={g.id} value={g.id}>{g.grant_name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Amount (₹)</Label><Input type="number" value={trancheForm.amount} onChange={e => setTrancheForm(f => ({ ...f, amount: e.target.value }))} required /></div>
                    <div className="space-y-2"><Label>Received Date</Label><Input type="date" value={trancheForm.received_date} onChange={e => setTrancheForm(f => ({ ...f, received_date: e.target.value }))} /></div>
                  </div>
                  <div className="space-y-2"><Label>Reference</Label><Input value={trancheForm.reference} onChange={e => setTrancheForm(f => ({ ...f, reference: e.target.value }))} placeholder="UTR / cheque ref" /></div>
                  <Button type="submit" className="w-full" disabled={!trancheForm.grant_id || !trancheForm.amount}>Record Tranche</Button>
                </form>
              </DialogContent>
            </Dialog>
            <Button size="sm" variant="outline" onClick={() => setWizardMode(true)}><Wand2 className="mr-1.5 h-4 w-4" /> Guided Setup</Button>
            <Dialog open={grantOpen} onOpenChange={setGrantOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Quick Add</Button></DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader><DialogTitle>Create CSR Grant</DialogTitle></DialogHeader>
                <form onSubmit={handleCreateGrant} className="space-y-3 pt-2">
                  <div className="space-y-2"><Label>Grant Name *</Label><Input value={grantForm.grant_name} onChange={e => setGrantForm(f => ({ ...f, grant_name: e.target.value }))} required placeholder="e.g. CSR Grant FY 2025-26" /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Sanctioned Amount (₹) *</Label><Input type="number" value={grantForm.sanctioned_amount} onChange={e => setGrantForm(f => ({ ...f, sanctioned_amount: e.target.value }))} required /></div>
                    <div className="space-y-2">
                      <Label>Linked Project</Label>
                      <Select value={grantForm.project_id} onValueChange={v => setGrantForm(f => ({ ...f, project_id: v }))}>
                        <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Category</Label><Input value={grantForm.grant_category} onChange={e => setGrantForm(f => ({ ...f, grant_category: e.target.value }))} placeholder="e.g. Education, Health" /></div>
                    <div className="space-y-2"><Label>Funding Agency</Label><Input value={grantForm.funding_agency} onChange={e => setGrantForm(f => ({ ...f, funding_agency: e.target.value }))} /></div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2"><Label>Sanction Date</Label><Input type="date" value={grantForm.sanction_date} onChange={e => setGrantForm(f => ({ ...f, sanction_date: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Start Date</Label><Input type="date" value={grantForm.start_date} onChange={e => setGrantForm(f => ({ ...f, start_date: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>End Date</Label><Input type="date" value={grantForm.end_date} onChange={e => setGrantForm(f => ({ ...f, end_date: e.target.value }))} /></div>
                  </div>
                  <Button type="submit" className="w-full" disabled={!grantForm.grant_name || !grantForm.sanctioned_amount}>Create Grant</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard title="Total Sanctioned" value={fmt(totalSanctioned)} icon={IndianRupee} />
        <StatCard title="Total Received" value={fmt(totalReceived)} icon={Landmark} />
        <StatCard title="Utilized (Paid)" value={fmt(totalUtilized)} icon={Receipt} />
        <StatCard title="Remaining" value={fmt(totalReceived - totalUtilized)} icon={TrendingUp} />
      </div>

      {wizardMode ? (
        <CSRGrantWizard projects={projects} onComplete={() => { setWizardMode(false); load(); }} />
      ) : loading ? <p className="text-sm text-muted-foreground">Loading…</p> : grants.length === 0 ? (
        <EmptyState icon={FolderKanban} title="No CSR grants yet" description="Create a grant to start tracking utilization, tranches, and compliance." actionLabel="Guided Setup" onAction={() => setWizardMode(true)} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Grant List */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground px-1">Grants</h3>
            {grants.map(g => {
              const m = getGrantMetrics(g.id);
              const pct = Number(g.sanctioned_amount) > 0 ? Math.round((m.utilized / Number(g.sanctioned_amount)) * 100) : 0;
              return (
                <button
                  key={g.id}
                  onClick={() => setSelectedGrant(g.id)}
                  className={`w-full text-left rounded-lg border p-3 transition-colors ${selectedGrant === g.id ? "border-primary bg-primary/5" : "hover:bg-accent"}`}
                >
                  <p className="text-sm font-medium text-foreground">{g.grant_name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{g.grant_category || "Uncategorized"} · {fmt(Number(g.sanctioned_amount))}</p>
                  <Progress value={pct} className="mt-2 h-1.5" />
                  <p className="text-[10px] text-muted-foreground mt-1">{pct}% utilized</p>
                </button>
              );
            })}
          </div>

          {/* Grant Detail */}
          <div className="lg:col-span-3">
            {!activeGrant ? (
              <Card><CardContent className="py-12 text-center text-muted-foreground text-sm">Select a grant to view details</CardContent></Card>
            ) : (
              <Tabs defaultValue="overview" className="space-y-4">
                <TabsList>
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="tranches">Tranches ({activeTranches.length})</TabsTrigger>
                  <TabsTrigger value="budget">Budget Heads ({activeHeads.length})</TabsTrigger>
                  <TabsTrigger value="expenses">Expenses ({activeExpenses.length})</TabsTrigger>
                  <TabsTrigger value="milestones">Milestones ({activeMilestones.length})</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card>
                      <CardContent className="pt-4">
                        <p className="text-xs text-muted-foreground">Sanctioned</p>
                        <p className="text-lg font-bold text-foreground">{fmt(Number(activeGrant.sanctioned_amount))}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-4">
                        <p className="text-xs text-muted-foreground">Received</p>
                        <p className="text-lg font-bold text-chart-2">{fmt(activeMetrics!.received)}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-4">
                        <p className="text-xs text-muted-foreground">Utilized (Paid)</p>
                        <p className="text-lg font-bold text-primary">{fmt(activeMetrics!.utilized)}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-4">
                        <p className="text-xs text-muted-foreground">Balance</p>
                        <p className="text-lg font-bold text-foreground">{fmt(activeMetrics!.received - activeMetrics!.utilized)}</p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Budget Head Warnings */}
                  {activeHeads.length > 0 && (
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Target className="h-4 w-4 text-primary" /> Budget Head Utilization
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {activeHeads.map((bh) => {
                          const used = getBudgetHeadUtilization(bh.id);
                          const pct = Number(bh.approved_amount) > 0 ? Math.round((used / Number(bh.approved_amount)) * 100) : 0;
                          const overSpent = used > Number(bh.approved_amount);
                          return (
                            <div key={bh.id} className={`rounded-lg border p-3 ${overSpent ? "border-destructive/30 bg-destructive/5" : ""}`}>
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-sm font-medium">{bh.head_name}</span>
                                <div className="flex items-center gap-2">
                                  {overSpent && <AlertTriangle className="h-3.5 w-3.5 text-destructive" />}
                                  <span className="text-xs text-muted-foreground">{fmt(used)} / {fmt(Number(bh.approved_amount))}</span>
                                </div>
                              </div>
                              <Progress value={Math.min(pct, 100)} className={`h-1.5 ${overSpent ? "[&>div]:bg-destructive" : ""}`} />
                              {overSpent && <p className="text-[10px] text-destructive mt-1">⚠ Overspent by {fmt(used - Number(bh.approved_amount))}</p>}
                            </div>
                          );
                        })}
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>

                <TabsContent value="tranches">
                  {activeTranches.length === 0 ? <EmptyState icon={Landmark} title="No tranches recorded" description="Record fund receipts" /> : (
                    <div className="space-y-4">
                      <div className="data-table-wrapper">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>#</TableHead>
                              <TableHead>Name</TableHead>
                              <TableHead>Amount</TableHead>
                              <TableHead>Received Date</TableHead>
                              <TableHead>Reference</TableHead>
                              <TableHead>Proofs</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {activeTranches.map((t) => (
                              <TableRow key={t.id}>
                                <TableCell>{t.tranche_number}</TableCell>
                                <TableCell className="text-sm">{t.tranche_name || `Tranche ${t.tranche_number}`}</TableCell>
                                <TableCell className="font-medium">{fmt(Number(t.amount))}</TableCell>
                                <TableCell>{t.received_date}</TableCell>
                                <TableCell className="text-muted-foreground">{t.reference || "—"}</TableCell>
                                <TableCell>
                                  <Badge variant={(t.proofs_uploaded || 0) >= (t.proofs_required || 1) ? "default" : "secondary"}>
                                    {t.proofs_uploaded || 0}/{t.proofs_required || "—"}
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                      {/* Proof uploads per tranche */}
                      <div className="grid gap-4 lg:grid-cols-2">
                        {activeTranches.map((t) => (
                          <TrancheProofUpload
                            key={t.id}
                            trancheId={t.id}
                            trancheName={t.tranche_name || `Tranche ${t.tranche_number}`}
                            proofsRequired={t.proofs_required || 0}
                            proofsUploaded={t.proofs_uploaded || 0}
                            onUpdate={load}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="budget">
                  {activeHeads.length === 0 ? <EmptyState icon={Target} title="No budget heads" description="Add approved budget heads for this grant" /> : (
                    <div className="data-table-wrapper">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Head Name</TableHead>
                            <TableHead>Approved</TableHead>
                            <TableHead>Utilized</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {activeHeads.map((bh) => {
                            const used = getBudgetHeadUtilization(bh.id);
                            const overSpent = used > Number(bh.approved_amount);
                            return (
                              <TableRow key={bh.id}>
                                <TableCell className="font-medium">{bh.head_name}</TableCell>
                                <TableCell>{fmt(Number(bh.approved_amount))}</TableCell>
                                <TableCell>{fmt(used)}</TableCell>
                                <TableCell>
                                  {overSpent ? <Badge variant="destructive">Overspent</Badge> : <Badge variant="secondary">Within Budget</Badge>}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="expenses">
                  {activeExpenses.length === 0 ? <EmptyState icon={Receipt} title="No expenses linked" description="Tag expenses to this CSR grant from the procurement module" /> : (
                    <div className="data-table-wrapper">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Description</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Paid</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {activeExpenses.map((e) => (
                            <TableRow key={e.id}>
                              <TableCell className="font-medium">{e.description || "—"}</TableCell>
                              <TableCell>{fmt(Number(e.amount))}</TableCell>
                              <TableCell>{fmt(Number(e.paid_amount || 0))}</TableCell>
                              <TableCell><Badge variant={e.status === "paid" ? "default" : "secondary"}>{e.status}</Badge></TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="milestones">
                  {activeMilestones.length === 0 ? <EmptyState icon={FolderKanban} title="No milestones" description="Link a project to this grant to track milestones" /> : (
                    <div className="data-table-wrapper">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Milestone</TableHead>
                            <TableHead>Due Date</TableHead>
                            <TableHead>Completion</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {activeMilestones.map((m) => (
                            <TableRow key={m.id}>
                              <TableCell className="font-medium">{m.title}</TableCell>
                              <TableCell>{m.due_date || "—"}</TableCell>
                              <TableCell><Progress value={m.completion_percent || 0} className="h-1.5 w-20" /></TableCell>
                              <TableCell><Badge variant={m.status === "completed" ? "default" : "secondary"}>{m.status}</Badge></TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
