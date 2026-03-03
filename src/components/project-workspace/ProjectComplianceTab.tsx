import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import StatCard from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmptyState from "@/components/shared/EmptyState";
import { Plus, Shield, CheckCircle2, FileText, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Props { projectId: string; }

const csrTemplates = [
  { category: "CSR", name: "Progress Report with Photos", frequency: "quarterly" },
  { category: "CSR", name: "Utilization Report Submission", frequency: "quarterly" },
  { category: "CSR", name: "UC/SOE Submission", frequency: "annual" },
  { category: "CSR", name: "Tranche Release Prerequisites", frequency: "custom" },
  { category: "GST", name: "GSTR-1 Filing", frequency: "monthly" },
  { category: "TDS", name: "TDS Payment", frequency: "monthly" },
];

const complianceExplanations: Record<string, Record<string, string>> = {
  CSR: {
    "Progress Report with Photos": "As a CSR-funded project, you must submit progress reports with photos to demonstrate project outcomes to the funding agency.",
    "Utilization Report Submission": "The funding agency requires a quarterly utilization report showing how grant funds were spent against approved budget heads.",
    "UC/SOE Submission": "Annual Utilization Certificate and Statement of Expenditure are mandatory for releasing subsequent tranches and closing the grant cycle.",
    "Tranche Release Prerequisites": "Before the next tranche can be released, you must fulfill specific conditions set by the funding agency — typically evidence of progress and expenditure.",
  },
  GST: {
    "GSTR-1 Filing": "Monthly outward supplies return — required for all GST-registered entities to report sales and output tax.",
    "GSTR-3B Filing": "Monthly summary return with tax payment — failure to file attracts interest at 18% p.a. and late fees.",
  },
  TDS: {
    "TDS Payment": "Tax deducted at source must be deposited to the government by the 7th of the following month. Late payment attracts 1.5% monthly interest.",
  },
};

export default function ProjectComplianceTab({ projectId }: Props) {
  const { company } = useCompany();
  const { toast } = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ category: "CSR", name: "", frequency: "quarterly", due_date: "", notes: "" });

  const fetchData = async () => {
    if (!company) return;
    const { data } = await supabase.from("compliance_items").select("*").eq("project_id", projectId).eq("company_id", company.id).order("due_date", { ascending: true });
    setItems(data ?? []);
  };

  useEffect(() => { fetchData(); }, [company, projectId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("compliance_items").insert({
      company_id: company.id, project_id: projectId,
      category: form.category, name: form.name,
      frequency: form.frequency || null, due_date: form.due_date,
      notes: form.notes || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Compliance item added" });
    setForm({ category: "CSR", name: "", frequency: "quarterly", due_date: "", notes: "" });
    setOpen(false);
    fetchData();
  };

  const seedCSRTemplates = async () => {
    if (!company) return;
    const today = new Date();
    const records = csrTemplates.map(t => ({
      company_id: company.id, project_id: projectId,
      category: t.category, name: t.name, frequency: t.frequency,
      due_date: new Date(today.getFullYear(), today.getMonth() + 1, 15).toISOString().split("T")[0],
    }));
    await supabase.from("compliance_items").insert(records);
    toast({ title: "CSR compliance templates added" });
    fetchData();
  };

  const markComplete = async (id: string) => {
    await supabase.from("compliance_items").update({ status: "completed" }).eq("id", id);
    await supabase.from("compliance_completions").insert({ company_id: company!.id, compliance_item_id: id });
    toast({ title: "Marked as completed" });
    fetchData();
  };

  const getExplanation = (category: string, name: string): string | null => {
    return complianceExplanations[category]?.[name] || null;
  };

  const today = new Date().toISOString().split("T")[0];
  const overdue = items.filter(i => i.due_date < today && i.status !== "completed");
  const upcoming = items.filter(i => i.due_date >= today && i.status !== "completed");
  const completed = items.filter(i => i.status === "completed");

  const cats = items.reduce((a, i) => { a[i.category] = (a[i.category] || 0) + 1; return a; }, {} as Record<string, number>);

  return (
    <div className="space-y-4 pt-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {["GST", "MCA", "TDS", "PAYROLL", "CSR"].map(c => (
          <StatCard key={c} title={c} value={String(cats[c] || 0)} icon={Shield} />
        ))}
      </div>

      <div className="flex justify-end gap-2">
        {items.length === 0 && <Button variant="outline" size="sm" onClick={seedCSRTemplates}><FileText className="mr-1.5 h-4 w-4" /> Load CSR Templates</Button>}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Item</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Compliance Item</DialogTitle></DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["GST", "MCA", "TDS", "PAYROLL", "CSR", "OTHER"].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Frequency</Label>
                  <Select value={form.frequency} onValueChange={v => setForm(f => ({ ...f, frequency: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["monthly", "quarterly", "annual", "custom"].map(f => <SelectItem key={f} value={f} className="capitalize">{f}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2"><Label>Name</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required /></div>
              <div className="space-y-2"><Label>Due Date</Label><Input type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} required /></div>
              <div className="space-y-2"><Label>Notes</Label><Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
              <Button type="submit" className="w-full">Add Item</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="upcoming">
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
          <TabsTrigger value="overdue">Overdue ({overdue.length}){overdue.length > 0 && <span className="ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground text-xs">{overdue.length}</span>}</TabsTrigger>
          <TabsTrigger value="completed">Completed ({completed.length})</TabsTrigger>
        </TabsList>
        {[
          { key: "upcoming", data: upcoming, msg: "No upcoming items." },
          { key: "overdue", data: overdue, msg: "No overdue items!" },
          { key: "completed", data: completed, msg: "Nothing completed yet." },
        ].map(tab => (
          <TabsContent key={tab.key} value={tab.key} className="mt-4">
            {tab.data.length === 0 ? <EmptyState icon={Shield} title={tab.msg} description="" /> : (
              <div className="space-y-2">
                {tab.data.map(i => {
                  const explanation = getExplanation(i.category, i.name);
                  return (
                    <Card key={i.id} className={i.due_date < today && i.status !== "completed" ? "border-destructive/30" : ""}>
                      <CardContent className="py-3 px-4">
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge variant="outline">{i.category}</Badge>
                              <span className="font-medium text-sm">{i.name}</span>
                              <Badge variant={i.due_date < today && i.status !== "completed" ? "destructive" : i.status === "completed" ? "default" : "secondary"} className="capitalize text-xs">
                                {i.due_date < today && i.status !== "completed" ? "overdue" : i.status}
                              </Badge>
                              <span className="text-xs text-muted-foreground capitalize">{i.frequency || "—"}</span>
                              <span className="text-xs text-muted-foreground">Due: {i.due_date}</span>
                            </div>
                            {explanation && (
                              <p className="text-xs text-muted-foreground mt-1.5 flex items-start gap-1">
                                <Info className="h-3 w-3 mt-0.5 shrink-0 text-primary" />
                                {explanation}
                              </p>
                            )}
                          </div>
                          {tab.key !== "completed" && (
                            <Button variant="ghost" size="sm" className="shrink-0 ml-2" onClick={() => markComplete(i.id)}>
                              <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Complete
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
