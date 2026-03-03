import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Plane, Plus, Receipt, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Tables } from "@/integrations/supabase/types";

type TravelRequestRow = Tables<"travel_requests"> & { employee?: { name: string } | null; project?: { name: string } | null };
type ClaimRow = Tables<"reimbursement_claims"> & { employee?: { name: string } | null; project?: { name: string } | null };

export default function Travel() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [travelRequests, setTravelRequests] = useState<TravelRequestRow[]>([]);
  const [claims, setClaims] = useState<ClaimRow[]>([]);
  const [employees, setEmployees] = useState<{ id: string; name: string }[]>([]);
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([]);
  const [trOpen, setTrOpen] = useState(false);
  const [clOpen, setClOpen] = useState(false);
  const [trForm, setTrForm] = useState({ employee_id: "", project_id: "", purpose: "", destination: "", travel_start: "", travel_end: "", estimated_cost: "" });
  const [clForm, setClForm] = useState({ employee_id: "", project_id: "", category: "travel", description: "", amount: "" });

  const fetchAll = async () => {
    if (!company) return;
    const [tr, cl, emp, prj] = await Promise.all([
      supabase.from("travel_requests").select("*, employee:employees(name), project:projects(name)").eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("reimbursement_claims").select("*, employee:employees(name), project:projects(name)").eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("employees").select("id, name").eq("company_id", company.id).eq("status", "active"),
      supabase.from("projects").select("id, name").eq("company_id", company.id),
    ]);
    setTravelRequests((tr.data ?? []) as TravelRequestRow[]);
    setClaims((cl.data ?? []) as ClaimRow[]);
    setEmployees(emp.data ?? []);
    setProjects(prj.data ?? []);
  };

  useEffect(() => { fetchAll(); }, [company]);

  const handleCreateTR = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("travel_requests").insert({
      company_id: company.id,
      employee_id: trForm.employee_id,
      project_id: trForm.project_id || null,
      purpose: trForm.purpose,
      destination: trForm.destination || null,
      travel_start: trForm.travel_start || null,
      travel_end: trForm.travel_end || null,
      estimated_cost: Number(trForm.estimated_cost) || 0,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Travel request created" });
    setTrForm({ employee_id: "", project_id: "", purpose: "", destination: "", travel_start: "", travel_end: "", estimated_cost: "" });
    setTrOpen(false);
    fetchAll();
  };

  const handleCreateClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("reimbursement_claims").insert({
      company_id: company.id,
      employee_id: clForm.employee_id,
      project_id: clForm.project_id || null,
      category: clForm.category,
      description: clForm.description || null,
      amount: Number(clForm.amount) || 0,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Claim submitted" });
    setClForm({ employee_id: "", project_id: "", category: "travel", description: "", amount: "" });
    setClOpen(false);
    fetchAll();
  };

  const approveTR = async (id: string) => {
    await supabase.from("travel_requests").update({ status: "approved", approved_by: user?.id, approved_at: new Date().toISOString() }).eq("id", id);
    toast({ title: "Travel request approved" });
    fetchAll();
  };

  const approveClaim = async (id: string) => {
    await supabase.from("reimbursement_claims").update({ status: "approved", approved_by: user?.id, approved_at: new Date().toISOString() }).eq("id", id);
    toast({ title: "Claim approved" });
    fetchAll();
  };

  const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
  const statusColors: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
    draft: "secondary", submitted: "outline", approved: "default", rejected: "destructive", completed: "default", reimbursed: "default", paid: "default",
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Travel & Reimbursements"
        description="Travel requests, expense claims, and receipt management"
        actions={
          <div className="flex gap-2">
            <Dialog open={clOpen} onOpenChange={setClOpen}>
              <DialogTrigger asChild><Button size="sm" variant="outline"><Receipt className="mr-1.5 h-4 w-4" /> New Claim</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Submit Reimbursement Claim</DialogTitle></DialogHeader>
                <form onSubmit={handleCreateClaim} className="space-y-4 pt-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>Employee *</Label>
                      <Select value={clForm.employee_id} onValueChange={v => setClForm(f => ({ ...f, employee_id: v }))}>
                        <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>{employees.map(e => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Category</Label>
                      <Select value={clForm.category} onValueChange={v => setClForm(f => ({ ...f, category: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["travel", "food", "accommodation", "transport", "other"].map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Project</Label>
                    <Select value={clForm.project_id} onValueChange={v => setClForm(f => ({ ...f, project_id: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                      <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Amount (₹) *</Label><Input type="number" value={clForm.amount} onChange={e => setClForm(f => ({ ...f, amount: e.target.value }))} required /></div>
                    <div className="space-y-2"><Label>Description</Label><Input value={clForm.description} onChange={e => setClForm(f => ({ ...f, description: e.target.value }))} /></div>
                  </div>
                  <Button type="submit" className="w-full" disabled={!clForm.employee_id || !clForm.amount}>Submit Claim</Button>
                </form>
              </DialogContent>
            </Dialog>
            <Dialog open={trOpen} onOpenChange={setTrOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Travel Request</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Create Travel Request</DialogTitle></DialogHeader>
                <form onSubmit={handleCreateTR} className="space-y-4 pt-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>Employee *</Label>
                      <Select value={trForm.employee_id} onValueChange={v => setTrForm(f => ({ ...f, employee_id: v }))}>
                        <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>{employees.map(e => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Project</Label>
                      <Select value={trForm.project_id} onValueChange={v => setTrForm(f => ({ ...f, project_id: v }))}>
                        <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2"><Label>Purpose *</Label><Input value={trForm.purpose} onChange={e => setTrForm(f => ({ ...f, purpose: e.target.value }))} required /></div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2"><Label>Destination</Label><Input value={trForm.destination} onChange={e => setTrForm(f => ({ ...f, destination: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Start Date</Label><Input type="date" value={trForm.travel_start} onChange={e => setTrForm(f => ({ ...f, travel_start: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>End Date</Label><Input type="date" value={trForm.travel_end} onChange={e => setTrForm(f => ({ ...f, travel_end: e.target.value }))} /></div>
                  </div>
                  <div className="space-y-2"><Label>Estimated Cost (₹)</Label><Input type="number" value={trForm.estimated_cost} onChange={e => setTrForm(f => ({ ...f, estimated_cost: e.target.value }))} /></div>
                  <Button type="submit" className="w-full" disabled={!trForm.employee_id || !trForm.purpose}>Create Request</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      <Tabs defaultValue="travel">
        <TabsList>
          <TabsTrigger value="travel">Travel Requests ({travelRequests.length})</TabsTrigger>
          <TabsTrigger value="claims">Reimbursement Claims ({claims.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="travel" className="mt-4">
          {travelRequests.length === 0 ? (
            <EmptyState icon={Plane} title="No travel requests" description="Create your first travel request." actionLabel="New Request" onAction={() => setTrOpen(true)} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>Employee</TableHead><TableHead>Purpose</TableHead><TableHead>Destination</TableHead><TableHead>Dates</TableHead><TableHead className="text-right">Est. Cost</TableHead><TableHead>Status</TableHead><TableHead>Action</TableHead></TableRow></TableHeader>
                <TableBody>
                  {travelRequests.map(tr => (
                    <TableRow key={tr.id}>
                      <TableCell className="font-medium">{tr.employee?.name || "—"}</TableCell>
                      <TableCell>{tr.purpose}</TableCell>
                      <TableCell>{tr.destination || "—"}</TableCell>
                      <TableCell className="text-sm">{tr.travel_start || "—"} → {tr.travel_end || "—"}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(tr.estimated_cost))}</TableCell>
                      <TableCell><Badge variant={statusColors[tr.status] || "secondary"} className="capitalize">{tr.status}</Badge></TableCell>
                      <TableCell>
                        {(tr.status === "draft" || tr.status === "submitted") && (
                          <Button variant="ghost" size="sm" onClick={() => approveTR(tr.id)}><CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Approve</Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="claims" className="mt-4">
          {claims.length === 0 ? (
            <EmptyState icon={Receipt} title="No claims" description="Submit your first reimbursement claim." actionLabel="New Claim" onAction={() => setClOpen(true)} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>Employee</TableHead><TableHead>Category</TableHead><TableHead>Description</TableHead><TableHead>Project</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Status</TableHead><TableHead>Action</TableHead></TableRow></TableHeader>
                <TableBody>
                  {claims.map(cl => (
                    <TableRow key={cl.id}>
                      <TableCell className="font-medium">{cl.employee?.name || "—"}</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{cl.category}</Badge></TableCell>
                      <TableCell>{cl.description || "—"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{cl.project?.name || "—"}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(cl.amount))}</TableCell>
                      <TableCell><Badge variant={statusColors[cl.status] || "secondary"} className="capitalize">{cl.status}</Badge></TableCell>
                      <TableCell>
                        {(cl.status === "draft" || cl.status === "submitted") && (
                          <Button variant="ghost" size="sm" onClick={() => approveClaim(cl.id)}><CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Approve</Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
