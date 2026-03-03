import { useEffect, useState, useCallback } from "react";
import { untypedFrom } from "@/lib/supabase-untyped";
import { trackActivity } from "@/lib/activity-tracker";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Wallet } from "lucide-react";
import type { Reimbursement, ProjectSummary } from "@/types/domain";

const EXPENSE_TYPES = ["travel", "phone_internet", "petty_cash", "office_supplies", "meals", "software", "equipment", "communication", "other"];
const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

interface EmployeeOption {
  id: string;
  name: string;
}

interface Props {
  companyId?: string;
  userId?: string;
  employees: EmployeeOption[];
  projects: ProjectSummary[];
  onRefresh: () => void;
}

export default function ReimbursementsInline({ companyId, userId, employees, projects, onRefresh }: Props) {
  const { toast } = useToast();
  const [items, setItems] = useState<Reimbursement[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    paid_by_name: "", expense_date: new Date().toISOString().split("T")[0],
    amount: "", expense_type: "travel", description: "", project_id: "",
  });

  const load = useCallback(async () => {
    if (!companyId) return;
    const { data } = await untypedFrom("reimbursements").select("*").eq("company_id", companyId).order("created_at", { ascending: false });
    setItems((data ?? []) as Reimbursement[]);
  }, [companyId]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId || !userId) return;
    const { error } = await untypedFrom("reimbursements").insert({
      company_id: companyId,
      paid_by_name: form.paid_by_name,
      paid_by_user_id: userId,
      expense_date: form.expense_date,
      amount: Number(form.amount),
      expense_type: form.expense_type,
      description: form.description || null,
      project_id: form.project_id || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    await trackActivity({ companyId, action: "created", entityType: "reimbursement", entityLabel: `₹${form.amount} - ${form.paid_by_name}` });
    toast({ title: "Reimbursement recorded" });
    setForm({ paid_by_name: "", expense_date: new Date().toISOString().split("T")[0], amount: "", expense_type: "travel", description: "", project_id: "" });
    setAddOpen(false);
    load();
    onRefresh();
  };

  const updateStatus = async (id: string, status: string) => {
    const update: Record<string, string> = { status };
    if (status === "reimbursed") update.reimbursed_date = new Date().toISOString().split("T")[0];
    await untypedFrom("reimbursements").update(update).eq("id", id);
    toast({ title: `Status updated to ${status}` });
    load();
  };

  const statusBadge = (s: string) => {
    const v: Record<string, "default" | "secondary" | "outline"> = { pending: "secondary", approved: "default", reimbursed: "outline" };
    return <Badge variant={v[s] || "outline"} className="capitalize">{s}</Badge>;
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-sm text-muted-foreground">
            {items.length} claim(s) · Pending: {fmt(items.filter(i => i.status === "pending").reduce((s, i) => s + Number(i.amount), 0))}
          </p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Claim</Button></DialogTrigger>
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
                    <SelectContent>
                      {EXPENSE_TYPES.map(t => <SelectItem key={t} value={t} className="capitalize">{t.replace(/_/g, " ")}</SelectItem>)}
                    </SelectContent>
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
      </div>

      {items.length === 0 ? (
        <EmptyState icon={Wallet} title="No reimbursements" description="Record travel, phone/internet, or petty cash claims." actionLabel="Add Claim" onAction={() => setAddOpen(true)} />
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
                  <TableCell><Badge variant="outline" className="capitalize text-xs">{(r.expense_type || "other").replace(/_/g, " ")}</Badge></TableCell>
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
