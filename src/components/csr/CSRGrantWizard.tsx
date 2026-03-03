import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Trash2, Plus, CheckCircle2, ArrowRight, ArrowLeft, Landmark, Target, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface TrancheDefn { label: string; amount: string; expected_date: string; conditions: string; }
interface BudgetHeadDefn { head_name: string; approved_amount: string; }

const STEPS = ["Grant Details", "Tranches", "Budget Heads", "Review & Create"];

export default function CSRGrantWizard({ projects, onComplete }: { projects: { id: string; name: string }[]; onComplete: () => void }) {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Grant details
  const [grant, setGrant] = useState({
    grant_name: "", sanctioned_amount: "", project_id: "", grant_category: "",
    funding_agency: "", sanction_date: "", start_date: "", end_date: "",
    reporting_cadence: "quarterly", uc_soe_required: true, notes: "",
  });

  // Step 2: Tranches
  const [tranches, setTranches] = useState<TrancheDefn[]>([{ label: "Tranche 1", amount: "", expected_date: "", conditions: "" }]);

  // Step 3: Budget heads
  const [heads, setHeads] = useState<BudgetHeadDefn[]>([{ head_name: "", approved_amount: "" }]);

  const addTranche = () => setTranches([...tranches, { label: `Tranche ${tranches.length + 1}`, amount: "", expected_date: "", conditions: "" }]);
  const removeTranche = (i: number) => setTranches(tranches.filter((_, idx) => idx !== i));
  const updateTranche = (i: number, field: keyof TrancheDefn, value: string) => setTranches(tranches.map((t, idx) => idx === i ? { ...t, [field]: value } : t));

  const addHead = () => setHeads([...heads, { head_name: "", approved_amount: "" }]);
  const removeHead = (i: number) => setHeads(heads.filter((_, idx) => idx !== i));
  const updateHead = (i: number, field: keyof BudgetHeadDefn, value: string) => setHeads(heads.map((h, idx) => idx === i ? { ...h, [field]: value } : h));

  const totalTranches = tranches.reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const totalHeads = heads.reduce((s, h) => s + (Number(h.approved_amount) || 0), 0);
  const sanctioned = Number(grant.sanctioned_amount) || 0;

  const canNext = () => {
    if (step === 0) return !!grant.grant_name && sanctioned > 0;
    if (step === 1) return tranches.some(t => Number(t.amount) > 0);
    if (step === 2) return heads.some(h => h.head_name && Number(h.approved_amount) > 0);
    return true;
  };

  const handleSubmit = async () => {
    if (!company || !user) return;
    setSubmitting(true);
    try {
      // Create grant
      const { data: g, error: gErr } = await supabase.from("csr_grants").insert({
        company_id: company.id,
        grant_name: grant.grant_name,
        sanctioned_amount: sanctioned,
        project_id: grant.project_id || null,
        grant_category: grant.grant_category || null,
        funding_agency: grant.funding_agency || null,
        sanction_date: grant.sanction_date || null,
        start_date: grant.start_date || null,
        end_date: grant.end_date || null,
        reporting_cadence: grant.reporting_cadence || null,
        uc_soe_required: grant.uc_soe_required,
        notes: grant.notes || null,
      }).select().single();
      if (gErr || !g) throw gErr || new Error("Failed to create grant");

      // Create tranches
      const validTranches = tranches.filter(t => Number(t.amount) > 0);
      if (validTranches.length > 0) {
        const trancheRecords = validTranches.map((t, i) => ({
          company_id: company.id,
          grant_id: g.id,
          tranche_number: i + 1,
          tranche_name: t.label || `Tranche ${i + 1}`,
          amount: Number(t.amount),
          expected_date: t.expected_date || null,
          received_date: new Date().toISOString().split("T")[0],
          conditions_total: t.conditions ? t.conditions.split("\n").filter(Boolean).length : 0,
          conditions_checklist: t.conditions ? t.conditions.split("\n").filter(Boolean).map(c => ({ text: c, done: false })) : null,
        }));
        await supabase.from("csr_tranches").insert(trancheRecords);
      }

      // Create budget heads
      const validHeads = heads.filter(h => h.head_name && Number(h.approved_amount) > 0);
      if (validHeads.length > 0) {
        const headRecords = validHeads.map(h => ({
          company_id: company.id,
          grant_id: g.id,
          head_name: h.head_name,
          approved_amount: Number(h.approved_amount),
        }));
        await supabase.from("csr_budget_heads").insert(headRecords);
      }

      toast({ title: "Grant created successfully", description: `${validTranches.length} tranches and ${validHeads.length} budget heads added.` });
      onComplete();
    } catch (err: unknown) {
      toast({ title: "Error", description: err instanceof Error ? err.message : "Failed to create grant", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Progress */}
      <div className="flex items-center gap-2 mb-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors ${i < step ? "bg-primary/20 text-primary" : i === step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
              {i < step ? <CheckCircle2 className="h-3 w-3" /> : null}
              {s}
            </div>
            {i < STEPS.length - 1 && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
          </div>
        ))}
      </div>

      {/* Step 1: Grant Details */}
      {step === 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><FileText className="h-4 w-4" /> Grant Details</CardTitle>
            <CardDescription>Basic information about the grant or CSR funding</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Grant Name *</Label>
              <Input value={grant.grant_name} onChange={e => setGrant(f => ({ ...f, grant_name: e.target.value }))} placeholder="e.g. DST-SERB Grant FY 2025-26" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Sanctioned Amount (₹) *</Label>
                <Input type="number" value={grant.sanctioned_amount} onChange={e => setGrant(f => ({ ...f, sanctioned_amount: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Linked Project</Label>
                <Select value={grant.project_id} onValueChange={v => setGrant(f => ({ ...f, project_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Category</Label><Input value={grant.grant_category} onChange={e => setGrant(f => ({ ...f, grant_category: e.target.value }))} placeholder="Education, Health, R&D" /></div>
              <div className="space-y-2"><Label>Funding Agency</Label><Input value={grant.funding_agency} onChange={e => setGrant(f => ({ ...f, funding_agency: e.target.value }))} placeholder="e.g. BIRAC, DST" /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2"><Label>Sanction Date</Label><Input type="date" value={grant.sanction_date} onChange={e => setGrant(f => ({ ...f, sanction_date: e.target.value }))} /></div>
              <div className="space-y-2"><Label>Start Date</Label><Input type="date" value={grant.start_date} onChange={e => setGrant(f => ({ ...f, start_date: e.target.value }))} /></div>
              <div className="space-y-2"><Label>End Date</Label><Input type="date" value={grant.end_date} onChange={e => setGrant(f => ({ ...f, end_date: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Reporting Cadence</Label>
                <Select value={grant.reporting_cadence} onValueChange={v => setGrant(f => ({ ...f, reporting_cadence: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                    <SelectItem value="half-yearly">Half-Yearly</SelectItem>
                    <SelectItem value="annual">Annual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>UC/SOE Required?</Label>
                <Select value={grant.uc_soe_required ? "yes" : "no"} onValueChange={v => setGrant(f => ({ ...f, uc_soe_required: v === "yes" }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="yes">Yes</SelectItem>
                    <SelectItem value="no">No</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2"><Label>Notes</Label><Textarea value={grant.notes} onChange={e => setGrant(f => ({ ...f, notes: e.target.value }))} placeholder="Additional details..." rows={2} /></div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Tranches */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Landmark className="h-4 w-4" /> Define Tranches</CardTitle>
            <CardDescription>Expected fund releases. Total: {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(totalTranches)} of {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(sanctioned)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {tranches.map((t, i) => (
              <div key={i} className="rounded-lg border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant="outline">{t.label || `Tranche ${i + 1}`}</Badge>
                  {tranches.length > 1 && <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeTranche(i)}><Trash2 className="h-3.5 w-3.5" /></Button>}
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1"><Label className="text-xs">Label</Label><Input value={t.label} onChange={e => updateTranche(i, "label", e.target.value)} placeholder="Tranche 1" /></div>
                  <div className="space-y-1"><Label className="text-xs">Amount (₹) *</Label><Input type="number" value={t.amount} onChange={e => updateTranche(i, "amount", e.target.value)} /></div>
                  <div className="space-y-1"><Label className="text-xs">Expected Date</Label><Input type="date" value={t.expected_date} onChange={e => updateTranche(i, "expected_date", e.target.value)} /></div>
                </div>
                <div className="space-y-1"><Label className="text-xs">Release Conditions (one per line)</Label><Textarea value={t.conditions} onChange={e => updateTranche(i, "conditions", e.target.value)} rows={2} placeholder="Submit progress report&#10;Complete milestone 1" /></div>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={addTranche}><Plus className="mr-1.5 h-3.5 w-3.5" /> Add Tranche</Button>
            {totalTranches > sanctioned && <p className="text-xs text-destructive">⚠ Tranches total exceeds sanctioned amount</p>}
          </CardContent>
        </Card>
      )}

      {/* Step 3: Budget Heads */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Target className="h-4 w-4" /> Budget Heads</CardTitle>
            <CardDescription>Approved spending categories. Total: {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(totalHeads)} of {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(sanctioned)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {heads.map((h, i) => (
              <div key={i} className="flex items-end gap-3">
                <div className="flex-1 space-y-1"><Label className="text-xs">Head Name *</Label><Input value={h.head_name} onChange={e => updateHead(i, "head_name", e.target.value)} placeholder="e.g. Manpower, Equipment, Travel" /></div>
                <div className="w-40 space-y-1"><Label className="text-xs">Amount (₹) *</Label><Input type="number" value={h.approved_amount} onChange={e => updateHead(i, "approved_amount", e.target.value)} /></div>
                {heads.length > 1 && <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0" onClick={() => removeHead(i)}><Trash2 className="h-3.5 w-3.5" /></Button>}
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={addHead}><Plus className="mr-1.5 h-3.5 w-3.5" /> Add Head</Button>
            {totalHeads > sanctioned && <p className="text-xs text-destructive">⚠ Budget heads total exceeds sanctioned amount</p>}
          </CardContent>
        </Card>
      )}

      {/* Step 4: Review */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /> Review & Create</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-muted-foreground">Grant:</span> <span className="font-medium">{grant.grant_name}</span></div>
              <div><span className="text-muted-foreground">Amount:</span> <span className="font-medium">{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(sanctioned)}</span></div>
              <div><span className="text-muted-foreground">Agency:</span> <span className="font-medium">{grant.funding_agency || "—"}</span></div>
              <div><span className="text-muted-foreground">Reporting:</span> <span className="font-medium capitalize">{grant.reporting_cadence}</span></div>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">{tranches.filter(t => Number(t.amount) > 0).length} Tranches</p>
              {tranches.filter(t => Number(t.amount) > 0).map((t, i) => (
                <div key={i} className="flex justify-between text-sm border-b py-1">
                  <span>{t.label}</span>
                  <span className="font-mono">{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(t.amount))}</span>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">{heads.filter(h => h.head_name).length} Budget Heads</p>
              {heads.filter(h => h.head_name).map((h, i) => (
                <div key={i} className="flex justify-between text-sm border-b py-1">
                  <span>{h.head_name}</span>
                  <span className="font-mono">{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(h.approved_amount))}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Navigation */}
      <div className="flex justify-between">
        <Button variant="outline" onClick={() => setStep(s => s - 1)} disabled={step === 0}><ArrowLeft className="mr-1.5 h-4 w-4" /> Back</Button>
        {step < 3 ? (
          <Button onClick={() => setStep(s => s + 1)} disabled={!canNext()}>Next <ArrowRight className="ml-1.5 h-4 w-4" /></Button>
        ) : (
          <Button onClick={handleSubmit} disabled={submitting}>{submitting ? "Creating…" : "Create Grant"}</Button>
        )}
      </div>
    </div>
  );
}
