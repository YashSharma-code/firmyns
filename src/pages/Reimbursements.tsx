import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import { trackActivity } from "@/lib/activity-tracker";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import StatCard from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Wallet, IndianRupee, Clock, CheckCircle2 } from "lucide-react";
import type { Reimbursement } from "@/types/domain";

const EXPENSE_TYPES = ["travel", "office_supplies", "meals", "software", "equipment", "communication", "other"];

export default function Reimbursements() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<Reimbursement[]>([]);
  const [employees, setEmployees] = useState<{ id: string; name: string }[]>([]);
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    paid_by_name: "", expense_date: new Date().toISOString().split("T")[0],
    amount: "", expense_type: "other", description: "", project_id: "",
  });

  const load = useCallback(async () => {
    if (!company) return;
    const [{ data: r }, { data: e }, { data: p }] = await Promise.all([
      (supabase as unknown as { from: (t: string) => any }).from("reimbursements").select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("employees").select("id, name").eq("company_id", company.id).eq("status", "active"),
      supabase.from("projects").select("id, name").eq("company_id", company.id),
    ]);
    setItems((r ?? []) as Reimbursement[]);
    setEmployees(e ?? []);
    setProjects(p ?? []);
  }, [company]);

  useEffect(() => { load(); }, [load]);
  useRefetchOnFocus(load);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company || !user) return;
    const { error } = await (supabase as unknown as { from: (t: string) => any }).from("reimbursements").insert({
      company_id: company.id,
      paid_by_name: form.paid_by_name,
      paid_by_user_id: user.id,
      expense_date: form.expense_date,
      amount: Number(form.amount),
      expense_type: form.expense_type,
      description: form.description || null,
      project_id: form.project_id || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    await trackActivity({ companyId: company.id, action: "created", entityType: "reimbursement", entityLabel: `₹${form.amount} - ${form.paid_by_name}` });
    toast({ title: "Reimbursement recorded" });
    setForm({ paid_by_name: "", expense_date: new Date().toISOString().split("T")[0], amount: "", expense_type: "other", description: "", project_id: "" });
    setAddOpen(false);
    load();
  };

  const updateStatus = async (id: string, status: string) => {
    const update: Record<string, string> = { status };
    if (status === "reimbursed") update.reimbursed_date = new Date().toISOString().split("T")[0];
    await (supabase as unknown as { from: (t: string) => any }).from("reimbursements").update(update).eq("id", id);
    toast({ title: `Status updated to ${status}` });
    load();
  };

  const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
  const pending = items.filter(i => i.status === "pending");
  const approved = items.filter(i => i.status === "approved");
  const totalPending = pending.reduce((s, i) => s + Number(i.amount), 0);
  const totalApproved = approved.reduce((s, i) => s + Number(i.amount), 0);

  const statusBadge = (s: string) => {
    const v: Record<string, "default" | "secondary" | "destructive" | "outline"> = { pending: "secondary", approved: "default", reimbursed: "outline" };
    return <Badge variant={v[s] || "outline"} className="capitalize">{s}</Badge>;
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Reimbursements"
        description="Track personal expenses paid by founders and employees"
        actions={
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Reimbursement</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Record Reimbursement</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4 pt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Paid By *</Label>
                    <Select value={form.paid_by_name} onValueChange={v => setForm(f => ({ ...f, paid_by_name: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select person" /></SelectTrigger>
                      <SelectContent>
                        {employees.map(e => <SelectItem key={e.id} value={e.name}>{e.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2"><Label>Date *</Label><Input type="date" value={form.expense_date} onChange={e => setForm(f => ({ ...f, expense_date: e.target.value }))} required /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>Amount (₹) *</Label><Input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required /></div>
                  <div className="space-y-2">
                    <Label>Type</Label>
                    <Select value={form.expense_type} onValueChange={v => setForm(f => ({ ...f, expense_type: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{EXPENSE_TYPES.map(t => <SelectItem key={t} value={t} className="capitalize">{t.replace("_", " ")}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Project</Label>
                  <Select value={form.project_id || "none"} onValueChange={v => setForm(f => ({ ...f, project_id: v === "none" ? "" : v }))}>
                    <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Description</Label><Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} /></div>
                <Button type="submit" className="w-full" disabled={!form.paid_by_name || !form.amount}>Submit</Button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="grid gap-4 sm:grid-cols-4 mb-6">
        <StatCard title="Total Claims" value={String(items.length)} icon={Wallet} />
        <StatCard title="Pending" value={fmt(totalPending)} subtitle={`${pending.length} claims`} icon={Clock} />
        <StatCard title="Approved (Unpaid)" value={fmt(totalApproved)} subtitle={`${approved.length} claims`} icon={IndianRupee} />
        <StatCard title="Reimbursed" value={String(items.filter(i => i.status === "reimbursed").length)} icon={CheckCircle2} />
      </div>

      {items.length === 0 ? (
        <EmptyState icon={Wallet} title="No reimbursements" description="Record personal expenses for reimbursement." actionLabel="Add Reimbursement" onAction={() => setAddOpen(true)} />
      ) : (
        <div className="data-table-wrapper">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Paid By</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map(r => (
                <TableRow key={r.id}>
                  <TableCell className="text-sm">{r.expense_date}</TableCell>
                  <TableCell className="font-medium text-foreground">{r.paid_by_name}</TableCell>
                  <TableCell><Badge variant="outline" className="capitalize text-xs">{(r.expense_type || "other").replace("_", " ")}</Badge></TableCell>
                  <TableCell className="text-sm text-muted-foreground truncate max-w-xs">{r.description || "—"}</TableCell>
                  <TableCell className="text-right font-mono">{fmt(Number(r.amount))}</TableCell>
                  <TableCell>{statusBadge(r.status)}</TableCell>
                  <TableCell>
                    {r.status === "pending" && (
                      <Button size="sm" variant="outline" onClick={() => updateStatus(r.id, "approved")}>Approve</Button>
                    )}
                    {r.status === "approved" && (
                      <Button size="sm" variant="outline" onClick={() => updateStatus(r.id, "reimbursed")}>Mark Paid</Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
