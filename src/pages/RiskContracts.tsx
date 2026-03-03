import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, FileText, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const IMPACT_COLORS: Record<string, string> = { low: "bg-chart-2/20 text-chart-2", medium: "bg-warning/20 text-warning", high: "bg-destructive/20 text-destructive", critical: "bg-destructive text-destructive-foreground" };
const PROB_LEVELS = ["low", "medium", "high", "critical"];
const IMPACT_LEVELS = ["low", "medium", "high", "critical"];

export default function RiskContracts() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [risks, setRisks] = useState<any[]>([]);
  const [contracts, setContracts] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [riskOpen, setRiskOpen] = useState(false);
  const [contractOpen, setContractOpen] = useState(false);
  const [riskForm, setRiskForm] = useState({ title: "", risk_type: "technical", description: "", impact: "medium", probability: "medium", mitigation_plan: "", owner: "", project_id: "" });
  const [contractForm, setContractForm] = useState({ title: "", contract_party: "", contract_type: "vendor", start_date: "", end_date: "", value: "", renewal_alert_days: "30", status: "active", notes: "", project_id: "" });

  const fetchAll = async () => {
    if (!company) return;
    const [r, c, p] = await Promise.all([
      supabase.from("risk_register").select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("contracts_register").select("*").eq("company_id", company.id).order("end_date"),
      supabase.from("projects").select("id, name").eq("company_id", company.id),
    ]);
    setRisks(r.data ?? []);
    setContracts(c.data ?? []);
    setProjects(p.data ?? []);
  };

  useEffect(() => { fetchAll(); }, [company]);

  const createRisk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("risk_register").insert({
      company_id: company.id, title: riskForm.title, risk_type: riskForm.risk_type,
      description: riskForm.description || null, impact: riskForm.impact, probability: riskForm.probability,
      mitigation_plan: riskForm.mitigation_plan || null, owner: riskForm.owner || null,
      project_id: riskForm.project_id || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Risk added" });
    setRiskForm({ title: "", risk_type: "technical", description: "", impact: "medium", probability: "medium", mitigation_plan: "", owner: "", project_id: "" });
    setRiskOpen(false); fetchAll();
  };

  const createContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("contracts_register").insert({
      company_id: company.id, title: contractForm.title, contract_party: contractForm.contract_party,
      contract_type: contractForm.contract_type, start_date: contractForm.start_date || null,
      end_date: contractForm.end_date || null, value: Number(contractForm.value) || 0,
      renewal_alert_days: Number(contractForm.renewal_alert_days) || 30, status: contractForm.status,
      notes: contractForm.notes || null, project_id: contractForm.project_id || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Contract added" });
    setContractForm({ title: "", contract_party: "", contract_type: "vendor", start_date: "", end_date: "", value: "", renewal_alert_days: "30", status: "active", notes: "", project_id: "" });
    setContractOpen(false); fetchAll();
  };

  // Risk heatmap
  const heatmapData: Record<string, Record<string, number>> = {};
  PROB_LEVELS.forEach(p => { heatmapData[p] = {}; IMPACT_LEVELS.forEach(i => { heatmapData[p][i] = 0; }); });
  risks.filter(r => r.status !== "closed").forEach(r => { if (heatmapData[r.probability]?.[r.impact] !== undefined) heatmapData[r.probability][r.impact]++; });

  const heatColor = (count: number) => {
    if (count === 0) return "bg-muted";
    if (count === 1) return "bg-warning/30";
    if (count === 2) return "bg-warning/60";
    return "bg-destructive/60";
  };

  const expiringContracts = contracts.filter(c => {
    if (!c.end_date || c.status !== "active") return false;
    const days = (new Date(c.end_date).getTime() - Date.now()) / (24 * 60 * 60 * 1000);
    return days <= (c.renewal_alert_days || 30) && days > 0;
  });

  return (
    <div className="animate-fade-in pt-4">

      <Tabs defaultValue="risks">
        <TabsList>
          <TabsTrigger value="risks">Risk Register ({risks.length})</TabsTrigger>
          <TabsTrigger value="heatmap">Risk Heatmap</TabsTrigger>
          <TabsTrigger value="contracts">Contracts ({contracts.length})</TabsTrigger>
        </TabsList>

        {/* RISKS */}
        <TabsContent value="risks" className="mt-4">
          <div className="flex justify-end mb-4">
            <Dialog open={riskOpen} onOpenChange={setRiskOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Risk</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Risk</DialogTitle></DialogHeader>
                <form onSubmit={createRisk} className="space-y-4 pt-2">
                  <div className="space-y-2"><Label>Title *</Label><Input value={riskForm.title} onChange={e => setRiskForm(f => ({ ...f, title: e.target.value }))} required /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Type</Label><Select value={riskForm.risk_type} onValueChange={v => setRiskForm(f => ({ ...f, risk_type: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="technical">Technical</SelectItem><SelectItem value="financial">Financial</SelectItem><SelectItem value="legal">Legal</SelectItem><SelectItem value="operational">Operational</SelectItem><SelectItem value="regulatory">Regulatory</SelectItem><SelectItem value="market">Market</SelectItem></SelectContent></Select></div>
                    <div className="space-y-2"><Label>Project</Label><Select value={riskForm.project_id} onValueChange={v => setRiskForm(f => ({ ...f, project_id: v }))}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Impact</Label><Select value={riskForm.impact} onValueChange={v => setRiskForm(f => ({ ...f, impact: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{IMPACT_LEVELS.map(l => <SelectItem key={l} value={l} className="capitalize">{l}</SelectItem>)}</SelectContent></Select></div>
                    <div className="space-y-2"><Label>Probability</Label><Select value={riskForm.probability} onValueChange={v => setRiskForm(f => ({ ...f, probability: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{PROB_LEVELS.map(l => <SelectItem key={l} value={l} className="capitalize">{l}</SelectItem>)}</SelectContent></Select></div>
                  </div>
                  <div className="space-y-2"><Label>Description</Label><Textarea value={riskForm.description} onChange={e => setRiskForm(f => ({ ...f, description: e.target.value }))} /></div>
                  <div className="space-y-2"><Label>Mitigation Plan</Label><Textarea value={riskForm.mitigation_plan} onChange={e => setRiskForm(f => ({ ...f, mitigation_plan: e.target.value }))} /></div>
                  <div className="space-y-2"><Label>Owner</Label><Input value={riskForm.owner} onChange={e => setRiskForm(f => ({ ...f, owner: e.target.value }))} /></div>
                  <Button type="submit" className="w-full">Add Risk</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          {risks.length === 0 ? <EmptyState icon={AlertTriangle} title="No risks" description="Track and mitigate risks." actionLabel="Add" onAction={() => setRiskOpen(true)} /> : (
            <div className="data-table-wrapper"><Table><TableHeader><TableRow><TableHead>Title</TableHead><TableHead>Type</TableHead><TableHead>Impact</TableHead><TableHead>Probability</TableHead><TableHead>Owner</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>{risks.map(r => (<TableRow key={r.id}><TableCell className="font-medium">{r.title}</TableCell><TableCell><Badge variant="outline" className="capitalize">{r.risk_type}</Badge></TableCell><TableCell><Badge className={IMPACT_COLORS[r.impact] || ""} variant="outline">{r.impact}</Badge></TableCell><TableCell><Badge className={IMPACT_COLORS[r.probability] || ""} variant="outline">{r.probability}</Badge></TableCell><TableCell className="text-sm">{r.owner || "—"}</TableCell><TableCell><Badge variant={r.status === "closed" ? "secondary" : "outline"} className="capitalize">{r.status}</Badge></TableCell></TableRow>))}</TableBody></Table></div>
          )}
        </TabsContent>

        {/* HEATMAP */}
        <TabsContent value="heatmap" className="mt-4">
          <Card><CardHeader><CardTitle className="text-base">Risk Heatmap</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-5 gap-1 max-w-md">
                <div />{IMPACT_LEVELS.map(i => <div key={i} className="text-center text-xs font-medium text-muted-foreground capitalize py-1">{i}</div>)}
                {[...PROB_LEVELS].reverse().map(p => (
                  <>
                    <div key={`label-${p}`} className="text-xs font-medium text-muted-foreground capitalize flex items-center justify-end pr-2">{p}</div>
                    {IMPACT_LEVELS.map(i => (
                      <div key={`${p}-${i}`} className={`${heatColor(heatmapData[p][i])} rounded h-12 flex items-center justify-center text-sm font-bold`}>
                        {heatmapData[p][i] || ""}
                      </div>
                    ))}
                  </>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                <span>Probability →</span><span className="ml-auto">Impact →</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* CONTRACTS */}
        <TabsContent value="contracts" className="mt-4">
          {expiringContracts.length > 0 && (
            <div className="flex items-center gap-2 p-3 mb-4 rounded-lg bg-warning/10 border border-warning/20 text-sm text-warning">
              <AlertTriangle className="h-4 w-4 shrink-0" /> {expiringContracts.length} contract(s) expiring soon.
            </div>
          )}
          <div className="flex justify-end mb-4">
            <Dialog open={contractOpen} onOpenChange={setContractOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Contract</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Contract</DialogTitle></DialogHeader>
                <form onSubmit={createContract} className="space-y-4 pt-2">
                  <div className="space-y-2"><Label>Title *</Label><Input value={contractForm.title} onChange={e => setContractForm(f => ({ ...f, title: e.target.value }))} required /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Contract Party *</Label><Input value={contractForm.contract_party} onChange={e => setContractForm(f => ({ ...f, contract_party: e.target.value }))} required /></div>
                    <div className="space-y-2"><Label>Type</Label><Select value={contractForm.contract_type} onValueChange={v => setContractForm(f => ({ ...f, contract_type: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="vendor">Vendor</SelectItem><SelectItem value="lease">Lease</SelectItem><SelectItem value="nda">NDA</SelectItem><SelectItem value="employment">Employment</SelectItem><SelectItem value="service">Service</SelectItem><SelectItem value="license">License</SelectItem><SelectItem value="partnership">Partnership</SelectItem><SelectItem value="other">Other</SelectItem></SelectContent></Select></div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2"><Label>Start Date</Label><Input type="date" value={contractForm.start_date} onChange={e => setContractForm(f => ({ ...f, start_date: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>End Date</Label><Input type="date" value={contractForm.end_date} onChange={e => setContractForm(f => ({ ...f, end_date: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Value (₹)</Label><Input type="number" value={contractForm.value} onChange={e => setContractForm(f => ({ ...f, value: e.target.value }))} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Renewal Alert (days)</Label><Input type="number" value={contractForm.renewal_alert_days} onChange={e => setContractForm(f => ({ ...f, renewal_alert_days: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Project</Label><Select value={contractForm.project_id} onValueChange={v => setContractForm(f => ({ ...f, project_id: v }))}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></div>
                  </div>
                  <div className="space-y-2"><Label>Notes</Label><Textarea value={contractForm.notes} onChange={e => setContractForm(f => ({ ...f, notes: e.target.value }))} /></div>
                  <Button type="submit" className="w-full">Add Contract</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          {contracts.length === 0 ? <EmptyState icon={FileText} title="No contracts" description="Track contracts & liabilities." actionLabel="Add" onAction={() => setContractOpen(true)} /> : (
            <div className="data-table-wrapper"><Table><TableHeader><TableRow><TableHead>Title</TableHead><TableHead>Party</TableHead><TableHead>Type</TableHead><TableHead>Start</TableHead><TableHead>End</TableHead><TableHead className="text-right">Value</TableHead><TableHead className="text-right">Spent</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>{contracts.map(c => {
                const isExpiring = c.end_date && c.status === "active" && (new Date(c.end_date).getTime() - Date.now()) / (24*60*60*1000) <= (c.renewal_alert_days || 30) && (new Date(c.end_date).getTime() - Date.now()) > 0;
                // Calculate actual spend from expenses linked to same vendor/party — approximate using contract value for display
                const contractValue = Number(c.value) || 0;
                return (
                  <TableRow key={c.id} className={isExpiring ? "bg-warning/5" : ""}>
                    <TableCell className="font-medium">{c.title}</TableCell>
                    <TableCell>{c.contract_party}</TableCell>
                    <TableCell><Badge variant="outline" className="capitalize">{c.contract_type}</Badge></TableCell>
                    <TableCell>{c.start_date || "—"}</TableCell>
                    <TableCell>{c.end_date || "—"}{isExpiring && <Badge className="ml-2 bg-warning/20 text-warning border-warning/30 text-[10px]">Expiring</Badge>}</TableCell>
                    <TableCell className="text-right font-mono">{fmt(contractValue)}</TableCell>
                    <TableCell className="text-right">
                      {contractValue > 0 && (
                        <span className="text-xs text-muted-foreground">
                          Track in expenses
                        </span>
                      )}
                    </TableCell>
                    <TableCell><Badge variant={c.status === "active" ? "default" : "secondary"} className="capitalize">{c.status}</Badge></TableCell>
                  </TableRow>
                );
              })}</TableBody></Table></div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
