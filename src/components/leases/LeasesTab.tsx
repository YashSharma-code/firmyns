import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Landmark, Plus, AlertTriangle, MapPin } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Tables } from "@/integrations/supabase/types";

const LEASE_TYPES = ["office", "lab", "equipment", "vehicle", "warehouse"];

export default function LeasesTab() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [leases, setLeases] = useState<Tables<"leases">[]>([]);
  const [locations, setLocations] = useState<Tables<"business_locations">[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    lease_type: "office", lessor_name: "", contract_value: "", security_deposit: "",
    start_date: "", end_date: "", rent_amount: "", billing_cycle: "monthly",
    escalation_percentage: "", payment_mode: "", next_due_date: "", notes: "", location_id: "",
  });

  const fetchLeases = async () => {
    if (!company) return;
    const [leaseRes, locRes] = await Promise.all([
      supabase.from("leases").select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("business_locations").select("*").eq("company_id", company.id).eq("is_active", true),
    ]);
    setLeases(leaseRes.data ?? []);
    setLocations(locRes.data ?? []);
  };

  useEffect(() => { fetchLeases(); }, [company]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("leases").insert({
      company_id: company.id,
      lease_type: form.lease_type,
      lessor_name: form.lessor_name,
      contract_value: Number(form.contract_value) || 0,
      security_deposit: Number(form.security_deposit) || 0,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      rent_amount: Number(form.rent_amount) || 0,
      billing_cycle: form.billing_cycle,
      escalation_percentage: Number(form.escalation_percentage) || 0,
      payment_mode: form.payment_mode || null,
      next_due_date: form.next_due_date || null,
      notes: form.notes || null,
      location_id: form.location_id || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Lease added" });
    setForm({ lease_type: "office", lessor_name: "", contract_value: "", security_deposit: "", start_date: "", end_date: "", rent_amount: "", billing_cycle: "monthly", escalation_percentage: "", payment_mode: "", next_due_date: "", notes: "", location_id: "" });
    setOpen(false);
    fetchLeases();
  };

  const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
  const today = new Date().toISOString().split("T")[0];

  const totalMonthlyRent = leases.filter(l => l.status === "active").reduce((s, l) => s + Number(l.rent_amount), 0);
  const totalDeposits = leases.reduce((s, l) => s + Number(l.security_deposit), 0);
  const overdueCount = leases.filter(l => l.next_due_date && l.next_due_date <= today && l.status === "active").length;

  // Future commitment
  const futureCommitment = leases.filter(l => l.status === "active").reduce((s, l) => {
    if (!l.end_date) return s;
    const months = Math.max(0, Math.ceil((new Date(l.end_date).getTime() - Date.now()) / (30 * 86400000)));
    return s + months * Number(l.rent_amount);
  }, 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
          <Card className="p-3">
            <p className="text-xs text-muted-foreground">Monthly Rent</p>
            <p className="text-lg font-semibold text-foreground">{fmt(totalMonthlyRent)}</p>
          </Card>
          <Card className="p-3">
            <p className="text-xs text-muted-foreground">Security Deposits</p>
            <p className="text-lg font-semibold text-foreground">{fmt(totalDeposits)}</p>
          </Card>
          <Card className="p-3">
            <p className="text-xs text-muted-foreground">Future Commitment</p>
            <p className="text-lg font-semibold text-foreground">{fmt(futureCommitment)}</p>
          </Card>
          <Card className="p-3">
            <p className="text-xs text-muted-foreground">Overdue Rents</p>
            <p className={`text-lg font-semibold ${overdueCount > 0 ? "text-destructive" : "text-foreground"}`}>{overdueCount}</p>
          </Card>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="ml-3"><Plus className="mr-1.5 h-4 w-4" /> Add Lease</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Add Lease / Rental</DialogTitle></DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 pt-2 max-h-[60vh] overflow-y-auto">
              {locations.length > 0 && (
                <div className="space-y-2">
                  <Label>Location</Label>
                  <Select value={form.location_id || "none"} onValueChange={v => setForm(f => ({ ...f, location_id: v === "none" ? "" : v }))}>
                    <SelectTrigger><SelectValue placeholder="Select location (optional)" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No location</SelectItem>
                      {locations.map(l => <SelectItem key={l.id} value={l.id}>{l.location_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select value={form.lease_type} onValueChange={v => setForm(f => ({ ...f, lease_type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{LEASE_TYPES.map(t => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Lessor Name *</Label><Input value={form.lessor_name} onChange={e => setForm(f => ({ ...f, lessor_name: e.target.value }))} required /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Contract Value (₹)</Label><Input type="number" value={form.contract_value} onChange={e => setForm(f => ({ ...f, contract_value: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Security Deposit (₹)</Label><Input type="number" value={form.security_deposit} onChange={e => setForm(f => ({ ...f, security_deposit: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Start Date</Label><Input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} /></div>
                <div className="space-y-2"><Label>End Date</Label><Input type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>Rent Amount (₹)</Label><Input type="number" value={form.rent_amount} onChange={e => setForm(f => ({ ...f, rent_amount: e.target.value }))} /></div>
                <div className="space-y-2">
                  <Label>Billing Cycle</Label>
                  <Select value={form.billing_cycle} onValueChange={v => setForm(f => ({ ...f, billing_cycle: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="quarterly">Quarterly</SelectItem>
                      <SelectItem value="annually">Annually</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Escalation %</Label><Input type="number" step="0.1" value={form.escalation_percentage} onChange={e => setForm(f => ({ ...f, escalation_percentage: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Payment Mode</Label><Input value={form.payment_mode} onChange={e => setForm(f => ({ ...f, payment_mode: e.target.value }))} placeholder="NEFT/UPI/Cheque" /></div>
                <div className="space-y-2"><Label>Next Due Date</Label><Input type="date" value={form.next_due_date} onChange={e => setForm(f => ({ ...f, next_due_date: e.target.value }))} /></div>
              </div>
              <Button type="submit" className="w-full" disabled={!form.lessor_name}>Add Lease</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {leases.length === 0 ? (
        <EmptyState icon={Landmark} title="No leases" description="Add rental or lease agreements to track." actionLabel="Add Lease" onAction={() => setOpen(true)} />
      ) : (
        <div className="data-table-wrapper">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lessor</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Rent</TableHead>
                <TableHead>Cycle</TableHead>
                <TableHead>Next Due</TableHead>
                <TableHead>End Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leases.map(l => {
                const isOverdue = l.next_due_date && l.next_due_date <= today && l.status === "active";
                return (
                  <TableRow key={l.id}>
                    <TableCell className="font-medium text-foreground">{l.lessor_name}</TableCell>
                    <TableCell className="text-xs">{locations.find(loc => loc.id === l.location_id)?.location_name || <span className="text-muted-foreground">—</span>}</TableCell>
                    <TableCell><Badge variant="outline" className="capitalize">{l.lease_type}</Badge></TableCell>
                    <TableCell className="text-right font-mono">{fmt(Number(l.rent_amount))}</TableCell>
                    <TableCell className="capitalize">{l.billing_cycle}</TableCell>
                    <TableCell>
                      <span className={isOverdue ? "text-destructive font-medium" : ""}>
                        {l.next_due_date || "—"}
                      </span>
                      {isOverdue && <AlertTriangle className="inline h-3 w-3 ml-1 text-destructive" />}
                    </TableCell>
                    <TableCell>{l.end_date || "—"}</TableCell>
                    <TableCell><Badge variant={l.status === "active" ? "default" : "secondary"} className="capitalize">{l.status}</Badge></TableCell>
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
