import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAIInsight } from "@/hooks/use-ai-insight";
import ActionPageHint from "@/components/shared/ActionPageHint";
import RequiredFieldLabel from "@/components/shared/RequiredFieldLabel";
import StatCard from "@/components/shared/StatCard";
import EmptyState from "@/components/shared/EmptyState";
import ResponsiveTable from "@/components/shared/ResponsiveTable";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import ComplianceExport from "@/components/compliance/ComplianceExport";
import AIInsightPanel from "@/components/shared/AIInsightPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Shield, Plus, AlertTriangle, CheckCircle2, FileText, Clock, MapPin, Filter, Brain } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ComplianceItem {
  id: string;
  category: string;
  name: string;
  frequency: string | null;
  due_date: string;
  status: string;
  notes: string | null;
  location_id: string | null;
  gstin: string | null;
  location_name: string | null;
}

const GST_TEMPLATES = [
  { name: "GSTR-1 Filing", frequency: "monthly" },
  { name: "GSTR-3B Filing", frequency: "monthly" },
  { name: "GSTR-9 Annual Return", frequency: "annual" },
];

const COMPANY_TEMPLATES = [
  { category: "MCA", name: "AOC-4 (Financial Statements)", frequency: "annual" },
  { category: "MCA", name: "MGT-7 (Annual Return)", frequency: "annual" },
  { category: "MCA", name: "ADT-1 (Auditor Appointment)", frequency: "annual" },
  { category: "MCA", name: "DIR-3 KYC", frequency: "annual" },
  { category: "MCA", name: "Board Meeting (Min 4/year)", frequency: "quarterly" },
  { category: "MCA", name: "Annual General Meeting", frequency: "annual" },
  { category: "TDS", name: "TDS Payment", frequency: "monthly" },
  { category: "TDS", name: "TDS Quarterly Return (24Q/26Q)", frequency: "quarterly" },
  { category: "TDS", name: "ITR Filing", frequency: "annual" },
  { category: "TDS", name: "Advance Tax", frequency: "quarterly" },
  { category: "PAYROLL", name: "PF Payment", frequency: "monthly" },
  { category: "PAYROLL", name: "ESI Payment", frequency: "monthly" },
  { category: "PAYROLL", name: "Professional Tax", frequency: "monthly" },
];

