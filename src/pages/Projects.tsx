import { useEffect, useState, lazy, Suspense } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import PageHeader from "@/components/shared/PageHeader";
import ActionPageHint from "@/components/shared/ActionPageHint";
import EmptyState from "@/components/shared/EmptyState";
import ResponsiveTable from "@/components/shared/ResponsiveTable";
import { PageSkeleton, TabSkeleton } from "@/components/shared/PageSkeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FolderKanban, Plus, MoreHorizontal, Pencil, Trash2, X, Radar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const GrantRadar = lazy(() => import("./GrantRadar"));
const GrantsDashboard = lazy(() => import("@/components/reports/GrantsDashboard"));

interface Project {
  id: string;
  code: string | null;
  name: string;
  type: string;
  funding_type: string | null;
  budget_total: number;
  status: string;
  start_date: string | null;
  end_date: string | null;
}

interface MilestoneEntry { title: string; due_date: string; description: string }
interface TrancheEntry { name: string; amount: string }
interface HeadEntry { name: string; amount: string }

const FUNDING_TYPES = [
  { value: "csr", label: "CSR Grant" },
  { value: "grant", label: "Government Grant" },
  { value: "equity", label: "Equity / Investment" },
  { value: "debt", label: "Debt / Loan" },
  { value: "revenue", label: "Revenue Funded" },
  { value: "bootstrap", label: "Bootstrapped" },
  { value: "other", label: "Other" },
];

const isGrantType = (ft: string) => ft === "csr" || ft === "grant";

