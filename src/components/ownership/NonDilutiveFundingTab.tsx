import { useEffect, useState, useCallback, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import EmptyState from "@/components/shared/EmptyState";
import StatCard from "@/components/shared/StatCard";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  IndianRupee, Plus, AlertTriangle, CheckCircle2, Target,
  Landmark, FolderKanban, Shield, Clock, CircleAlert,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Database } from "@/integrations/supabase/types";

const fmt = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function calcTrancheRisk(tranche: Record<string, unknown>, grant: Record<string, unknown> | null, milestones: { due_date: string | null; status: string }[], today: string): { status: string; reasons: string[] } {
  const reasons: string[] = [];
  const condTotal = Number(tranche.conditions_total || 0);
  const condDone = Number(tranche.conditions_completed || 0);
  const proofsReq = Number(tranche.proofs_required || 0);
  const proofsUp = Number(tranche.proofs_uploaded || 0);
  const expectedDate = tranche.expected_date as string | undefined;
  const ucStatus = (tranche.uc_soe_status as string) || "pending";
  const grantUcDue = grant?.uc_soe_due_date as string | undefined;

  // RED conditions
  if (condTotal > 0 && condDone < condTotal && expectedDate && expectedDate < today) {
    reasons.push("Mandatory conditions overdue");
  }
  if (grant?.uc_soe_required && grantUcDue && grantUcDue < today && ucStatus === "pending") {
    reasons.push("UC/SOE overdue");
  }
  const delayedMs = milestones.filter(m => m.due_date && m.due_date < today && m.status !== "completed");
  if (delayedMs.length > 0) reasons.push(`${delayedMs.length} milestone(s) overdue`);
  if (proofsReq > 0 && proofsUp === 0 && expectedDate && expectedDate < today) {
    reasons.push("No proofs uploaded for overdue tranche");
  }

  if (reasons.length > 0) return { status: "red", reasons };

  // AMBER conditions
  const amberReasons: string[] = [];
  if (expectedDate) {
    const daysUntil = (new Date(expectedDate as string).getTime() - new Date(today).getTime()) / 86400000;
    if (daysUntil >= 0 && daysUntil <= 14) amberReasons.push("Due within 14 days");
  }
  if (proofsReq > 0 && proofsUp < proofsReq) amberReasons.push("Proofs incomplete");
  if (condTotal > 0) {
    const expectedPct = expectedDate && expectedDate <= today ? 100 : 50;
    const actualPct = (condDone / condTotal) * 100;
    if (expectedPct - actualPct > 10) amberReasons.push("Conditions behind expected");
  }

  if (amberReasons.length > 0) return { status: "amber", reasons: amberReasons };
  return { status: "green", reasons: ["All conditions met"] };
}

