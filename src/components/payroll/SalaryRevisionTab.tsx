import { useState, useEffect } from "react";
import { untypedFrom } from "@/lib/supabase-untyped";
import { useCompany } from "@/lib/company-context";
import { useToast } from "@/hooks/use-toast";
import type { Employee } from "@/types/domain";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import EmptyState from "@/components/shared/EmptyState";
import { TrendingUp, Plus, CheckCircle2 } from "lucide-react";

interface Revision {
  id: string;
  employee_id: string;
  previous_salary: number;
  new_salary: number;
  effective_date: string;
  reason: string | null;
  is_applied: boolean;
  created_at: string;
}

interface Props {
  employees: Employee[];
  onRefresh: () => void;
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function SalaryRevisionTab({ employees, onRefresh }: Props) {
  const { company } = useCompany();
  const { toast } = useToast();
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ employee_id: "", new_salary: "", effective_date: "", reason: "" });

  const fetchRevisions = async () => {
    if (!company) return;
    const { data } = await untypedFrom("salary_revisions")
      .select("*")
      .eq("company_id", company.id)
      .order("created_at", { ascending: false });
    setRevisions((data as Revision[]) ?? []);
  };

  useEffect(() => { fetchRevisions(); }, [company]);

  const selectedEmp = employees.find(e => e.id === form.employee_id);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company || !selectedEmp) return;

    const newSalary = Number(form.new_salary);
    const newBasic = Math.round(newSalary * 0.5);
    const newHra = Math.round(newSalary * 0.2);
    const newSpecial = newSalary - newBasic - newHra;

    const { error } = await untypedFrom("salary_revisions").insert({
      company_id: company.id,
      employee_id: form.employee_id,
      previous_salary: selectedEmp.monthly_salary,
      new_salary: newSalary,
      previous_basic: selectedEmp.basic_salary,
      new_basic: newBasic,
      previous_hra: selectedEmp.hra,
      new_hra: newHra,
      previous_special_allowance: selectedEmp.special_allowance,
      new_special_allowance: newSpecial,
      effective_date: form.effective_date,
      reason: form.reason || null,
    });

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Salary revision scheduled" });
    setForm({ employee_id: "", new_salary: "", effective_date: "", reason: "" });
    setOpen(false);
    fetchRevisions();
  };

  const applyNow = async (rev: Revision) => {
    const emp = employees.find(e => e.id === rev.employee_id);
    if (!emp) return;

    const newBasic = Math.round(rev.new_salary * 0.5);
    const newHra = Math.round(rev.new_salary * 0.2);
    const newSpecial = rev.new_salary - newBasic - newHra;

    const { error: empErr } = await untypedFrom("employees").update({
      monthly_salary: rev.new_salary,
      basic_salary: newBasic,
      hra: newHra,
      special_allowance: newSpecial,
    }).eq("id", rev.employee_id) as { error: { message: string } | null };

    if (empErr) {
      toast({ title: "Error", description: empErr.message, variant: "destructive" });
      return;
    }

    await untypedFrom("salary_revisions").update({ is_applied: true }).eq("id", rev.id);
    toast({ title: "Increment applied" });
    fetchRevisions();
    onRefresh();
  };

  const activeEmps = employees.filter(e => e.status === "active");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Salary Revisions</h3>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Schedule Increment</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Schedule Salary Increment</DialogTitle></DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Employee</Label>
                <Select value={form.employee_id} onValueChange={v => setForm(f => ({ ...f, employee_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                  <SelectContent>
                    {activeEmps.map(e => (
                      <SelectItem key={e.id} value={e.id}>{e.name} — {fmt(e.monthly_salary)}/mo</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {selectedEmp && (
                <Card className="bg-muted/30">
                  <CardContent className="p-3 text-sm">
                    Current: <span className="font-mono font-semibold">{fmt(selectedEmp.monthly_salary)}</span>/mo
                  </CardContent>
                </Card>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>New Salary (₹/mo)</Label>
                  <Input type="number" value={form.new_salary} onChange={e => setForm(f => ({ ...f, new_salary: e.target.value }))} required />
                </div>
                <div className="space-y-2">
                  <Label>Effective Date</Label>
                  <Input type="date" value={form.effective_date} onChange={e => setForm(f => ({ ...f, effective_date: e.target.value }))} required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Reason</Label>
                <Textarea value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} placeholder="Annual appraisal, promotion, etc." />
              </div>
              <Button type="submit" className="w-full" disabled={!form.employee_id || !form.new_salary || !form.effective_date}>
                Schedule Revision
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {revisions.length === 0 ? (
        <EmptyState icon={TrendingUp} title="No salary revisions" description="Schedule increments here. They'll be auto-applied before payroll." actionLabel="Schedule Increment" onAction={() => setOpen(true)} />
      ) : (
        <div className="data-table-wrapper">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead className="text-right">Previous</TableHead>
                <TableHead className="text-right">New</TableHead>
                <TableHead className="text-right">Change</TableHead>
                <TableHead>Effective</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {revisions.map(r => {
                const emp = employees.find(e => e.id === r.employee_id);
                const change = r.new_salary - r.previous_salary;
                const pct = r.previous_salary > 0 ? ((change / r.previous_salary) * 100).toFixed(1) : "—";
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{emp?.name || "—"}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{fmt(r.previous_salary)}</TableCell>
                    <TableCell className="text-right font-mono text-sm font-semibold">{fmt(r.new_salary)}</TableCell>
                    <TableCell className="text-right text-sm">
                      <span className={change > 0 ? "text-chart-2" : "text-destructive"}>
                        {change > 0 ? "+" : ""}{pct}%
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">{r.effective_date}</TableCell>
                    <TableCell>
                      <Badge variant={r.is_applied ? "default" : "secondary"}>
                        {r.is_applied ? "Applied" : "Pending"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {!r.is_applied && (
                        <Button variant="ghost" size="sm" onClick={() => applyNow(r)}>
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Apply Now
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