export default function Projects() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "projects";
  const [pageTab, setPageTab] = useState(initialTab);
  const { company } = useCompany();
  const { toast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", funding_type: "grant", budget_total: "", donor_name: "" });
  const [milestones, setMilestones] = useState<MilestoneEntry[]>([]);
  const [tranches, setTranches] = useState<TrancheEntry[]>([]);
  const [heads, setHeads] = useState<HeadEntry[]>([]);
  const [creating, setCreating] = useState(false);

  // Edit state
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ name: "", funding_type: "grant", budget_total: "", status: "active" });

  // Delete state
  const [deleteProject, setDeleteProject] = useState<Project | null>(null);

  const fetchProjects = async () => {
    if (!company) return;
    const { data } = await supabase.from("projects").select("*").eq("company_id", company.id).order("created_at", { ascending: false });
    setProjects((data ?? []) as Project[]);
    setLoading(false);
  };

  useEffect(() => { fetchProjects(); }, [company]);
  useRefetchOnFocus(fetchProjects);

  const resetCreateForm = () => {
    setForm({ name: "", funding_type: "grant", budget_total: "", donor_name: "" });
    setMilestones([]);
    setTranches([]);
    setHeads([]);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    setCreating(true);

    const budgetTotal = Number(form.budget_total) || 0;

    // 1. Create project
    const { data: newProject, error } = await supabase.from("projects").insert({
      company_id: company.id,
      name: form.name,
      funding_type: form.funding_type,
      budget_total: budgetTotal,
    }).select("id").single();

    if (error || !newProject) {
      toast({ title: "Error", description: error?.message || "Failed to create project", variant: "destructive" });
      setCreating(false);
      return;
    }

    const projectId = newProject.id;

    // 2. Create grant record if grant-funded
    if (isGrantType(form.funding_type) && budgetTotal > 0) {
      const { data: grantRow } = await supabase.from("grants").insert({
        company_id: company.id,
        project_id: projectId,
        grant_name: form.name,
        sanctioned_amount: budgetTotal,
        donor_name: form.donor_name || null,
      }).select("id").single();

      if (grantRow && tranches.length > 0) {
        const trancheInserts = tranches.map((t, idx) => ({
          company_id: company.id,
          grant_id: grantRow.id,
          title: t.name || `Tranche ${idx + 1}`,
          tranche_name: t.name || `Tranche ${idx + 1}`,
          tranche_number: idx + 1,
          amount: Number(t.amount) || 0,
          received_amount: idx === 0 ? Number(t.amount) || 0 : 0,
          status: idx === 0 ? "current" : "pending",
        }));
        await supabase.from("grant_tranches").insert(trancheInserts);
      }
    }

    // 3. Create milestones
    if (milestones.length > 0) {
      const msInserts = milestones.filter(m => m.title.trim()).map(m => ({
        company_id: company.id,
        project_id: projectId,
        title: m.title,
        due_date: m.due_date || null,
        description: m.description || null,
        status: "active",
        completion_percent: 0,
      }));
      if (msInserts.length > 0) await supabase.from("milestones").insert(msInserts);
    }

    // 4. Create budget heads
    if (heads.length > 0) {
      const headInserts = heads.filter(h => h.name.trim()).map(h => ({
        company_id: company.id,
        project_id: projectId,
        head_name: h.name,
        budget_amount: Number(h.amount) || 0,
      }));
      if (headInserts.length > 0) await supabase.from("project_budget_heads").insert(headInserts);
    }

    

    toast({ title: "Project created", description: `${form.name} with ${milestones.length} milestones, ${tranches.length} tranches, ${heads.length} budget heads` });
    resetCreateForm();
    setOpen(false);
    setCreating(false);
    fetchProjects();
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editProject) return;
    const { error } = await supabase.from("projects").update({
      name: editForm.name,
      funding_type: editForm.funding_type,
      budget_total: Number(editForm.budget_total) || 0,
      status: editForm.status,
    }).eq("id", editProject.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Project updated" });
    setEditOpen(false);
    setEditProject(null);
    fetchProjects();
  };

  const handleDelete = async () => {
    if (!deleteProject) return;
    const { error } = await supabase.from("projects").delete().eq("id", deleteProject.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Project removed" });
    setDeleteProject(null);
    fetchProjects();
  };

  const openEdit = (p: Project) => {
    setEditProject(p);
    setEditForm({
      name: p.name,
      funding_type: p.funding_type || p.type || "other",
      budget_total: Number(p.budget_total) > 0 ? String(p.budget_total) : "",
      status: p.status,
    });
    setEditOpen(true);
  };

  const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
  const statusColor = (s: string) => s === "active" ? "default" : "secondary";

  const addMilestone = () => setMilestones(prev => [...prev, { title: "", due_date: "", description: "" }]);
  const addTranche = () => setTranches(prev => [...prev, { name: "", amount: "" }]);
  const addHead = () => setHeads(prev => [...prev, { name: "", amount: "" }]);

  return (
    <div className="animate-fade-in">
      <PageHeader title="Projects & Grants" description="Manage projects, grants, budget allocation, and discover suitable grants" />

      <Tabs value={pageTab} onValueChange={setPageTab} className="mb-4">
        <TabsList>
          <TabsTrigger value="projects"><FolderKanban className="mr-1 h-3.5 w-3.5" />Projects</TabsTrigger>
          <TabsTrigger value="grant-finder"><Radar className="mr-1 h-3.5 w-3.5" />Grant Finder</TabsTrigger>
        </TabsList>

        <TabsContent value="projects" className="mt-4">
        <div className="flex justify-end mb-4">
          <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) resetCreateForm(); }}>
            <DialogTrigger asChild>
              <Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> New Project</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Create Project</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4 pt-2">
                {/* Basic Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2 sm:col-span-2">
                    <Label>Project Name <span className="text-destructive">*</span></Label>
                    <Input placeholder="e.g. Solar Panel Recycling Pilot" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required autoFocus />
                  </div>
                  <div className="space-y-2">
                    <Label>Funding Type <span className="text-destructive">*</span></Label>
                    <Select value={form.funding_type} onValueChange={v => setForm(f => ({ ...f, funding_type: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {FUNDING_TYPES.map(ft => <SelectItem key={ft.value} value={ft.value}>{ft.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Sanctioned Amount (₹)</Label>
                    <Input type="number" placeholder="0" value={form.budget_total} onChange={e => setForm(f => ({ ...f, budget_total: e.target.value }))} />
                  </div>
                  {isGrantType(form.funding_type) && (
                    <div className="space-y-2 sm:col-span-2">
                      <Label>Funding Agency / Donor</Label>
                      <Input placeholder="e.g. GIC Re, DST, BIRAC" value={form.donor_name} onChange={e => setForm(f => ({ ...f, donor_name: e.target.value }))} />
                    </div>
                  )}
                </div>

                {/* Tabs for additional setup */}
                <Tabs defaultValue="milestones" className="mt-2">
                  <TabsList className="w-full grid grid-cols-3">
                    <TabsTrigger value="milestones">Milestones {milestones.length > 0 && <Badge variant="secondary" className="ml-1 h-5 text-[10px]">{milestones.length}</Badge>}</TabsTrigger>
                    {isGrantType(form.funding_type) && <TabsTrigger value="tranches">Tranches {tranches.length > 0 && <Badge variant="secondary" className="ml-1 h-5 text-[10px]">{tranches.length}</Badge>}</TabsTrigger>}
                    <TabsTrigger value="heads">Budget Heads {heads.length > 0 && <Badge variant="secondary" className="ml-1 h-5 text-[10px]">{heads.length}</Badge>}</TabsTrigger>
                  </TabsList>

                  <TabsContent value="milestones" className="space-y-2 mt-3">
                    <p className="text-xs text-muted-foreground">Define project milestones and deliverables</p>
                    {milestones.map((m, i) => (
                      <div key={i} className="flex gap-2 items-start border rounded-lg p-3">
                        <div className="flex-1 space-y-2">
                          <Input placeholder="Milestone title" value={m.title} onChange={e => setMilestones(prev => prev.map((x, j) => j === i ? { ...x, title: e.target.value } : x))} />
                          <div className="flex gap-2">
                            <Input type="date" value={m.due_date} onChange={e => setMilestones(prev => prev.map((x, j) => j === i ? { ...x, due_date: e.target.value } : x))} className="w-40" />
                            <Input placeholder="Description (optional)" value={m.description} onChange={e => setMilestones(prev => prev.map((x, j) => j === i ? { ...x, description: e.target.value } : x))} />
                          </div>
                        </div>
                        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => setMilestones(prev => prev.filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button>
                      </div>
                    ))}
                    <Button type="button" variant="outline" size="sm" onClick={addMilestone}><Plus className="h-3 w-3 mr-1" /> Add Milestone</Button>
                  </TabsContent>

                  {isGrantType(form.funding_type) && (
                    <TabsContent value="tranches" className="space-y-2 mt-3">
                      <p className="text-xs text-muted-foreground">Define tranche structure — the first tranche will be marked as current (received)</p>
                      {tranches.map((t, i) => (
                        <div key={i} className="flex gap-2 items-center border rounded-lg p-3">
                          <div className="flex-1 flex gap-2">
                            <Input placeholder={`Tranche ${i + 1} name`} value={t.name} onChange={e => setTranches(prev => prev.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} />
                            <Input type="number" placeholder="Amount (₹)" value={t.amount} onChange={e => setTranches(prev => prev.map((x, j) => j === i ? { ...x, amount: e.target.value } : x))} className="w-40" />
                          </div>
                          {i === 0 && <Badge variant="default" className="text-[9px] shrink-0">Current</Badge>}
                          <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => setTranches(prev => prev.filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button>
                        </div>
                      ))}
                      <Button type="button" variant="outline" size="sm" onClick={addTranche}><Plus className="h-3 w-3 mr-1" /> Add Tranche</Button>
                    </TabsContent>
                  )}

                  <TabsContent value="heads" className="space-y-2 mt-3">
                    <p className="text-xs text-muted-foreground">Define permissible expense categories — these can be adjusted on the Money page</p>
                    {heads.map((h, i) => (
                      <div key={i} className="flex gap-2 items-center border rounded-lg p-3">
                        <Input placeholder="Head name (e.g. Manpower)" value={h.name} onChange={e => setHeads(prev => prev.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} className="flex-1" />
                        <Input type="number" placeholder="Budget (₹)" value={h.amount} onChange={e => setHeads(prev => prev.map((x, j) => j === i ? { ...x, amount: e.target.value } : x))} className="w-40" />
                        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => setHeads(prev => prev.filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button>
                      </div>
                    ))}
                    <Button type="button" variant="outline" size="sm" onClick={addHead}><Plus className="h-3 w-3 mr-1" /> Add Budget Head</Button>
                  </TabsContent>
                </Tabs>

                <Button type="submit" className="w-full" disabled={creating}>
                  {creating ? "Creating…" : "Create Project"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(o) => { setEditOpen(o); if (!o) setEditProject(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Project</DialogTitle></DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>Project Name <span className="text-destructive">*</span></Label>
              <Input value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} required autoFocus />
            </div>
            <div className="space-y-2">
              <Label>Funding Type</Label>
              <Select value={editForm.funding_type} onValueChange={v => setEditForm(f => ({ ...f, funding_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {FUNDING_TYPES.map(ft => <SelectItem key={ft.value} value={ft.value}>{ft.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Sanctioned Amount (₹)</Label>
              <Input type="number" placeholder="0" value={editForm.budget_total} onChange={e => setEditForm(f => ({ ...f, budget_total: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={editForm.status} onValueChange={v => setEditForm(f => ({ ...f, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="on_hold">On Hold</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="w-full">Save Changes</Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteProject} onOpenChange={(o) => { if (!o) setDeleteProject(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Project</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove <strong>{deleteProject?.name}</strong>? This will also remove all linked expenses, milestones, and budget heads. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {loading ? (
        <PageSkeleton />
      ) : projects.length === 0 ? (
        <EmptyState icon={FolderKanban} title="No projects yet" description="Create your first project or cost center to start tracking expenses, milestones, and grant tranches." actionLabel="New Project" onAction={() => setOpen(true)} />
      ) : (
        <ResponsiveTable>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Funding</TableHead>
                <TableHead className="text-right">Sanctioned</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map(p => (
                <TableRow key={p.id} className="cursor-pointer" onClick={() => navigate(`/projects/${p.id}`)}>
                  <TableCell>
                    <span className="font-medium">{p.name}</span>
                    {p.code && <span className="ml-2 text-xs text-muted-foreground font-mono">{p.code}</span>}
                  </TableCell>
                  <TableCell><Badge variant="outline" className="capitalize">{(p.funding_type || p.type).replace(/_/g, " ")}</Badge></TableCell>
                  <TableCell className="text-right font-mono">{Number(p.budget_total) > 0 ? fmt(Number(p.budget_total)) : "—"}</TableCell>
                  <TableCell><Badge variant={statusColor(p.status)} className="capitalize">{p.status}</Badge></TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenuItem onClick={() => openEdit(p)}>
                          <Pencil className="mr-2 h-4 w-4" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleteProject(p)}>
                          <Trash2 className="mr-2 h-4 w-4" /> Remove
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ResponsiveTable>
      )}
        </TabsContent>

        <TabsContent value="grant-finder" className="mt-4">
          <Suspense fallback={<TabSkeleton />}>
            <GrantsDashboard />
            <div className="mt-6">
              <GrantRadar />
            </div>
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
}