export default function NonDilutiveFundingTab() {
  const { company } = useCompany();
  const { toast } = useToast();
  type GrantRow = Database["public"]["Tables"]["csr_grants"]["Row"];
  type TrancheRow = Database["public"]["Tables"]["csr_tranches"]["Row"];
  type BudgetHeadRow = Database["public"]["Tables"]["csr_budget_heads"]["Row"];
  type ExpenseSlice = { id: string; amount: number; paid_amount: number | null; status: string; description: string | null; csr_grant_id: string | null; csr_budget_head_id: string | null };
  type PaymentSlice = { id: string; amount: number; expense_id: string; payment_date: string };
  type MilestoneSlice = { id: string; title: string; status: string; due_date: string | null; completion_percent: number | null; project_id: string | null };

  const [grants, setGrants] = useState<GrantRow[]>([]);
  const [tranches, setTranches] = useState<TrancheRow[]>([]);
  const [budgetHeads, setBudgetHeads] = useState<BudgetHeadRow[]>([]);
  const [expenses, setExpenses] = useState<ExpenseSlice[]>([]);
  const [payments, setPayments] = useState<PaymentSlice[]>([]);
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([]);
  const [milestones, setMilestones] = useState<MilestoneSlice[]>([]);
  const [selectedGrant, setSelectedGrant] = useState("");
  const [grantOpen, setGrantOpen] = useState(false);
  const [trancheOpen, setTrancheOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [grantForm, setGrantForm] = useState({
    grant_name: "", sanctioned_amount: "", project_id: "", grant_category: "",
    funding_agency: "", sanction_date: "", start_date: "", end_date: "",
    agreement_ref: "", reporting_cadence: "quarterly", next_report_date: "",
    uc_soe_required: false, uc_soe_due_date: "", discount_rate: "12", monthly_burn: "",
  });

  const [trancheForm, setTrancheForm] = useState({
    grant_id: "", tranche_name: "", amount: "", expected_date: "", received_date: "",
    reference: "", proofs_required: "0", risk_haircut: "0",
  });

  const load = useCallback(async () => {
    if (!company) return;
    const [g, t, bh, exp, pay, prj, ms] = await Promise.all([
      supabase.from("csr_grants").select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("csr_tranches").select("*").eq("company_id", company.id),
      supabase.from("csr_budget_heads").select("*").eq("company_id", company.id),
      supabase.from("expenses").select("id, amount, paid_amount, status, description, csr_grant_id, csr_budget_head_id").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false).not("csr_grant_id", "is", null),
      supabase.from("expense_payments").select("id, amount, expense_id, payment_date").eq("company_id", company.id).eq("is_voided", false),
      supabase.from("projects").select("id, name").eq("company_id", company.id),
      supabase.from("milestones").select("id, title, status, due_date, completion_percent, project_id").eq("company_id", company.id),
    ]);
    setGrants(g.data ?? []);
    setTranches(t.data ?? []);
    setBudgetHeads(bh.data ?? []);
    setExpenses(exp.data ?? []);
    setPayments(pay.data ?? []);
    setProjects(prj.data ?? []);
    setMilestones(ms.data ?? []);
    setLoading(false);
  }, [company]);

  useEffect(() => { load(); }, [load]);

  const getGrantMetrics = (grantId: string) => {
    const grantTranches = tranches.filter(t => t.grant_id === grantId);
    const grantExpenses = expenses.filter(e => e.csr_grant_id === grantId);
    const expIds = new Set(grantExpenses.map(e => e.id));
    const grantPayments = payments.filter(p => expIds.has(p.expense_id));
    return {
      received: grantTranches.reduce((s, t) => s + Number(t.amount || 0), 0),
      utilized: grantPayments.reduce((s, p) => s + Number(p.amount || 0), 0),
      committed: grantExpenses.reduce((s, e) => s + Number(e.amount || 0), 0),
    };
  };

  const getBudgetHeadUtilization = (headId: string) => {
    const headExpenses = expenses.filter(e => e.csr_budget_head_id === headId);
    const expIds = new Set(headExpenses.map(e => e.id));
    return payments.filter(p => expIds.has(p.expense_id)).reduce((s, p) => s + Number(p.amount || 0), 0);
  };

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
      agreement_ref: grantForm.agreement_ref || null,
      reporting_cadence: grantForm.reporting_cadence,
      next_report_date: grantForm.next_report_date || null,
      uc_soe_required: grantForm.uc_soe_required,
      uc_soe_due_date: grantForm.uc_soe_due_date || null,
      discount_rate: Number(grantForm.discount_rate) || 12,
      monthly_burn: Number(grantForm.monthly_burn) || 0,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Grant created" });
    setGrantForm({ grant_name: "", sanctioned_amount: "", project_id: "", grant_category: "", funding_agency: "", sanction_date: "", start_date: "", end_date: "", agreement_ref: "", reporting_cadence: "quarterly", next_report_date: "", uc_soe_required: false, uc_soe_due_date: "", discount_rate: "12", monthly_burn: "" });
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
      tranche_name: trancheForm.tranche_name || null,
      amount: Number(trancheForm.amount) || 0,
      expected_date: trancheForm.expected_date || null,
      received_date: trancheForm.received_date || null,
      reference: trancheForm.reference || null,
      proofs_required: Number(trancheForm.proofs_required) || 0,
      risk_haircut: Number(trancheForm.risk_haircut) || 0,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Tranche added" });
    setTrancheForm({ grant_id: "", tranche_name: "", amount: "", expected_date: "", received_date: "", reference: "", proofs_required: "0", risk_haircut: "0" });
    setTrancheOpen(false);
    load();
  };

  const today = new Date().toISOString().split("T")[0];
  const totalSanctioned = grants.reduce((s, g) => s + Number(g.sanctioned_amount || 0), 0);
  const totalReceived = tranches.reduce((s, t) => s + Number(t.amount || 0), 0);
  const allExpIds = new Set(expenses.map(e => e.id));
  const totalUtilized = payments.filter(p => allExpIds.has(p.expense_id)).reduce((s, p) => s + Number(p.amount || 0), 0);

  const activeGrant = selectedGrant ? grants.find(g => g.id === selectedGrant) : null;
  const activeMetrics = activeGrant ? getGrantMetrics(activeGrant.id) : null;
  const activeHeads = selectedGrant ? budgetHeads.filter(bh => bh.grant_id === selectedGrant) : [];
  const activeTranches = selectedGrant ? tranches.filter(t => t.grant_id === selectedGrant) : [];
  const activeExpenses = selectedGrant ? expenses.filter(e => e.csr_grant_id === selectedGrant) : [];
  const activeMilestones = activeGrant?.project_id ? milestones.filter(m => m.project_id === activeGrant.project_id) : [];

  // NPV calculation
  const npvData = useMemo(() => {
    if (!activeGrant) return null;
    const rate = Number(activeGrant.discount_rate || 12) / 100;
    const gTranches = activeTranches.map(t => {
      const date = t.received_date || t.expected_date;
      if (!date) return null;
      const years = Math.max(0, (new Date(date).getTime() - Date.now()) / (365.25 * 86400000));
      const amount = Number(t.amount || 0);
      const haircut = Number(t.risk_haircut || 0) / 100;
      const pv = amount / Math.pow(1 + rate, years);
      const riskPv = pv * (1 - haircut);
      return { name: t.tranche_name || `Tranche ${t.tranche_number}`, amount, pv, riskPv, haircut: haircut * 100, date };
    }).filter((t): t is NonNullable<typeof t> => t !== null);
    const npv = gTranches.reduce((s, t) => s + t.pv, 0);
    const riskNpv = gTranches.reduce((s, t) => s + t.riskPv, 0);
    const burn = Number(activeGrant.monthly_burn || 0);
    const runway = burn > 0 ? Math.round(riskNpv / burn) : null;
    return { tranches: gTranches, npv, riskNpv, runway, rate: rate * 100 };
  }, [activeGrant, activeTranches]);

  // Tranche risk statuses
  const trancheRisks = useMemo(() => {
    if (!activeGrant) return {};
    const map: Record<string, ReturnType<typeof calcTrancheRisk>> = {};
    activeTranches.forEach(t => { map[t.id] = calcTrancheRisk(t, activeGrant, activeMilestones, today); });
    return map;
  }, [activeGrant, activeTranches, activeMilestones, today]);

  const riskBadge = (status: string) => {
    switch (status) {
      case "red": return <Badge variant="destructive" className="text-[10px]">RED</Badge>;
      case "amber": return <Badge className="bg-warning text-warning-foreground text-[10px]">AMBER</Badge>;
      default: return <Badge className="bg-chart-2 text-white text-[10px]">GREEN</Badge>;
    }
  };

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          <Shield className="inline h-3.5 w-3.5 mr-1" />
          Grants are non-dilutive and do not set valuation.
        </p>
        <div className="flex gap-2">
          <Dialog open={trancheOpen} onOpenChange={setTrancheOpen}>
            <DialogTrigger asChild><Button size="sm" variant="outline"><Landmark className="mr-1.5 h-4 w-4" /> Add Tranche</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add Tranche</DialogTitle></DialogHeader>
              <form onSubmit={handleCreateTranche} className="space-y-3 pt-2">
                <div className="space-y-2">
                  <Label>Grant</Label>
                  <Select value={trancheForm.grant_id} onValueChange={v => setTrancheForm(f => ({ ...f, grant_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select grant" /></SelectTrigger>
                    <SelectContent>{grants.map(g => <SelectItem key={g.id} value={g.id}>{g.grant_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>Tranche Name</Label><Input value={trancheForm.tranche_name} onChange={e => setTrancheForm(f => ({ ...f, tranche_name: e.target.value }))} placeholder="e.g. Tranche 1" /></div>
                  <div className="space-y-2"><Label>Amount (₹)</Label><Input type="number" value={trancheForm.amount} onChange={e => setTrancheForm(f => ({ ...f, amount: e.target.value }))} required /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>Expected Date</Label><Input type="date" value={trancheForm.expected_date} onChange={e => setTrancheForm(f => ({ ...f, expected_date: e.target.value }))} /></div>
                  <div className="space-y-2"><Label>Received Date</Label><Input type="date" value={trancheForm.received_date} onChange={e => setTrancheForm(f => ({ ...f, received_date: e.target.value }))} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>Reference</Label><Input value={trancheForm.reference} onChange={e => setTrancheForm(f => ({ ...f, reference: e.target.value }))} placeholder="UTR / cheque" /></div>
                  <div className="space-y-2"><Label>Proofs Required</Label><Input type="number" value={trancheForm.proofs_required} onChange={e => setTrancheForm(f => ({ ...f, proofs_required: e.target.value }))} /></div>
                </div>
                <div className="space-y-2"><Label>Risk Haircut (%)</Label><Input type="number" step="0.1" value={trancheForm.risk_haircut} onChange={e => setTrancheForm(f => ({ ...f, risk_haircut: e.target.value }))} /></div>
                <Button type="submit" className="w-full" disabled={!trancheForm.grant_id || !trancheForm.amount}>Add Tranche</Button>
              </form>
            </DialogContent>
          </Dialog>
          <Dialog open={grantOpen} onOpenChange={setGrantOpen}>
            <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> New Grant</Button></DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Create Non-Dilutive Grant</DialogTitle></DialogHeader>
              <form onSubmit={handleCreateGrant} className="space-y-3 pt-2">
                <div className="space-y-2"><Label>Grant Name *</Label><Input value={grantForm.grant_name} onChange={e => setGrantForm(f => ({ ...f, grant_name: e.target.value }))} required /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>Sanctioned Amount (₹) *</Label><Input type="number" value={grantForm.sanctioned_amount} onChange={e => setGrantForm(f => ({ ...f, sanctioned_amount: e.target.value }))} required /></div>
                  <div className="space-y-2">
                    <Label>Linked Project *</Label>
                    <Select value={grantForm.project_id} onValueChange={v => setGrantForm(f => ({ ...f, project_id: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>Grantor / CSR Donor</Label><Input value={grantForm.funding_agency} onChange={e => setGrantForm(f => ({ ...f, funding_agency: e.target.value }))} /></div>
                  <div className="space-y-2"><Label>Agreement / Ref No.</Label><Input value={grantForm.agreement_ref} onChange={e => setGrantForm(f => ({ ...f, agreement_ref: e.target.value }))} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>Category</Label><Input value={grantForm.grant_category} onChange={e => setGrantForm(f => ({ ...f, grant_category: e.target.value }))} placeholder="e.g. Education" /></div>
                  <div className="space-y-2"><Label>Sanction Date</Label><Input type="date" value={grantForm.sanction_date} onChange={e => setGrantForm(f => ({ ...f, sanction_date: e.target.value }))} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>Start Date</Label><Input type="date" value={grantForm.start_date} onChange={e => setGrantForm(f => ({ ...f, start_date: e.target.value }))} /></div>
                  <div className="space-y-2"><Label>End Date</Label><Input type="date" value={grantForm.end_date} onChange={e => setGrantForm(f => ({ ...f, end_date: e.target.value }))} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Reporting Cadence</Label>
                    <Select value={grantForm.reporting_cadence} onValueChange={v => setGrantForm(f => ({ ...f, reporting_cadence: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="quarterly">Quarterly</SelectItem>
                        <SelectItem value="half_yearly">Half-Yearly</SelectItem>
                        <SelectItem value="annually">Annually</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2"><Label>Next Report Date</Label><Input type="date" value={grantForm.next_report_date} onChange={e => setGrantForm(f => ({ ...f, next_report_date: e.target.value }))} /></div>
                </div>
                <div className="flex items-center gap-3 rounded-lg border p-3">
                  <Checkbox checked={grantForm.uc_soe_required} onCheckedChange={v => setGrantForm(f => ({ ...f, uc_soe_required: !!v }))} />
                  <div className="flex-1">
                    <Label className="text-sm">UC/SOE Required</Label>
                    <p className="text-xs text-muted-foreground">Utilization Certificate / Statement of Expenditure</p>
                  </div>
                  {grantForm.uc_soe_required && (
                    <Input type="date" className="w-40" value={grantForm.uc_soe_due_date} onChange={e => setGrantForm(f => ({ ...f, uc_soe_due_date: e.target.value }))} placeholder="Due date" />
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>Discount Rate (%)</Label><Input type="number" step="0.1" value={grantForm.discount_rate} onChange={e => setGrantForm(f => ({ ...f, discount_rate: e.target.value }))} /></div>
                  <div className="space-y-2"><Label>Monthly Burn (₹)</Label><Input type="number" value={grantForm.monthly_burn} onChange={e => setGrantForm(f => ({ ...f, monthly_burn: e.target.value }))} /></div>
                </div>
                <Button type="submit" className="w-full" disabled={!grantForm.grant_name || !grantForm.sanctioned_amount}>Create Grant</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Sanctioned" value={fmt(totalSanctioned)} icon={IndianRupee} />
        <StatCard title="Total Received" value={fmt(totalReceived)} icon={Landmark} />
        <StatCard title="Utilized (Paid)" value={fmt(totalUtilized)} icon={Target} />
        <StatCard title="Remaining" value={fmt(totalReceived - totalUtilized)} icon={FolderKanban} />
      </div>

      {grants.length === 0 ? (
        <EmptyState icon={FolderKanban} title="No grants yet" description="Create a non-dilutive grant to track utilization and compliance." actionLabel="New Grant" onAction={() => setGrantOpen(true)} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Grant List */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground px-1">Grants</h3>
            {grants.map(g => {
              const m = getGrantMetrics(g.id);
              const pct = g.sanctioned_amount > 0 ? Math.round((m.utilized / g.sanctioned_amount) * 100) : 0;
              const gTranches = tranches.filter(t => t.grant_id === g.id);
              const hasRed = gTranches.some(t => calcTrancheRisk(t, g, milestones.filter(ms => ms.project_id === g.project_id), today).status === "red");
              return (
                <button key={g.id} onClick={() => setSelectedGrant(g.id)}
                  className={`w-full text-left rounded-lg border p-3 transition-colors ${selectedGrant === g.id ? "border-primary bg-primary/5" : "hover:bg-accent"} ${hasRed ? "border-destructive/40" : ""}`}>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-foreground">{g.grant_name}</p>
                    {hasRed && <CircleAlert className="h-3.5 w-3.5 text-destructive" />}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{g.funding_agency || g.grant_category || "Grant"} · {fmt(g.sanctioned_amount)}</p>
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
                <TabsList className="flex flex-wrap h-auto gap-1">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="tranches">Tranches ({activeTranches.length})</TabsTrigger>
                  <TabsTrigger value="budget">Budget ({activeHeads.length})</TabsTrigger>
                  <TabsTrigger value="npv">NPV Calculator</TabsTrigger>
                  <TabsTrigger value="milestones">Milestones ({activeMilestones.length})</TabsTrigger>
                </TabsList>

                {/* Overview */}
                <TabsContent value="overview" className="space-y-4">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Sanctioned</p><p className="text-lg font-bold">{fmt(activeGrant.sanctioned_amount)}</p></CardContent></Card>
                    <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Received</p><p className="text-lg font-bold text-chart-2">{fmt(activeMetrics!.received)}</p></CardContent></Card>
                    <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Utilized (Paid)</p><p className="text-lg font-bold text-primary">{fmt(activeMetrics!.utilized)}</p></CardContent></Card>
                    <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Balance</p><p className="text-lg font-bold">{fmt(activeMetrics!.received - activeMetrics!.utilized)}</p></CardContent></Card>
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                    <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Project</p><p className="text-sm font-medium">{projects.find(p => p.id === activeGrant.project_id)?.name || "—"}</p></CardContent></Card>
                    <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Reporting</p><p className="text-sm font-medium capitalize">{activeGrant.reporting_cadence || "—"}</p>{activeGrant.next_report_date && <p className="text-xs text-muted-foreground">Next: {activeGrant.next_report_date}</p>}</CardContent></Card>
                    <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">UC/SOE</p>
                      {activeGrant.uc_soe_required ? (
                        <div><Badge variant={activeGrant.uc_soe_status === "approved" ? "default" : activeGrant.uc_soe_status === "submitted" ? "secondary" : "outline"} className="capitalize">{activeGrant.uc_soe_status || "pending"}</Badge>
                          {activeGrant.uc_soe_due_date && <p className="text-xs text-muted-foreground mt-1">Due: {activeGrant.uc_soe_due_date}</p>}
                        </div>
                      ) : <p className="text-sm text-muted-foreground">Not required</p>}
                    </CardContent></Card>
                  </div>
                  {/* Budget head utilization */}
                  {activeHeads.length > 0 && (
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Target className="h-4 w-4 text-primary" />Budget Head Utilization</CardTitle></CardHeader>
                      <CardContent className="space-y-3">
                        {activeHeads.map((bh: any) => {
                          const used = getBudgetHeadUtilization(bh.id);
                          const pct = bh.approved_amount > 0 ? Math.round((used / bh.approved_amount) * 100) : 0;
                          const over = used > bh.approved_amount;
                          return (
                            <div key={bh.id} className={`rounded-lg border p-3 ${over ? "border-destructive/30 bg-destructive/5" : ""}`}>
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-sm font-medium">{bh.head_name}</span>
                                <span className="text-xs text-muted-foreground">{fmt(used)} / {fmt(bh.approved_amount)}</span>
                              </div>
                              <Progress value={Math.min(pct, 100)} className={`h-1.5 ${over ? "[&>div]:bg-destructive" : ""}`} />
                            </div>
                          );
                        })}
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>

                {/* Tranches with Risk */}
                <TabsContent value="tranches">
                  {activeTranches.length === 0 ? <EmptyState icon={Landmark} title="No tranches" description="Add a tranche schedule" /> : (
                    <div className="data-table-wrapper">
                      <Table>
                        <TableHeader><TableRow>
                          <TableHead>#</TableHead><TableHead>Name</TableHead><TableHead>Amount</TableHead>
                          <TableHead>Expected</TableHead><TableHead>Received</TableHead>
                          <TableHead>Proofs</TableHead><TableHead>Risk</TableHead>
                        </TableRow></TableHeader>
                        <TableBody>
                          {activeTranches.map((t: any) => {
                            const risk = trancheRisks[t.id] || { status: "green", reasons: [] };
                            return (
                              <TableRow key={t.id}>
                                <TableCell>{t.tranche_number}</TableCell>
                                <TableCell className="font-medium">{t.tranche_name || `Tranche ${t.tranche_number}`}</TableCell>
                                <TableCell className="font-mono">{fmt(t.amount)}</TableCell>
                                <TableCell>{t.expected_date || "—"}</TableCell>
                                <TableCell>{t.received_date ? <span className="text-chart-2">{t.received_date}</span> : <span className="text-muted-foreground">Pending</span>}</TableCell>
                                <TableCell>{t.proofs_uploaded || 0}/{t.proofs_required || 0}</TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-1.5">
                                    {riskBadge(risk.status)}
                                    {risk.status !== "green" && (
                                      <span className="text-[10px] text-muted-foreground truncate max-w-[120px]" title={risk.reasons.join(", ")}>
                                        {risk.reasons[0]}
                                      </span>
                                    )}
                                  </div>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </TabsContent>

                {/* Budget */}
                <TabsContent value="budget">
                  {activeHeads.length === 0 ? <EmptyState icon={Target} title="No budget heads" description="Add budget heads from CSR Grants page" /> : (
                    <div className="data-table-wrapper">
                      <Table>
                        <TableHeader><TableRow><TableHead>Head</TableHead><TableHead>Approved</TableHead><TableHead>Utilized</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                        <TableBody>
                          {activeHeads.map((bh: any) => {
                            const used = getBudgetHeadUtilization(bh.id);
                            return (
                              <TableRow key={bh.id}>
                                <TableCell className="font-medium">{bh.head_name}</TableCell>
                                <TableCell>{fmt(bh.approved_amount)}</TableCell>
                                <TableCell>{fmt(used)}</TableCell>
                                <TableCell>{used > bh.approved_amount ? <Badge variant="destructive">Overspent</Badge> : <Badge variant="secondary">Within Budget</Badge>}</TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </TabsContent>

                {/* NPV Calculator */}
                <TabsContent value="npv" className="space-y-4">
                  {!npvData || npvData.tranches.length === 0 ? (
                    <EmptyState icon={IndianRupee} title="No tranche data for NPV" description="Add tranches with dates to calculate NPV" />
                  ) : (
                    <>
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">NPV @ {npvData.rate}%</p><p className="text-lg font-bold text-primary">{fmt(npvData.npv)}</p></CardContent></Card>
                        <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Risk-Adjusted NPV</p><p className="text-lg font-bold text-chart-2">{fmt(npvData.riskNpv)}</p></CardContent></Card>
                        <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Discount Rate</p><p className="text-lg font-bold">{npvData.rate}%</p></CardContent></Card>
                        <Card><CardContent className="pt-4"><p className="text-xs text-muted-foreground">Runway Supported</p><p className="text-lg font-bold">{npvData.runway !== null ? `${npvData.runway} months` : "Set burn rate"}</p></CardContent></Card>
                      </div>
                      <Card>
                        <CardHeader className="pb-2"><CardTitle className="text-sm">PV per Tranche Breakdown</CardTitle></CardHeader>
                        <CardContent>
                          <Table>
                            <TableHeader><TableRow><TableHead>Tranche</TableHead><TableHead>Date</TableHead><TableHead>Amount</TableHead><TableHead>PV</TableHead><TableHead>Haircut</TableHead><TableHead>Risk-Adj PV</TableHead></TableRow></TableHeader>
                            <TableBody>
                              {npvData.tranches.map((t: any, i: number) => (
                                <TableRow key={i}>
                                  <TableCell className="font-medium">{t.name}</TableCell>
                                  <TableCell>{t.date}</TableCell>
                                  <TableCell className="font-mono">{fmt(t.amount)}</TableCell>
                                  <TableCell className="font-mono">{fmt(t.pv)}</TableCell>
                                  <TableCell>{t.haircut > 0 ? `${t.haircut}%` : "—"}</TableCell>
                                  <TableCell className="font-mono">{fmt(t.riskPv)}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </CardContent>
                      </Card>
                    </>
                  )}
                </TabsContent>

                {/* Milestones */}
                <TabsContent value="milestones">
                  {activeMilestones.length === 0 ? <EmptyState icon={FolderKanban} title="No milestones" description="Link a project to track milestones" /> : (
                    <div className="data-table-wrapper">
                      <Table>
                        <TableHeader><TableRow><TableHead>Milestone</TableHead><TableHead>Due</TableHead><TableHead>Progress</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                        <TableBody>
                          {activeMilestones.map((m: any) => (
                            <TableRow key={m.id}>
                              <TableCell className="font-medium">{m.title}</TableCell>
                              <TableCell>{m.due_date || "—"}</TableCell>
                              <TableCell><Progress value={m.completion_percent || 0} className="h-1.5 w-20" /></TableCell>
                              <TableCell><Badge variant={m.status === "completed" ? "default" : m.due_date && m.due_date < today ? "destructive" : "secondary"}>{m.status}</Badge></TableCell>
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