export default function Compliance() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [items, setItems] = useState<ComplianceItem[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [filterLocation, setFilterLocation] = useState("all");
  const [filterGstin, setFilterGstin] = useState("all");
  const [form, setForm] = useState({ category: "GST", name: "", frequency: "monthly", due_date: "", notes: "", location_id: "", gstin: "" });

  // AI features
  const complianceRisk = useAIInsight({ mode: "compliance_risk" });
  const regulatoryAlerts = useAIInsight({ mode: "regulatory_alerts" });
  const documentExpiry = useAIInsight({ mode: "document_expiry" });

  const fetchData = async () => {
    if (!company) return;
    const [itemsRes, locRes] = await Promise.all([
      supabase.from("compliance_items").select("*").eq("company_id", company.id).order("due_date", { ascending: true }),
      supabase.from("business_locations").select("*").eq("company_id", company.id).eq("is_active", true),
    ]);
    setItems((itemsRes.data ?? []) as ComplianceItem[]);
    setLocations(locRes.data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [company]);

  const gstLocations = locations.filter(l => l.gstin);
  const uniqueGstins = [...new Set(items.map(i => i.gstin).filter(Boolean))];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const loc = locations.find(l => l.id === form.location_id);
    const { error } = await supabase.from("compliance_items").insert({
      company_id: company.id,
      category: form.category,
      name: form.name,
      frequency: form.frequency || null,
      due_date: form.due_date,
      notes: form.notes || null,
      location_id: form.location_id || null,
      gstin: form.gstin || loc?.gstin || null,
      location_name: loc?.location_name || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Compliance item added" });
    setForm({ category: "GST", name: "", frequency: "monthly", due_date: "", notes: "", location_id: "", gstin: "" });
    setOpen(false);
    fetchData();
  };

  const handleSeedAll = async () => {
    if (!company) return;
    const today = new Date();
    const records: Array<{ company_id: string; category: string; name: string; frequency: string; due_date: string; location_id?: string; gstin?: string | null; location_name?: string }> = [];

    // Company-level compliances
    COMPANY_TEMPLATES.forEach(t => {
      const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, t.frequency === "monthly" ? 15 : t.frequency === "quarterly" ? 30 : 0);
      if (t.frequency === "annual") nextMonth.setMonth(8);
      records.push({
        company_id: company.id, category: t.category, name: t.name,
        frequency: t.frequency, due_date: nextMonth.toISOString().split("T")[0],
      });
    });

    // GST per location
    gstLocations.forEach(loc => {
      GST_TEMPLATES.forEach(t => {
        const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, t.frequency === "monthly" ? 15 : 0);
        if (t.frequency === "annual") nextMonth.setMonth(11);
        records.push({
          company_id: company.id, category: "GST",
          name: `${t.name} — ${loc.location_name}`,
          frequency: t.frequency,
          due_date: nextMonth.toISOString().split("T")[0],
          location_id: loc.id,
          gstin: loc.gstin,
          location_name: loc.location_name,
        });
      });
    });

    if (records.length === 0) {
      toast({ title: "No templates to add", description: "Add business locations with GST registrations first.", variant: "destructive" });
      return;
    }
    const { error } = await supabase.from("compliance_items").insert(records);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: `${records.length} compliance items generated` });
    fetchData();
  };

  const markComplete = async (id: string) => {
    await supabase.from("compliance_items").update({ status: "completed" }).eq("id", id);
    await supabase.from("compliance_completions").insert({ company_id: company!.id, compliance_item_id: id });
    toast({ title: "Marked as completed" });
    fetchData();
  };

  // Filtering
  let filtered = items;
  if (filterLocation !== "all") {
    filtered = filtered.filter(i => filterLocation === "company" ? !i.location_id : i.location_id === filterLocation);
  }
  if (filterGstin !== "all") {
    filtered = filtered.filter(i => i.gstin === filterGstin);
  }

  const today = new Date().toISOString().split("T")[0];
  const overdue = filtered.filter(i => i.due_date < today && i.status !== "completed");
  const upcoming = filtered.filter(i => i.due_date >= today && i.status !== "completed");
  const completed = filtered.filter(i => i.status === "completed");

  const categoryCounts = filtered.reduce((acc, i) => {
    acc[i.category] = (acc[i.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const dueSoonColor = (dueDate: string) => {
    const diff = Math.ceil((new Date(dueDate).getTime() - Date.now()) / 86400000);
    if (diff < 0) return "text-destructive";
    if (diff <= 7) return "text-[hsl(var(--warning))]";
    return "";
  };

  const statusBadge = (item: ComplianceItem) => {
    if (item.status === "completed") return <Badge variant="default">Completed</Badge>;
    if (item.due_date < today) return <Badge variant="destructive">Overdue</Badge>;
    const diff = Math.ceil((new Date(item.due_date).getTime() - Date.now()) / 86400000);
    if (diff <= 7) return <Badge className="bg-[hsl(var(--warning))] text-[hsl(var(--warning-foreground))]">Due Soon</Badge>;
    return <Badge variant="secondary">Upcoming</Badge>;
  };

  if (loading) return <PageSkeleton />;

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-end gap-2 mb-4">
        <ComplianceExport items={filtered} companyName={company?.name || "Company"} />
        {items.length === 0 && (
          <Button variant="outline" size="sm" onClick={handleSeedAll}>
            <FileText className="mr-1.5 h-4 w-4" /> Generate All Compliances
          </Button>
        )}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Item</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Compliance Item</DialogTitle></DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GST">GST</SelectItem>
                      <SelectItem value="MCA">MCA/ROC</SelectItem>
                      <SelectItem value="TDS">TDS/IT</SelectItem>
                      <SelectItem value="PAYROLL">Payroll (PF/ESI/PT)</SelectItem>
                      <SelectItem value="LICENSE">License/Cert</SelectItem>
                      <SelectItem value="OTHER">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Frequency</Label>
                  <Select value={form.frequency} onValueChange={v => setForm(f => ({ ...f, frequency: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="quarterly">Quarterly</SelectItem>
                      <SelectItem value="annual">Annual</SelectItem>
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Location (optional)</Label>
                 <Select value={form.location_id || "none"} onValueChange={v => {
                   const loc = locations.find(l => l.id === v);
                   setForm(f => ({ ...f, location_id: v === "none" ? "" : v, gstin: loc?.gstin || "" }));
                 }}>
                  <SelectTrigger><SelectValue placeholder="Company-wide" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Company-wide</SelectItem>
                    {locations.map(l => <SelectItem key={l.id} value={l.id}>{l.location_name}{l.gstin ? ` (${l.gstin})` : ""}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Name</Label>
                <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="e.g. GSTR-1 Filing" />
              </div>
              <div className="space-y-2">
                <Label>Due Date</Label>
                <Input type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
              <Button type="submit" className="w-full">Add Item</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <ActionPageHint />

      {/* Filters */}
      <Card className="mb-4">
        <CardContent className="py-3 flex flex-wrap items-center gap-3">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <div className="flex items-center gap-2">
            <Label className="text-xs text-muted-foreground">View by:</Label>
            <Select value={filterLocation} onValueChange={setFilterLocation}>
              <SelectTrigger className="h-8 w-44 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="company">Company Level Only</SelectItem>
                {locations.map(l => <SelectItem key={l.id} value={l.id}>{l.location_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {uniqueGstins.length > 0 && (
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground">GSTIN:</Label>
              <Select value={filterGstin} onValueChange={setFilterGstin}>
                <SelectTrigger className="h-8 w-48 text-xs font-mono"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All GSTINs</SelectItem>
                  {uniqueGstins.map(g => <SelectItem key={g!} value={g!}>{g}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-6">
        <StatCard title="GST Filings" value={String(categoryCounts["GST"] || 0)} icon={Shield} />
        <StatCard title="MCA/ROC" value={String(categoryCounts["MCA"] || 0)} icon={FileText} />
        <StatCard title="TDS/IT" value={String(categoryCounts["TDS"] || 0)} icon={Calendar} />
        <StatCard title="Payroll" value={String(categoryCounts["PAYROLL"] || 0)} icon={Clock} />
        <StatCard title="Total Tracked" value={String(filtered.length)} icon={CheckCircle2} />
      </div>

      {/* AI Panels */}
      <div className="grid gap-4 lg:grid-cols-3 mb-6">
        <AIInsightPanel title="Compliance Risk Scores" loading={complianceRisk.loading} error={complianceRisk.error} onRun={() => complianceRisk.run()} compact>
          {complianceRisk.data?.summary && <p className="text-xs text-foreground mb-2">{complianceRisk.data.summary}</p>}
          {(complianceRisk.data?.scored_items ?? []).slice(0, 5).map((item: any, i: number) => (
            <div key={i} className="flex items-center justify-between text-xs py-1 border-b border-border/50 last:border-0">
              <span className="truncate flex-1">{item.name}</span>
              <Badge variant={item.risk_score > 70 ? "destructive" : item.risk_score > 40 ? "secondary" : "outline"} className="text-[9px] ml-2">{item.risk_score}/100</Badge>
            </div>
          ))}
          {!complianceRisk.data && !complianceRisk.loading && (
            <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => complianceRisk.run()}><Brain className="h-3 w-3 mr-1" /> Score risks</Button>
          )}
        </AIInsightPanel>
        <AIInsightPanel title="Regulatory Alerts" loading={regulatoryAlerts.loading} error={regulatoryAlerts.error} onRun={() => regulatoryAlerts.run()} compact>
          {(regulatoryAlerts.data?.alerts ?? []).slice(0, 4).map((a: any, i: number) => (
            <div key={i} className={`rounded-md border p-2 text-xs mb-1 ${a.impact === "high" ? "border-destructive/20 bg-destructive/5" : "border-border"}`}>
              <p className="font-medium">{a.regulation}</p>
              <p className="text-muted-foreground">{a.summary}</p>
            </div>
          ))}
          {!regulatoryAlerts.data && !regulatoryAlerts.loading && (
            <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => regulatoryAlerts.run()}><Brain className="h-3 w-3 mr-1" /> Check alerts</Button>
          )}
        </AIInsightPanel>
        <AIInsightPanel title="Missing Documents" loading={documentExpiry.loading} error={documentExpiry.error} onRun={() => documentExpiry.run()} compact>
          {(documentExpiry.data?.missing_documents ?? []).slice(0, 4).map((d: any, i: number) => (
            <div key={i} className="text-xs py-1 border-b border-border/50 last:border-0">
              <p className="font-medium">{d.document_type}</p>
              <p className="text-muted-foreground">{d.why_needed}</p>
            </div>
          ))}
          {!documentExpiry.data && !documentExpiry.loading && (
            <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => documentExpiry.run()}><Brain className="h-3 w-3 mr-1" /> Predict gaps</Button>
          )}
        </AIInsightPanel>
      </div>

      <Tabs defaultValue="upcoming">
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
          <TabsTrigger value="overdue">
            Overdue ({overdue.length})
            {overdue.length > 0 && <span className="ml-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground text-xs">{overdue.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="completed">Completed ({completed.length})</TabsTrigger>
        </TabsList>

        {[
          { key: "upcoming", data: upcoming, emptyMsg: "No upcoming compliance deadlines." },
          { key: "overdue", data: overdue, emptyMsg: "No overdue items. Great job!" },
          { key: "completed", data: completed, emptyMsg: "No completed items yet." },
        ].map(tab => (
          <TabsContent key={tab.key} value={tab.key} className="mt-4">
            {tab.data.length === 0 ? (
              <EmptyState icon={Shield} title={tab.emptyMsg} description="" />
            ) : (
              <ResponsiveTable>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Category</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Location / GSTIN</TableHead>
                      <TableHead>Frequency</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Status</TableHead>
                      {tab.key !== "completed" && <TableHead>Action</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tab.data.map(item => (
                      <TableRow key={item.id}>
                        <TableCell><Badge variant="outline">{item.category}</Badge></TableCell>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell>
                          {item.location_name ? (
                            <div className="text-xs">
                              <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{item.location_name}</span>
                              {item.gstin && <span className="font-mono text-muted-foreground">{item.gstin}</span>}
                            </div>
                          ) : <span className="text-xs text-muted-foreground">Company-wide</span>}
                        </TableCell>
                        <TableCell className="capitalize text-sm">{item.frequency || "—"}</TableCell>
                        <TableCell className={`text-sm ${dueSoonColor(item.due_date)}`}>{item.due_date}</TableCell>
                        <TableCell>{statusBadge(item)}</TableCell>
                        {tab.key !== "completed" && (
                          <TableCell>
                            <Button variant="ghost" size="sm" onClick={() => markComplete(item.id)}>
                              <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Complete
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ResponsiveTable>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
